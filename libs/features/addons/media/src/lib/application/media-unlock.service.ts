import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

type UnlockPayload = {
  tenantId: string;
  employeeId: string;
  folderIds: string[];
  fileIds: string[];
  expiresAt: number;
};

type TenantUnlockPayload = {
  tenantId: string;
  folderIds: string[];
  fileIds: string[];
  expiresAt: number;
};

@Injectable()
export class MediaUnlockService {
  constructor(private readonly config: ConfigService) {}

  createToken(payload: Omit<UnlockPayload, 'expiresAt'>) {
    const expiresAt = Date.now() + 30 * 60 * 1000;
    const body: UnlockPayload = { ...payload, expiresAt };
    const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
    const signature = this.sign(encoded);
    return `${encoded}.${signature}`;
  }

  verifyToken(
    token: string | undefined,
    tenantId: string,
    employeeId: string,
    resource: { type: 'folder' | 'file'; id: string },
  ) {
    if (!token) {
      return false;
    }

    const [encoded, signature] = token.split('.');
    if (!encoded || !signature || !this.verifySignature(encoded, signature)) {
      return false;
    }

    let payload: UnlockPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as UnlockPayload;
    } catch {
      return false;
    }

    if (
      payload.tenantId !== tenantId ||
      payload.employeeId !== employeeId ||
      payload.expiresAt < Date.now()
    ) {
      return false;
    }

    if (resource.type === 'folder') {
      return payload.folderIds.includes(resource.id);
    }

    return payload.fileIds.includes(resource.id);
  }

  mergeUnlockToken(
    existingToken: string | undefined,
    tenantId: string,
    employeeId: string,
    additions: { folderIds?: string[]; fileIds?: string[] },
  ) {
    const folderIds = new Set(additions.folderIds ?? []);
    const fileIds = new Set(additions.fileIds ?? []);

    if (existingToken) {
      const [encoded, signature] = existingToken.split('.');
      if (encoded && signature && this.verifySignature(encoded, signature)) {
        try {
          const payload = JSON.parse(
            Buffer.from(encoded, 'base64url').toString('utf8'),
          ) as UnlockPayload;
          if (
            payload.tenantId === tenantId &&
            payload.employeeId === employeeId &&
            payload.expiresAt >= Date.now()
          ) {
            for (const id of payload.folderIds) {
              folderIds.add(id);
            }
            for (const id of payload.fileIds) {
              fileIds.add(id);
            }
          }
        } catch {
          // ignore invalid existing token
        }
      }
    }

    return this.createToken({
      tenantId,
      employeeId,
      folderIds: [...folderIds],
      fileIds: [...fileIds],
    });
  }

  createTenantToken(payload: Omit<TenantUnlockPayload, 'expiresAt'>) {
    const expiresAt = Date.now() + 30 * 60 * 1000;
    const body: TenantUnlockPayload = { ...payload, expiresAt };
    const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
    const signature = this.sign(encoded);
    return `${encoded}.${signature}`;
  }

  verifyTenantToken(
    token: string | undefined,
    tenantId: string,
    resource: { type: 'folder' | 'file'; id: string },
  ) {
    if (!token) {
      return false;
    }

    const [encoded, signature] = token.split('.');
    if (!encoded || !signature || !this.verifySignature(encoded, signature)) {
      return false;
    }

    let payload: TenantUnlockPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as TenantUnlockPayload;
    } catch {
      return false;
    }

    if (payload.tenantId !== tenantId || payload.expiresAt < Date.now()) {
      return false;
    }

    if (resource.type === 'folder') {
      return payload.folderIds.includes(resource.id);
    }

    return payload.fileIds.includes(resource.id);
  }

  mergeTenantUnlockToken(
    existingToken: string | undefined,
    tenantId: string,
    additions: { folderIds?: string[]; fileIds?: string[] },
  ) {
    const folderIds = new Set(additions.folderIds ?? []);
    const fileIds = new Set(additions.fileIds ?? []);

    if (existingToken) {
      const [encoded, signature] = existingToken.split('.');
      if (encoded && signature && this.verifySignature(encoded, signature)) {
        try {
          const payload = JSON.parse(
            Buffer.from(encoded, 'base64url').toString('utf8'),
          ) as TenantUnlockPayload;
          if (
            payload.tenantId === tenantId &&
            payload.expiresAt >= Date.now()
          ) {
            for (const id of payload.folderIds) {
              folderIds.add(id);
            }
            for (const id of payload.fileIds) {
              fileIds.add(id);
            }
          }
        } catch {
          // ignore invalid existing token
        }
      }
    }

    return this.createTenantToken({
      tenantId,
      folderIds: [...folderIds],
      fileIds: [...fileIds],
    });
  }

  private sign(encoded: string) {
    return createHmac('sha256', this.secret())
      .update(encoded)
      .digest('base64url');
  }

  private verifySignature(encoded: string, signature: string) {
    const expected = this.sign(encoded);
    const left = Buffer.from(expected);
    const right = Buffer.from(signature);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private secret() {
    return (
      this.config.get<string>('JWT_ACCESS_SECRET') ??
      this.config.get<string>('JWT_SECRET') ??
      'media-unlock-dev-secret'
    );
  }
}
