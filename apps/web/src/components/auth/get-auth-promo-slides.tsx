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
        title: 'Create a workspace built around your business.',
        description:
          'Set up your organization in minutes, invite your team, and start with the modules that matter most to you today.',
        preview: <AuthDashboardPreview />,
      },
      {
        id: 'register-addons',
        title: 'Every module is included from day one.',
        description:
          'Properties, CRM, HR, payroll, accounting, projects, and AI are already in your workspace — ready to use.',
        preview: <AuthAddonsPreview />,
      },
      {
        id: 'register-grow',
        title: 'Grow on one platform without switching tools.',
        description:
          'As your operations expand, keep working in the same workspace instead of migrating to another system.',
        preview: <AuthWorkflowPreview />,
      },
    ];
  }

  return [
    {
      id: 'login-welcome',
      title: 'Welcome back! Please sign in to your workspace.',
      description:
        'Manage properties, people, finance, and operations from one connected platform. Every module is already included.',
      preview: <AuthDashboardPreview />,
    },
    {
      id: 'login-workflows',
      title: 'Keep people, property, and finance in one place.',
      description:
        'Run listings, tenancy, HR, payroll, and accounting together with a full audit trail.',
      preview: <AuthWorkflowPreview />,
    },
    {
      id: 'login-modular',
      title: 'One account. The full product. Your team.',
      description:
        'Properties, CRM, HR, accounting, projects, and AI are part of the application — no marketplace or add-on billing.',
      preview: <AuthAddonsPreview />,
    },
  ];
}
