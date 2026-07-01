export interface AddonFrontendMetadata {
  slug: string;
  name: string;
  version: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  permission?: string;
  children?: NavItem[];
}

export type LazyComponentLoader = () => Promise<{ default: unknown }>;

export interface RouteDefinition {
  path: string;
  component: LazyComponentLoader;
  permission?: string;
}

export interface DashboardWidget {
  id: string;
  title: string;
  component: LazyComponentLoader;
  permission?: string;
  defaultSize?: { w: number; h: number };
}

export interface SettingsPanel {
  id: string;
  title: string;
  component: LazyComponentLoader;
  permission?: string;
}

export interface IAddonFrontend {
  readonly metadata: AddonFrontendMetadata;

  registerNavigation(): NavItem[];
  registerRoutes(): RouteDefinition[];
  registerWidgets(): DashboardWidget[];
  registerSettings(): SettingsPanel[];
  registerPermissions(): string[];
}
