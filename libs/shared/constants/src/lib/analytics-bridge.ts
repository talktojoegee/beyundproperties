import type { AnalyticsEventName } from './analytics.constants';

type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

type AnalyticsSink = (
  event: AnalyticsEventName | string,
  properties?: AnalyticsProperties,
) => void;

let sink: AnalyticsSink | null = null;

/**
 * Register a browser analytics sink (e.g. PostHog). Safe no-op until registered.
 */
export function registerAnalyticsSink(next: AnalyticsSink | null) {
  sink = next;
}

export function trackAnalytics(
  event: AnalyticsEventName | string,
  properties?: AnalyticsProperties,
) {
  try {
    sink?.(event, properties);
  } catch {
    // never break product flows for analytics
  }
}
