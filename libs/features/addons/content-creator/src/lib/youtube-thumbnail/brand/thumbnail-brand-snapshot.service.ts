import { Injectable } from '@nestjs/common';
import type { ThumbnailBrandSnapshot } from '../contracts/dai-thumbnail-director.contract';
import { DEFAULT_COMPOSITOR_CAPABILITIES } from '../validation/brief-validator';

@Injectable()
export class ThumbnailBrandSnapshotService {
  snapshot(brandVaultId?: string | null): ThumbnailBrandSnapshot {
    if (!brandVaultId?.trim()) {
      return {
        brandVaultId: 'none',
        version: 'none',
        allowedFonts: DEFAULT_COMPOSITOR_CAPABILITIES.supportedFontKeys,
        primaryColours: ['#FFFFFF', '#111111'],
        accentColours: ['#F5C542'],
        logoAssetId: null,
        logoMaxRelativeWidth: 0.18,
        safeMargins: '6%',
        forbiddenTreatments: [
          'giant_text_rectangle',
          'copied_reference_layout',
          'invented_logo',
        ],
      };
    }
    return {
      brandVaultId: brandVaultId.trim(),
      version: 'frozen-v1',
      allowedFonts: DEFAULT_COMPOSITOR_CAPABILITIES.supportedFontKeys,
      primaryColours: ['#FFFFFF', '#111111'],
      accentColours: ['#F5C542'],
      logoAssetId: null,
      logoMaxRelativeWidth: 0.18,
      safeMargins: '6%',
      forbiddenTreatments: [
        'giant_text_rectangle',
        'copied_reference_layout',
        'invented_logo',
      ],
    };
  }
}
