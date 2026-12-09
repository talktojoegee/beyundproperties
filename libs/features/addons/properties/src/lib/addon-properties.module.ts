import { Module } from '@nestjs/common';
import { PropertiesAddon, propertiesAddonProvider } from './properties.addon';
import {
  PropertySettingsAddon,
  propertySettingsAddonProvider,
} from './property-settings.addon';

@Module({
  providers: [
    PropertiesAddon,
    PropertySettingsAddon,
    propertiesAddonProvider,
    propertySettingsAddonProvider,
  ],
  exports: [propertiesAddonProvider, propertySettingsAddonProvider],
})
export class AddonPropertiesModule {}
