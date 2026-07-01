export interface AddonMetadata {
  id: string;
  slug: string;
  name: string;
  version: string;
  description?: string;
}

export interface PermissionDefinition {
  slug: string;
  name: string;
  description?: string;
  module: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  permission?: string;
  addonSlug?: string;
  children?: NavigationItem[];
}

export interface WidgetDefinition {
  id: string;
  title: string;
  component: string;
  permission?: string;
  addonSlug?: string;
  defaultSize?: { w: number; h: number };
}

export interface SettingsSchema {
  namespace: string;
  schema: Record<string, unknown>;
}

export interface EventHandlerRegistration {
  eventType: string;
  handlerToken: string;
}

export interface CronJobDefinition {
  name: string;
  cron: string;
  handlerToken: string;
}

export interface IAddonModule {
  readonly metadata: AddonMetadata;

  registerPermissions(): PermissionDefinition[];
  registerEventHandlers(): EventHandlerRegistration[];
  registerCronJobs(): CronJobDefinition[];
  registerNavigation(): NavigationItem[];
  registerWidgets(): WidgetDefinition[];
  registerSettings(): SettingsSchema[];

  onInstall?(tenantId: string): Promise<void>;
  onActivate?(tenantId: string): Promise<void>;
  onDeactivate?(tenantId: string): Promise<void>;
  onUninstall?(tenantId: string): Promise<void>;
}

/** Legacy untyped gateway — prefer IPaymentGateway from payment-gateway.interface.ts */
export interface ILegacyPaymentGateway {
  createCustomer(input: Record<string, unknown>): Promise<{ id: string }>;
  createSubscription(input: Record<string, unknown>): Promise<{ id: string }>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  createPaymentIntent(input: Record<string, unknown>): Promise<{ id: string }>;
}

export const ADDON_MODULE = Symbol('ADDON_MODULE');
