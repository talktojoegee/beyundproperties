import { Injectable } from '@nestjs/common';
import {
  ADDON_MODULE,
  CronJobDefinition,
  EventHandlerRegistration,
  IAddonModule,
  NavigationItem,
  PermissionDefinition,
  SettingsSchema,
  WidgetDefinition,
} from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { MEDIA_PERMISSIONS } from './media.constants';

@Injectable()
export class MediaAddon implements IAddonModule {
  readonly metadata = {
    id: ADDON_SLUGS.MEDIA,
    slug: ADDON_SLUGS.MEDIA,
    name: 'Media',
    version: '1.0.0',
    description: 'Central file storage, folders, and team sharing',
  };

  registerPermissions(): PermissionDefinition[] {
    return [
      {
        slug: MEDIA_PERMISSIONS.READ,
        name: 'Read media',
        description: 'Browse organization media and shared files',
        module: ADDON_SLUGS.MEDIA,
      },
      {
        slug: MEDIA_PERMISSIONS.UPLOAD,
        name: 'Upload media',
        description: 'Create folders and upload files to central storage',
        module: ADDON_SLUGS.MEDIA,
      },
      {
        slug: MEDIA_PERMISSIONS.MANAGE,
        name: 'Manage media',
        description: 'Delete, lock, unlock, and share organization media',
        module: ADDON_SLUGS.MEDIA,
      },
    ];
  }

  registerEventHandlers(): EventHandlerRegistration[] {
    return [];
  }

  registerCronJobs(): CronJobDefinition[] {
    return [];
  }

  registerNavigation(): NavigationItem[] {
    return [
      {
        id: ADDON_SLUGS.MEDIA,
        label: 'Media',
        href: '/media',
        icon: 'media',
        permission: MEDIA_PERMISSIONS.READ,
        addonSlug: ADDON_SLUGS.MEDIA,
      },
    ];
  }

  registerWidgets(): WidgetDefinition[] {
    return [];
  }

  registerSettings(): SettingsSchema[] {
    return [];
  }

  async onInstall() {
    return undefined;
  }

  async onActivate() {
    return undefined;
  }
}

export const mediaAddonProvider = {
  provide: ADDON_MODULE,
  useClass: MediaAddon,
};

export { MEDIA_PERMISSIONS } from './media.constants';
