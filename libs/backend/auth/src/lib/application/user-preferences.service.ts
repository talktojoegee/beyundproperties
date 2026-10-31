import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  isWallpaperPresetId,
  normalizeUiPreferences,
  type UiPreferences,
  type WallpaperPreference,
} from '@saas/constants';
import { ObjectStorageService, Prisma, PrismaService } from '@saas/database';
import { UpdateUiPreferencesInput } from '@saas/validation';
import * as path from 'path';

export interface UploadedWallpaperFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

const WALLPAPER_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_WALLPAPER_BYTES = 5 * 1024 * 1024;

@Injectable()
export class UserPreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async getPreferences(userId: string): Promise<UiPreferences> {
    const user = await this.requireUser(userId);
    return normalizeUiPreferences(user.uiPreferences);
  }

  async updatePreferences(
    userId: string,
    input: UpdateUiPreferencesInput,
  ): Promise<UiPreferences> {
    const user = await this.requireUser(userId);
    const current = normalizeUiPreferences(user.uiPreferences);
    const wallpaper = this.normalizeWallpaperInput(input.wallpaper, current);

    const next: UiPreferences = { wallpaper };

    await this.prisma.user.update({
      where: { id: userId },
      data: { uiPreferences: next as unknown as Prisma.InputJsonValue },
    });

    return next;
  }

  async uploadWallpaper(
    userId: string,
    file: UploadedWallpaperFile,
  ): Promise<UiPreferences> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
    }

    if (!WALLPAPER_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Wallpaper must be a JPEG, PNG, or WebP image',
      );
    }

    if (file.size > MAX_WALLPAPER_BYTES) {
      throw new BadRequestException('Wallpaper must be 5MB or smaller');
    }

    const user = await this.requireUser(userId);
    const current = normalizeUiPreferences(user.uiPreferences);
    const extension =
      MIME_EXTENSIONS[file.mimetype] ??
      (path.extname(file.originalname).toLowerCase() || '.jpg');
    const fileName = this.objectStorage.uniqueFileName(
      `wallpaper${extension}`,
      extension,
    );
    const key = ['users', userId, 'wallpaper', fileName].join('/');

    const stored = await this.objectStorage.putObject(key, {
      buffer: file.buffer,
      contentType: file.mimetype,
      originalName: file.originalname,
    });

    const next: UiPreferences = {
      wallpaper: {
        source: 'custom',
        presetId: null,
        customUrl: stored.url,
      },
    };

    await this.prisma.user.update({
      where: { id: userId },
      data: { uiPreferences: next as unknown as Prisma.InputJsonValue },
    });

    await this.deletePreviousCustomBestEffort(current.wallpaper.customUrl);

    return next;
  }

  private normalizeWallpaperInput(
    input: UpdateUiPreferencesInput['wallpaper'],
    current: UiPreferences,
  ): WallpaperPreference {
    if (input.source === 'none') {
      return { source: 'none', presetId: null, customUrl: null };
    }

    if (input.source === 'preset') {
      const presetId = input.presetId?.trim() || null;
      if (!presetId || !isWallpaperPresetId(presetId)) {
        throw new BadRequestException('Choose a valid wallpaper');
      }
      return {
        source: 'preset',
        presetId,
        customUrl: current.wallpaper.customUrl ?? null,
      };
    }

    const customUrl = input.customUrl?.trim() || current.wallpaper.customUrl;
    if (!customUrl) {
      throw new BadRequestException(
        'Upload a wallpaper before selecting a custom theme',
      );
    }

    return {
      source: 'custom',
      presetId: null,
      customUrl,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, uiPreferences: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private async deletePreviousCustomBestEffort(previousUrl?: string | null) {
    if (!previousUrl) {
      return;
    }

    try {
      if (this.objectStorage.isS3FilePath(previousUrl)) {
        await this.objectStorage.deleteObject(previousUrl);
        return;
      }

      const marker = '/users/';
      const idx = previousUrl.indexOf(marker);
      if (idx >= 0) {
        const key = previousUrl.slice(idx + 1);
        await this.objectStorage.deleteObject(key);
      }
    } catch {
      // best effort
    }
  }
}
