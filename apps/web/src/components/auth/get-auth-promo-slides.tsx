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
        title: 'Choose the addons you need — nothing extra.',
        description:
          'Start with HR included free, then add CRM, properties, logistics, accounting, and more when you are ready.',
        preview: <AuthAddonsPreview />,
      },
      {
        id: 'register-grow',
        title: 'Grow on one platform without switching tools.',
        description:
          'As your operations expand, activate new capabilities inside the same workspace instead of migrating to another system.',
        preview: <AuthWorkflowPreview />,
      },
    ];
  }

  return [
    {
      id: 'login-welcome',
      title: 'Welcome back! Please sign in to your workspace.',
      description:
        'Manage properties, teams, workflows, and operations from one connected platform. Pick the addons you need and grow without switching tools.',
      preview: <AuthDashboardPreview />,
    },
    {
      id: 'login-workflows',
      title: 'Route requests through clear approval workflows.',
      description:
        'Move expenses, leave, payments, and admin requests through the right approvers with a full audit trail.',
      preview: <AuthWorkflowPreview />,
    },
    {
      id: 'login-modular',
      title: 'One account. Modular capabilities. Your pace.',
      description:
        'Use only the business modules you need today, and add more from the marketplace as your organization grows.',
      preview: <AuthAddonsPreview />,
    },
  ];
}
