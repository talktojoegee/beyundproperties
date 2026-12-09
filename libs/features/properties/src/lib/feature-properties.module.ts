import { Module } from '@nestjs/common';
import { PropertyCategoryOptionService } from './application/property-category-option.service';
import { PropertyEstateService } from './application/property-estate.service';
import { PropertyImageService } from './application/property-image.service';
import { PropertyKindOptionService } from './application/property-kind-option.service';
import { PropertyOwnershipAuditService } from './application/property-ownership-audit.service';
import { PropertyOwnershipDocumentService } from './application/property-ownership-document.service';
import { PropertyOwnershipRequestService } from './application/property-ownership-request.service';
import { PropertyOwnershipService } from './application/property-ownership.service';
import { PropertyStatusOptionService } from './application/property-status-option.service';
import { PropertyService } from './application/property.service';
import { PropertyListingExpiryJob } from './application/property-listing-expiry.job';
import { PropertyListingService } from './application/property-listing.service';
import { PropertyEstatesController } from './presentation/property-estates.controller';
import {
  PropertyCategoryOptionsController,
  PropertyKindOptionsController,
} from './presentation/property-lookup-options.controller';
import { PropertyListingsController } from './presentation/property-listings.controller';
import { PropertyListingsPublicController } from './presentation/property-listings-public.controller';
import { PropertyOwnershipController } from './presentation/property-ownership.controller';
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
    PropertyKindOptionsController,
    PropertyCategoryOptionsController,
    PropertyEstatesController,
    PropertyOwnershipController,
    PropertyListingsController,
    PropertyListingsPublicController,
    PropertiesController,
    BuildingsController,
    UnitsController,
    OwnersController,
  ],
  providers: [
    PropertyService,
    PropertyEstateService,
    PropertyOwnershipAuditService,
    PropertyOwnershipService,
    PropertyOwnershipDocumentService,
    PropertyOwnershipRequestService,
    PropertyKindOptionService,
    PropertyCategoryOptionService,
    PropertyImageService,
    PropertyStatusOptionService,
    PropertyListingService,
    PropertyListingExpiryJob,
  ],
  exports: [
    PropertyService,
    PropertyEstateService,
    PropertyOwnershipService,
    PropertyKindOptionService,
    PropertyCategoryOptionService,
    PropertyStatusOptionService,
    PropertyListingService,
  ],
})
export class FeaturePropertiesModule {}
