'use client';

import { ANALYTICS_EVENTS, trackAnalytics } from '@saas/constants';
import { type DriveStep } from 'driver.js';
import { useCallback, useEffect, useRef } from 'react';
import { createSaasTourDriver } from './tour-driver';
import type { Driver } from 'driver.js';

const TOUR_STORAGE_KEY = 'saas-onboarding-tour-completed';

export const dashboardTourSteps: DriveStep[] = [
  {
    element: '[data-tour="sidebar"]',
    popover: {
      title: 'Your workspace',
      description:
        'This sidebar is your command center. Jump between dashboard, properties, marketplace, and installed addons.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="nav-dashboard"]',
    popover: {
      title: 'Dashboard overview',
      description:
        'Start here for a quick snapshot of your portfolio and shortcuts to key areas.',
      side: 'right',
    },
  },
  {
    element: '[data-tour="nav-properties"]',
    popover: {
      title: 'Manage properties',
      description:
        'Add buildings, track units, and organize your entire property portfolio.',
      side: 'right',
    },
  },
  {
    element: '[data-tour="nav-marketplace"]',
    popover: {
      title: 'Extend with addons',
      description:
        'Browse CRM, rent collection, maintenance, and more. Install trials and subscribe when ready.',
      side: 'right',
    },
  },
  {
    element: '[data-tour="nav-support-header"]',
    popover: {
      title: 'Support is one click away',
      description:
        'Open a ticket for billing, addons, Creative Studio, or account help — right from the header.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="theme-toggle"]',
    popover: {
      title: 'Light or dark mode',
      description:
        'Switch themes anytime for comfortable viewing day or night.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-restart"]',
    popover: {
      title: 'Need a refresher?',
      description:
        'Replay this tour anytime from the header. You are ready to explore.',
      side: 'bottom',
    },
  },
];

export function hasCompletedTour(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  return localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
}

export function markTourCompleted(): void {
  localStorage.setItem(TOUR_STORAGE_KEY, 'true');
}

export function resetTourCompletion(): void {
  localStorage.removeItem(TOUR_STORAGE_KEY);
}

export function useOnboardingTour(steps: DriveStep[] = dashboardTourSteps) {
  const driverRef = useRef<Driver | null>(null);

  useEffect(() => {
    driverRef.current = createSaasTourDriver({
      onDestroyed: () => {
        markTourCompleted();
        trackAnalytics(ANALYTICS_EVENTS.ONBOARDING_TOUR_COMPLETED);
      },
    });

    return () => {
      driverRef.current?.destroy();
      driverRef.current = null;
    };
  }, []);

  const startTour = useCallback(
    (force = false) => {
      if (!force && hasCompletedTour()) {
        return;
      }

      trackAnalytics(ANALYTICS_EVENTS.ONBOARDING_TOUR_STARTED);
      driverRef.current?.setSteps(steps);
      driverRef.current?.drive();
    },
    [steps],
  );

  const restartTour = useCallback(() => {
    resetTourCompletion();
    startTour(true);
  }, [startTour]);

  return { startTour, restartTour };
}
