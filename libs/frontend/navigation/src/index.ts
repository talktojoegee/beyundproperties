export { DashboardShell } from './lib/dashboard-shell';
export { RequestProgressBar } from './lib/request-progress-bar';
export { useOnboardingTour } from './lib/onboarding-tour';
export { useAddonTour, buildAddonTourSteps } from './lib/addon-tour';
export { PageHeader } from './lib/page-header';
export { AppLogo } from './lib/app-logo';
export { AuthCard, AuthRedirecting, AuthShell } from './lib/auth-shell';
export {
  AuthBodyClass,
  LahomesAuthLogo,
  LahomesPageTitle,
  LahomesScripts,
  LAHOMES_CSS,
  LAHOMES_JS,
} from './lahomes';
export {
  buildNavSections,
  coreNavItems,
  filterNavByPermissions,
  normalizeNavHref,
  resolveNavIcon,
  resolveNavIconClass,
} from './lib/nav-utils';
export type { AppNavItem, AppNavSection } from './lib/nav-utils';
