/**
 * Canonical PostHog event names — keep frontend + backend in sync.
 * Prefer verb_noun past tense for completed actions.
 */
export const ANALYTICS_EVENTS = {
  // Auth / identity
  USER_SIGNED_UP: 'user_signed_up',
  USER_LOGGED_IN: 'user_logged_in',
  USER_LOGGED_OUT: 'user_logged_out',

  // Marketplace / billing
  ADDON_INSTALLED: 'addon_installed',
  ADDON_ACTIVATED: 'addon_activated',
  ADDON_DEACTIVATED: 'addon_deactivated',
  CHECKOUT_STARTED: 'checkout_started',
  CHECKOUT_COMPLETED: 'checkout_completed',
  SUBSCRIPTION_CANCELLED: 'subscription_cancelled',

  // Support
  SUPPORT_TICKET_CREATED: 'support_ticket_created',
  SUPPORT_TICKET_REPLIED: 'support_ticket_replied',

  // Creative Studio
  STUDIO_GENERATION_STARTED: 'studio_generation_started',
  STUDIO_GENERATION_COMPLETED: 'studio_generation_completed',
  STUDIO_GENERATION_FAILED: 'studio_generation_failed',

  // Product surface (client)
  PAGE_VIEWED: 'page_viewed',
  ONBOARDING_TOUR_STARTED: 'onboarding_tour_started',
  ONBOARDING_TOUR_COMPLETED: 'onboarding_tour_completed',
  ADDON_TOUR_STARTED: 'addon_tour_started',
  ADDON_TOUR_COMPLETED: 'addon_tour_completed',
} as const;

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

export const ANALYTICS_GROUPS = {
  TENANT: 'company',
} as const;
