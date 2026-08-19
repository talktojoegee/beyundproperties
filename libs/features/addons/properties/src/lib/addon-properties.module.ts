import { Module } from '@nestjs/common';
import { FeaturePropertiesModule } from '@saas/feature-properties';
import { PropertiesAddon, propertiesAddonProvider } from './properties.addon';

@Module({
  imports: [FeaturePropertiesModule],
  providers: [PropertiesAddon, propertiesAddonProvider],
  exports: [propertiesAddonProvider],
})
export class AddonPropertiesModule {}
