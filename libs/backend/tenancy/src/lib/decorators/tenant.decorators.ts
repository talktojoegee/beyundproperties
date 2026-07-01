import { SetMetadata } from '@nestjs/common';

export const SKIP_TENANT_KEY = 'skipTenant';
export const REQUIRE_TENANT_KEY = 'requireTenant';

/** Skip tenant resolution enforcement (auth, health, public routes). */
export const SkipTenant = () => SetMetadata(SKIP_TENANT_KEY, true);

/** Require a resolved tenant in context. */
export const RequireTenant = () => SetMetadata(REQUIRE_TENANT_KEY, true);
