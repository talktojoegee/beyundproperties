'use client';

import { type DriveStep } from 'driver.js';
import { useCallback, useEffect, useRef } from 'react';
import {
  ADDON_SLUGS,
  ANALYTICS_EVENTS,
  type AddonSlug,
  getAddonNavPlacementLabel,
  getAddonMarketing,
  hasCompletedAddonTour,
  markAddonTourCompleted,
  PROPERTIES_NESTED_ADDON_SLUGS,
  HR_NESTED_ADDON_SLUGS,
  PROJECTS_NESTED_ADDON_SLUGS,
  trackAnalytics,
} from '@saas/constants';
import { createSaasTourDriver } from './tour-driver';

const ADDON_TOUR_NAV_PARENT: Partial<Record<AddonSlug, AddonSlug>> = {
  [ADDON_SLUGS.LEAVE]: ADDON_SLUGS.HR,
  [ADDON_SLUGS.AGENTS]: ADDON_SLUGS.PROPERTIES,
  [ADDON_SLUGS.INSPECTION]: ADDON_SLUGS.PROPERTIES,
  [ADDON_SLUGS.TENANCY]: ADDON_SLUGS.PROPERTIES,
  [ADDON_SLUGS.OWNERSHIP]: ADDON_SLUGS.PROPERTIES,
  [ADDON_SLUGS.TASKS]: ADDON_SLUGS.PROJECTS,
};

function titleCaseSlug(slug: string): string {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatHighlights(slug: string): string {
  const marketing = getAddonMarketing(slug);
  if (!marketing.businessBenefits?.length) {
    return '';
  }
  return marketing.businessBenefits
    .slice(0, 3)
    .map((line) => `• ${line}`)
    .join('\n');
}

function elementExists(selector: string): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return document.querySelector(selector) !== null;
}

function resolveTourSteps(steps: DriveStep[]): DriveStep[] {
  return steps.map((step) => {
    if (!step.element || typeof step.element !== 'string') {
      return step;
    }

    if (elementExists(step.element)) {
      return step;
    }

    const description = step.popover?.description ?? '';
    const fallbackDescription = description
      ? `${description}\n\nThis item may appear inside an expanded sidebar group.`
      : 'Open the related section in your sidebar to find this module.';

    return {
      popover: {
        ...step.popover,
        description: fallbackDescription,
        side: 'bottom',
        align: 'center',
      },
    };
  });
}

export function buildAddonTourSteps(
  slug: string,
  addonName?: string,
): DriveStep[] {
  const marketing = getAddonMarketing(slug);
  const displayName = addonName?.trim() || titleCaseSlug(slug);
  const placement = getAddonNavPlacementLabel(slug);
  const parentSlug = ADDON_TOUR_NAV_PARENT[slug as AddonSlug];
  const highlights = formatHighlights(slug);
  const intro = marketing.longDescription
    ? `${marketing.longDescription}${highlights ? `\n\n${highlights}` : ''}`
    : `${displayName} is now active in your workspace.${highlights ? `\n\n${highlights}` : ''}`;

  const steps: DriveStep[] = [
    {
      popover: {
        title: `${displayName} is active`,
        description: intro,
        side: 'bottom',
        align: 'center',
      },
    },
  ];

  if (parentSlug) {
    steps.push({
      element: `[data-tour="nav-${parentSlug}"]`,
      popover: {
        title: 'Find it in the sidebar',
        description:
          placement ??
          `Expand ${titleCaseSlug(parentSlug)} in the sidebar to reach ${displayName}.`,
        side: 'right',
        align: 'start',
      },
    });

    steps.push({
      element: `[data-tour="nav-${slug}"]`,
      popover: {
        title: displayName,
        description: `Your ${displayName} tools are listed here. Click to open the module.`,
        side: 'right',
        align: 'start',
      },
    });
  } else {
    steps.push({
      element: `[data-tour="nav-${slug}"]`,
      popover: {
        title: 'Your new sidebar shortcut',
        description: `${displayName} lives here. Expand sub-menus to reach every screen in the module.`,
        side: 'right',
        align: 'start',
      },
    });
  }

  steps.push({
    element: '[data-tour="nav-support-header"]',
    popover: {
      title: 'Need help?',
      description:
        'Reach platform support anytime from this icon — billing, Creative Studio, addons, or account questions.',
      side: 'bottom',
      align: 'end',
    },
  });

  steps.push({
    popover: {
      title: 'You are set',
      description: `Explore ${displayName} at your pace. Deactivate from Marketplace anytime without losing your data.`,
      side: 'bottom',
      align: 'center',
    },
  });

  return resolveTourSteps(steps);
}

export function isAddonTourEligible(slug: string): boolean {
  if (
    HR_NESTED_ADDON_SLUGS.includes(slug as AddonSlug) ||
    PROPERTIES_NESTED_ADDON_SLUGS.includes(slug as AddonSlug) ||
    PROJECTS_NESTED_ADDON_SLUGS.includes(slug as AddonSlug)
  ) {
    return true;
  }

  return Object.values(ADDON_SLUGS).includes(slug as AddonSlug);
}

export function useAddonTour() {
  const activeSlugRef = useRef<string | null>(null);
  const driverRef = useRef(
    createSaasTourDriver({
      onDestroyed: () => {
        const slug = activeSlugRef.current;
        if (slug) {
          markAddonTourCompleted(slug);
          trackAnalytics(ANALYTICS_EVENTS.ADDON_TOUR_COMPLETED, {
            addon_slug: slug,
          });
          activeSlugRef.current = null;
        }
      },
    }),
  );

  useEffect(() => {
    return () => {
      driverRef.current.destroy();
    };
  }, []);

  const startAddonTour = useCallback(
    (slug: string, addonName?: string, force = false) => {
      if (!isAddonTourEligible(slug)) {
        return false;
      }

      if (!force && hasCompletedAddonTour(slug)) {
        return false;
      }

      const steps = buildAddonTourSteps(slug, addonName);
      if (steps.length === 0) {
        return false;
      }

      activeSlugRef.current = slug;
      trackAnalytics(ANALYTICS_EVENTS.ADDON_TOUR_STARTED, {
        addon_slug: slug,
        addon_name: addonName ?? null,
      });
      driverRef.current.setSteps(steps);
      driverRef.current.drive();
      return true;
    },
    [],
  );

  return { startAddonTour };
}
