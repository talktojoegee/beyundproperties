const RUNTIME_STORE_KEY = '__saas_platform_env_runtime__';

type RuntimeStore = Map<string, string>;

function getRuntimeStore(): RuntimeStore {
  const globalScope = globalThis as typeof globalThis & {
    [RUNTIME_STORE_KEY]?: RuntimeStore;
  };
  if (!globalScope[RUNTIME_STORE_KEY]) {
    globalScope[RUNTIME_STORE_KEY] = new Map<string, string>();
  }
  return globalScope[RUNTIME_STORE_KEY];
}

function normalizeEnvValue(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

export const platformEnvRuntime = {
  replaceAll(entries: Record<string, string | undefined | null>): void {
    const managedValues = getRuntimeStore();
    managedValues.clear();
    for (const [key, value] of Object.entries(entries)) {
      const normalized = normalizeEnvValue(value ?? undefined);
      if (normalized) {
        managedValues.set(key, normalized);
      }
    }
  },

  get(key: string): string | undefined {
    const managedValues = getRuntimeStore();
    return (
      normalizeEnvValue(managedValues.get(key)) ??
      normalizeEnvValue(process.env[key])
    );
  },

  hasManaged(key: string): boolean {
    return getRuntimeStore().has(key);
  },
};
