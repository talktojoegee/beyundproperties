import { AddonCatalogItemDto } from '@saas/types';
import { getAddonMarketing } from '@saas/constants';

export function normalizeAddonCatalogItem(
  addon: AddonCatalogItemDto,
  catalog: AddonCatalogItemDto[] = [],
): AddonCatalogItemDto {
  const marketing = getAddonMarketing(addon.slug);
  const dependencies = addon.dependencies ?? [];
  const dependents = catalog
    .filter((item) => (item.dependencies ?? []).includes(addon.slug))
    .map((item) => item.slug);
  const relatedAddons =
    addon.relatedAddons && addon.relatedAddons.length > 0
      ? addon.relatedAddons
      : [...new Set([...dependencies, ...dependents])].filter(
          (slug) => slug !== addon.slug,
        );

  return {
    ...addon,
    dependencies,
    relatedAddons,
    businessBenefits:
      addon.businessBenefits && addon.businessBenefits.length > 0
        ? addon.businessBenefits
        : marketing.businessBenefits,
    longDescription: addon.longDescription ?? marketing.longDescription,
  };
}
