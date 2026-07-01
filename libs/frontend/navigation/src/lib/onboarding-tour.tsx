'use client';

import {
  driver,
  type DriveStep,
  type Driver,
  type PopoverDOM,
} from 'driver.js';
import 'driver.js/dist/driver.css';
import { useCallback, useEffect, useRef } from 'react';

const TOUR_STORAGE_KEY = 'saas-onboarding-tour-completed';

function styleTourPopover(popover: PopoverDOM): void {
  popover.wrapper.classList.add('saas-tour-popover');

  Object.assign(popover.title.style, {
    background: '#c00000',
    color: '#ffffff',
    margin: '0',
    padding: '14px 16px',
    fontSize: '15px',
    fontWeight: '600',
    lineHeight: '1.4',
  });

  Object.assign(popover.description.style, {
    color: '#687d92',
    margin: '0',
    padding: '16px 16px 8px',
    fontSize: '14px',
    lineHeight: '1.55',
  });

  Object.assign(popover.footer.style, {
    margin: '0',
    padding: '12px 16px 16px',
    background: '#ffffff',
  });

  Object.assign(popover.progress.style, {
    color: '#8486a7',
    fontSize: '12px',
  });

  Object.assign(popover.closeButton.style, {
    color: 'rgba(255, 255, 255, 0.8)',
  });

  for (const btn of [popover.previousButton, popover.nextButton]) {
    btn.style.borderRadius = '8px';
    btn.style.fontSize = '13px';
    btn.style.fontWeight = '500';
    btn.style.padding = '8px 14px';
    btn.style.border = 'none';
    btn.style.textShadow = 'none';
  }

  Object.assign(popover.previousButton.style, {
    background: '#eef2f7',
    color: '#323a46',
  });

  Object.assign(popover.nextButton.style, {
    background: '#c00000',
    color: '#ffffff',
  });
}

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
    driverRef.current = driver({
      showProgress: true,
      animate: true,
      smoothScroll: true,
      overlayOpacity: 0.5,
      stagePadding: 8,
      stageRadius: 10,
      popoverClass: 'saas-tour-popover',
      onPopoverRender: styleTourPopover,
      nextBtnText: 'Next',
      prevBtnText: 'Back',
      doneBtnText: 'Done',
      progressText: '{{current}} of {{total}}',
      onDestroyed: () => {
        markTourCompleted();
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
