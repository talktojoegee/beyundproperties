import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PLATFORM_ENV_FIELD_MAP,
  PLATFORM_ENV_MASK,
  PLATFORM_ENV_SECTIONS,
  PlatformEnvSectionDefinition,
} from '@saas/constants';
import { platformEnvRuntime } from '@saas/config';
import { PrismaService } from '@saas/database';
import { UpdatePlatformEnvSectionInput } from '@saas/validation';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';

export interface PlatformEnvFieldState {
  key: string;
  label: string;
  description?: string;
  type?: string;
  secret: boolean;
  readonly: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  value: string;
  configured: boolean;
  maskedValue?: string;
}

export interface PlatformEnvSectionState {
  id: string;
  label: string;
  description: string;
  fields: PlatformEnvFieldState[];
  configuredCount: number;
  totalCount: number;
}

@Injectable()
export class PlatformEnvConfigService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.bootstrapFromProcessEnv();
    await this.refreshRuntimeCache();
  }

  async listSections(): Promise<PlatformEnvSectionState[]> {
    await this.bootstrapFromProcessEnv();
    const rows = await this.prisma.platformEnvVariable.findMany();
    const valueByKey = new Map(
      rows.map((row) => [
        row.key,
        this.readStoredValue(row.value, row.isSecret),
      ]),
    );

    return PLATFORM_ENV_SECTIONS.map((section) =>
      this.mapSection(section, valueByKey),
    );
  }

  async updateSection(input: UpdatePlatformEnvSectionInput) {
    const section = PLATFORM_ENV_SECTIONS.find(
      (item) => item.id === input.section,
    );
    if (!section) {
      throw new Error('Unknown environment section.');
    }

    const allowedKeys = new Set(section.fields.map((field) => field.key));

    for (const [key, rawValue] of Object.entries(input.values)) {
      if (!allowedKeys.has(key)) {
        continue;
      }

      const field = PLATFORM_ENV_FIELD_MAP.get(key);
      if (!field) {
        continue;
      }

      const normalized = this.normalizeIncomingValue(rawValue);
      if (field.secret && normalized === PLATFORM_ENV_MASK) {
        continue;
      }

      if (!normalized) {
        await this.prisma.platformEnvVariable.deleteMany({ where: { key } });
        continue;
      }

      const storedValue = field.secret ? this.encrypt(normalized) : normalized;

      await this.prisma.platformEnvVariable.upsert({
        where: { key },
        create: {
          key,
          section: section.id,
          value: storedValue,
          isSecret: Boolean(field.secret),
        },
        update: {
          section: section.id,
          value: storedValue,
          isSecret: Boolean(field.secret),
        },
      });
    }

    await this.refreshRuntimeCache();
    return this.listSections();
  }

  get(key: string): string | undefined {
    return platformEnvRuntime.get(key);
  }

  private async bootstrapFromProcessEnv(): Promise<void> {
    const count = await this.prisma.platformEnvVariable.count();
    if (count > 0) {
      return;
    }

    const writes: Array<{
      key: string;
      section: string;
      value: string;
      isSecret: boolean;
    }> = [];

    for (const section of PLATFORM_ENV_SECTIONS) {
      for (const field of section.fields) {
        const raw = process.env[field.key];
        const normalized = this.normalizeIncomingValue(raw);
        if (!normalized) {
          continue;
        }

        writes.push({
          key: field.key,
          section: section.id,
          value: field.secret ? this.encrypt(normalized) : normalized,
          isSecret: Boolean(field.secret),
        });
      }
    }

    if (writes.length === 0) {
      return;
    }

    await this.prisma.$transaction(
      writes.map((entry) =>
        this.prisma.platformEnvVariable.upsert({
          where: { key: entry.key },
          create: entry,
          update: {
            section: entry.section,
            value: entry.value,
            isSecret: entry.isSecret,
          },
        }),
      ),
    );
  }

  private async refreshRuntimeCache(): Promise<void> {
    const rows = await this.prisma.platformEnvVariable.findMany();
    const resolved: Record<string, string> = {};

    for (const row of rows) {
      const value = this.readStoredValue(row.value, row.isSecret);
      if (value) {
        resolved[row.key] = value;
      }
    }

    platformEnvRuntime.replaceAll(resolved);
  }

  private mapSection(
    section: PlatformEnvSectionDefinition,
    valueByKey: Map<string, string | undefined>,
  ): PlatformEnvSectionState {
    const fields = section.fields.map((field) => {
      const stored = valueByKey.get(field.key);
      const fallback = platformEnvRuntime.get(field.key);
      const resolved = stored ?? fallback ?? '';
      const configured = Boolean(resolved?.trim());

      return {
        key: field.key,
        label: field.label,
        description: field.description,
        type: field.type ?? 'text',
        secret: Boolean(field.secret),
        readonly: Boolean(field.readonly),
        placeholder: field.placeholder,
        options: field.options,
        value: field.secret && configured ? PLATFORM_ENV_MASK : resolved,
        configured,
        maskedValue:
          field.secret && configured ? this.maskSecret(resolved) : undefined,
      };
    });

    return {
      id: section.id,
      label: section.label,
      description: section.description,
      fields,
      configuredCount: fields.filter((field) => field.configured).length,
      totalCount: fields.length,
    };
  }

  private normalizeIncomingValue(value: unknown): string | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }
    if (typeof value === 'boolean') {
      return value ? 'true' : 'false';
    }
    const normalized = String(value).trim();
    return normalized || undefined;
  }

  private readStoredValue(
    value: string | null | undefined,
    isSecret: boolean,
  ): string | undefined {
    if (!value?.trim()) {
      return undefined;
    }
    if (!isSecret) {
      return value.trim();
    }
    try {
      return this.decrypt(value);
    } catch {
      return undefined;
    }
  }

  private maskSecret(value: string): string {
    const trimmed = value.trim();
    if (trimmed.length <= 4) {
      return PLATFORM_ENV_MASK;
    }
    return `${PLATFORM_ENV_MASK}${trimmed.slice(-4)}`;
  }

  private deriveKey(): Buffer {
    const secret =
      platformEnvRuntime.get('CREATOR_TOKEN_ENCRYPTION_KEY') ??
      this.config.get<string>('JWT_ACCESS_SECRET') ??
      process.env['JWT_ACCESS_SECRET'] ??
      'development-only-secret-key-32chars!!';
    return createHash('sha256').update(secret).digest();
  }

  private encrypt(value: string): string {
    const key = this.deriveKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  private decrypt(payload: string): string {
    const key = this.deriveKey();
    const buffer = Buffer.from(payload, 'base64');
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');
  }
}
