import { Module } from '@nestjs/common';
import { PropertyImageService } from './application/property-image.service';
import { PropertyStatusOptionService } from './application/property-status-option.service';
import { PropertyService } from './application/property.service';
import { PropertyStatusOptionsController } from './presentation/property-status-options.controller';
import {
  BuildingsController,
  OwnersController,
  PropertiesController,
  UnitsController,
} from './presentation/properties.controller';

@Module({
  controllers: [
    PropertyStatusOptionsController,
    PropertiesController,
    BuildingsController,
    UnitsController,
    OwnersController,
  ],
  providers: [
    PropertyService,
    PropertyImageService,
    PropertyStatusOptionService,
  ],
  exports: [PropertyService, PropertyStatusOptionService],
})
export class FeaturePropertiesModule {}
