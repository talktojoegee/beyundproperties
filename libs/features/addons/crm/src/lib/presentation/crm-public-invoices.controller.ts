import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import {
  publicCrmInvoicePaymentSchema,
  publicCrmInvoicePaymentVerifySchema,
} from '@saas/validation';
import { CrmInvoiceService } from '../application/crm-invoice.service';
import { CrmPaymentService } from '../application/crm-payment.service';

@Controller('public/crm/invoices')
@Public()
@SkipTenant()
export class CrmPublicInvoicesController {
  constructor(
    private readonly invoices: CrmInvoiceService,
    private readonly payments: CrmPaymentService,
  ) {}

  @Get(':token')
  getByToken(@Param('token') token: string) {
    return this.invoices.getPublicByToken(token);
  }

  @Post(':token/pay/initialize')
  initializePayment(
    @Param('token') token: string,
    @Body(ZodBody(publicCrmInvoicePaymentSchema))
    body: ReturnType<typeof publicCrmInvoicePaymentSchema.parse>,
  ) {
    return this.payments.initializePublicPayment(
      token,
      body.amount,
      body.email,
    );
  }

  @Post(':token/pay/verify')
  verifyPayment(
    @Param('token') token: string,
    @Body(ZodBody(publicCrmInvoicePaymentVerifySchema))
    body: ReturnType<typeof publicCrmInvoicePaymentVerifySchema.parse>,
  ) {
    return this.payments.verifyPublicPayment(token, body.reference);
  }

  @Post(':token/pay')
  pay(
    @Param('token') token: string,
    @Body(ZodBody(publicCrmInvoicePaymentSchema))
    body: ReturnType<typeof publicCrmInvoicePaymentSchema.parse>,
  ) {
    return this.payments.createPublicPayment(token, body.amount);
  }
}
