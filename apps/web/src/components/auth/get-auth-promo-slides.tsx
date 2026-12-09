'use client';

import type { AuthPromoSlide, AuthPromoVariant } from './auth-promo-slides';
import {
  AuthAddonsPreview,
  AuthDashboardPreview,
  AuthWorkflowPreview,
} from './auth-promo-previews';

export function getAuthPromoSlides(
  variant: AuthPromoVariant,
): AuthPromoSlide[] {
  if (variant === 'register') {
    return [
      {
        id: 'register-workspace',
        title: 'Create a workspace built for your property business.',
        description:
          'Set up your portfolio in minutes, invite your team, and start managing listings, tenants, and rent from one place.',
        preview: <AuthDashboardPreview />,
      },
      {
        id: 'register-addons',
        title: 'Everything property teams need — included.',
        description:
          'Listings, tenancy, ownership, CRM, rent collection, HR, accounting, and AI are ready the moment you sign up.',
        preview: <AuthAddonsPreview />,
      },
      {
        id: 'register-grow',
        title: 'Grow your portfolio without switching tools.',
        description:
          'Add buildings, units, and staff as you scale — keep owners, tenants, and finance connected in the same workspace.',
        preview: <AuthWorkflowPreview />,
      },
    ];
  }

  return [
    {
      id: 'login-welcome',
      title: 'Welcome back to your property workspace.',
      description:
        'Manage listings, tenants, rent, and operations from one connected platform built for real estate.',
      preview: <AuthDashboardPreview />,
    },
    {
      id: 'login-workflows',
      title: 'Keep occupancy, leases, and collections in sync.',
      description:
        'Track units, renewals, owner records, and payments with a clear audit trail across your portfolio.',
      preview: <AuthWorkflowPreview />,
    },
    {
      id: 'login-modular',
      title: 'One account for your whole property team.',
      description:
        'Start with core modules, then install free and premium addons from the marketplace as your portfolio grows.',
      preview: <AuthAddonsPreview />,
    },
  ];
}
