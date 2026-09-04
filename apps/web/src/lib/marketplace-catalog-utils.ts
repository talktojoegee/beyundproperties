import { AddonCatalogItemDto } from '@saas/types';
import { PORTFOLIO_ADDON_SLUGS } from '@saas/constants';

export function matchesAddonSearch(
  addon: AddonCatalogItemDto,
  query: string,
): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  const haystack = [
    addon.name,
    addon.slug,
    addon.description ?? '',
    addon.longDescription ?? '',
    ...(addon.dependencies ?? []),
    ...(addon.relatedAddons ?? []),
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(normalized);
}

export function filterMarketplaceCatalog(
  catalog: AddonCatalogItemDto[],
  query: string,
): AddonCatalogItemDto[] {
  return catalog.filter((addon) => matchesAddonSearch(addon, query));
}

export function partitionMarketplaceCatalog(catalog: AddonCatalogItemDto[]) {
  const portfolioSlugs = new Set<string>(PORTFOLIO_ADDON_SLUGS);
  const portfolio: AddonCatalogItemDto[] = [];
  const extensions: AddonCatalogItemDto[] = [];

  for (const addon of catalog) {
    if (portfolioSlugs.has(addon.slug)) {
      portfolio.push(addon);
    } else {
      extensions.push(addon);
    }
  }

  return { portfolio, extensions };
}

export type MarketplacePricingTab = 'free' | 'premium';

export function partitionMarketplaceByPricing(catalog: AddonCatalogItemDto[]) {
  const free: AddonCatalogItemDto[] = [];
  const premium: AddonCatalogItemDto[] = [];

  for (const addon of catalog) {
    if (Number(addon.price) > 0) {
      premium.push(addon);
    } else {
      free.push(addon);
    }
  }

  return { free, premium };
}

export function filterMarketplaceByPricingTab(
  catalog: AddonCatalogItemDto[],
  tab: MarketplacePricingTab,
): AddonCatalogItemDto[] {
  const { free, premium } = partitionMarketplaceByPricing(catalog);
  return tab === 'free' ? free : premium;
}
