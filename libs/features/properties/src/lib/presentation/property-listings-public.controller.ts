import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import { submitPropertyListingInquirySchema } from '@saas/validation';
import { PropertyListingService } from '../application/property-listing.service';

@Controller('public/property-listings')
@Public()
@SkipTenant()
export class PropertyListingsPublicController {
  constructor(private readonly listings: PropertyListingService) {}

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.listings.getPublicById(id);
  }

  @Post(':id/view')
  recordView(@Param('id', ParseUUIDPipe) id: string) {
    return this.listings.recordPublicView(id);
  }

  @Post(':id/inquiries')
  submitInquiry(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(submitPropertyListingInquirySchema))
    body: ReturnType<typeof submitPropertyListingInquirySchema.parse>,
  ) {
    return this.listings.submitPublicInquiry(id, body);
  }
}
