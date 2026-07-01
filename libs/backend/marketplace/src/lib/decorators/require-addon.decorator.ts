import { SetMetadata } from '@nestjs/common';

export const ADDON_KEY = 'addon';
export const ADDON_WRITE_KEY = 'addon_write';

export const RequireAddon = (slug: string): MethodDecorator & ClassDecorator =>
  SetMetadata(ADDON_KEY, slug);

export const RequireAddonWrite = (
  slug: string,
): MethodDecorator & ClassDecorator => SetMetadata(ADDON_WRITE_KEY, slug);
