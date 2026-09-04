/** Top-performing industries in Nigeria’s corporate landscape (platform catalog). */

export const DEFAULT_TENANT_INDUSTRY_ID = 'real-estate-property' as const;

export const NIGERIA_INDUSTRIES = [
  {
    id: 'oil-gas-energy',
    name: 'Oil & Gas / Energy',
    sortOrder: 10,
  },
  {
    id: 'financial-services',
    name: 'Financial Services / Banking',
    sortOrder: 20,
  },
  {
    id: 'fintech',
    name: 'Fintech',
    sortOrder: 30,
  },
  {
    id: 'telecommunications',
    name: 'Telecommunications',
    sortOrder: 40,
  },
  {
    id: 'information-technology',
    name: 'Information Technology / Software',
    sortOrder: 50,
  },
  {
    id: 'ecommerce',
    name: 'E-commerce & Digital Marketplaces',
    sortOrder: 60,
  },
  {
    id: 'agriculture-agribusiness',
    name: 'Agriculture & Agribusiness',
    sortOrder: 70,
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    sortOrder: 80,
  },
  {
    id: 'fmcg',
    name: 'FMCG / Consumer Goods',
    sortOrder: 90,
  },
  {
    id: 'retail',
    name: 'Retail & Trade',
    sortOrder: 100,
  },
  {
    id: 'real-estate-property',
    name: 'Real Estate & Property Management',
    sortOrder: 110,
  },
  {
    id: 'construction-infrastructure',
    name: 'Construction & Infrastructure',
    sortOrder: 120,
  },
  {
    id: 'mining-solid-minerals',
    name: 'Mining & Solid Minerals',
    sortOrder: 130,
  },
  {
    id: 'power-utilities',
    name: 'Power & Utilities',
    sortOrder: 140,
  },
  {
    id: 'logistics-transportation',
    name: 'Logistics & Transportation',
    sortOrder: 150,
  },
  {
    id: 'aviation',
    name: 'Aviation',
    sortOrder: 160,
  },
  {
    id: 'maritime-shipping',
    name: 'Maritime & Shipping',
    sortOrder: 170,
  },
  {
    id: 'healthcare-pharma',
    name: 'Healthcare & Pharmaceuticals',
    sortOrder: 180,
  },
  {
    id: 'education-edtech',
    name: 'Education & EdTech',
    sortOrder: 190,
  },
  {
    id: 'hospitality-tourism',
    name: 'Hospitality & Tourism',
    sortOrder: 200,
  },
  {
    id: 'media-entertainment',
    name: 'Media & Entertainment',
    sortOrder: 210,
  },
  {
    id: 'insurance',
    name: 'Insurance',
    sortOrder: 220,
  },
  {
    id: 'professional-services',
    name: 'Professional Services / Consulting',
    sortOrder: 230,
  },
  {
    id: 'legal-services',
    name: 'Legal Services',
    sortOrder: 240,
  },
  {
    id: 'automotive',
    name: 'Automotive',
    sortOrder: 250,
  },
  {
    id: 'public-sector',
    name: 'Public Sector / Government',
    sortOrder: 260,
  },
  {
    id: 'nonprofit-ngo',
    name: 'Non-profit / NGO',
    sortOrder: 270,
  },
  {
    id: 'other',
    name: 'Other',
    sortOrder: 999,
  },
] as const;

export type NigeriaIndustryId = (typeof NIGERIA_INDUSTRIES)[number]['id'];

export const NIGERIA_INDUSTRY_IDS = NIGERIA_INDUSTRIES.map(
  (industry) => industry.id,
) as [NigeriaIndustryId, ...NigeriaIndustryId[]];

export const NIGERIA_INDUSTRY_LABELS: Record<NigeriaIndustryId, string> =
  Object.fromEntries(
    NIGERIA_INDUSTRIES.map((industry) => [industry.id, industry.name]),
  ) as Record<NigeriaIndustryId, string>;
