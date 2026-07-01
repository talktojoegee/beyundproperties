import { AsyncLocalStorage } from 'async_hooks';
import { TenantStatus } from '@saas/constants';

export interface TenantContextData {
  tenantId?: string;
  slug?: string;
  name?: string;
  status?: TenantStatus;
  config: Record<string, unknown>;
  branding: Record<string, unknown>;
  addons: string[];
  bypass: boolean;
}

const defaultContext = (): TenantContextData => ({
  config: {},
  branding: {},
  addons: [],
  bypass: false,
});

export class TenantContext {
  private static readonly storage = new AsyncLocalStorage<TenantContextData>();

  static run<T>(fn: () => T): T {
    return this.storage.run(defaultContext(), fn);
  }

  static runWith<T>(data: TenantContextData, fn: () => T): T {
    return this.storage.run(data, fn);
  }

  static get(): TenantContextData | undefined {
    return this.storage.getStore();
  }

  static getOrThrow(): TenantContextData {
    const store = this.get();
    if (!store?.tenantId) {
      throw new Error('Tenant context is not available');
    }
    return store;
  }

  static patch(partial: Partial<TenantContextData>): void {
    const store = this.storage.getStore();
    if (store) {
      Object.assign(store, partial);
    }
  }

  static get tenantId(): string | undefined {
    return this.storage.getStore()?.tenantId;
  }

  static get bypass(): boolean {
    return this.storage.getStore()?.bypass ?? false;
  }
}
