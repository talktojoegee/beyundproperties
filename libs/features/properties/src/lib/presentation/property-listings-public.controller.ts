import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import {
  listPublicPropertyListingsSchema,
  submitPublicPropertyListingInquirySchema,
} from '@saas/validation';
import { PropertyListingService } from '../application/property-listing.service';

@Controller('public/property-listings')
@Public()
@SkipTenant()
export class PropertyListingsPublicController {
  constructor(private readonly listings: PropertyListingService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.listings.listPublic(
      listPublicPropertyListingsSchema.parse(query),
    );
  }

  @Get('inquiry-config')
  inquiryConfig() {
    return this.listings.getPublicInquiryConfig();
  }

  @Get(':ref')
  getByRef(@Param('ref') ref: string) {
    return this.listings.getPublicByRef(ref);
  }

  @Post(':ref/view')
  recordView(@Param('ref') ref: string) {
    return this.listings.recordPublicView(ref);
  }

  @Post(':ref/inquiries')
  submitInquiry(
    @Param('ref') ref: string,
    @Body(ZodBody(submitPublicPropertyListingInquirySchema))
    body: ReturnType<typeof submitPublicPropertyListingInquirySchema.parse>,
  ) {
    return this.listings.submitPublicInquiry(ref, body);
  }
}
