import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  ListEmailDeliveryLogsQuery,
  ListEmailTemplatesQuery,
  PreviewEmailTemplateInput,
  SendTestEmailInput,
  UpdateEmailAutomationInput,
  UpdateEmailTemplateInput,
} from '@saas/validation';
import {
  renderEmailTemplate,
  formatEmailCurrency,
  formatEmailDate,
  termLabelFromMonths,
} from './email-template-renderer.service';
import { EmailService } from '@saas/auth';
import { ConfigService } from '@nestjs/config';
import { EmailTriggerKey } from '@saas/constants';

@Injectable()
export class EmailTemplateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  listTemplates(query: ListEmailTemplatesQuery) {
    return this.prisma.emailTemplate.findMany({
      where: {
        category: query.category,
        triggerKey: query.triggerKey as never,
        OR: query.search
          ? [
              { name: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
            ]
          : undefined,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  listAutomations() {
    return this.prisma.emailAutomation.findMany({
      include: {
        template: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
      orderBy: { triggerKey: 'asc' },
    });
  }

  async getTemplate(id: string) {
    const template = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });
    if (!template) {
      throw new NotFoundException('Email template not found');
    }
    return template;
  }

  async updateTemplate(id: string, input: UpdateEmailTemplateInput) {
    const existing = await this.getTemplate(id);
    if (
      existing.isSystem &&
      input.category &&
      input.category !== existing.category
    ) {
      throw new BadRequestException('System templates cannot change category');
    }

    return this.prisma.emailTemplate.update({
      where: { id },
      data: input,
    });
  }

  async updateAutomation(id: string, input: UpdateEmailAutomationInput) {
    const automation = await this.prisma.emailAutomation.findUnique({
      where: { id },
    });
    if (!automation) {
      throw new NotFoundException('Email automation not found');
    }

    if (input.templateId) {
      await this.getTemplate(input.templateId);
    }

    return this.prisma.emailAutomation.update({
      where: { id },
      data: input,
      include: {
        template: {
          select: { id: true, name: true, slug: true, isActive: true },
        },
      },
    });
  }

  async preview(input: PreviewEmailTemplateInput) {
    const template = input.templateId
      ? await this.getTemplate(input.templateId)
      : input.triggerKey
        ? await this.prisma.emailTemplate.findFirst({
            where: { triggerKey: input.triggerKey as never },
          })
        : null;

    if (!template) {
      throw new NotFoundException('Template not found for preview');
    }

    const variables = {
      ...this.sampleVariables(),
      ...(input.variables ?? {}),
    };

    return renderEmailTemplate(
      template.subject,
      template.htmlBody,
      template.textBody,
      variables,
    );
  }

  async sendTestEmail(input: SendTestEmailInput) {
    const template = await this.getTemplate(input.templateId);
    const rendered = renderEmailTemplate(
      template.subject,
      template.htmlBody,
      template.textBody,
      {
        ...this.sampleVariables(),
        ...(input.variables ?? {}),
      },
    );

    await this.emailService.send({
      to: input.to,
      subject: `[TEST] ${rendered.subject}`,
      html: rendered.html,
      text: rendered.text,
    });

    return { message: `Test email sent to ${input.to}` };
  }

  listDeliveryLogs(query: ListEmailDeliveryLogsQuery) {
    const where = {
      triggerKey: query.triggerKey as never,
      status: query.status,
      OR: query.search
        ? [
            {
              recipientEmail: {
                contains: query.search,
                mode: 'insensitive' as const,
              },
            },
            {
              subject: { contains: query.search, mode: 'insensitive' as const },
            },
          ]
        : undefined,
    };

    const skip = (query.page - 1) * query.limit;

    return this.prisma.$transaction(async (tx) => {
      const [items, total] = await Promise.all([
        tx.emailDeliveryLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: query.limit,
          include: {
            template: { select: { id: true, name: true, slug: true } },
            tenant: { select: { id: true, name: true, slug: true } },
          },
        }),
        tx.emailDeliveryLog.count({ where }),
      ]);

      return {
        items,
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    });
  }

  sampleVariables(): Record<string, string> {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const appName =
      this.configService.get<string>('RESEND_FROM_NAME') ||
      this.configService.get<string>('MAILTRAP_FROM_NAME') ||
      'MyWorkspace';
    const supportEmail =
      this.configService.get<string>('RESEND_FROM_EMAIL') ||
      this.configService.get<string>('MAILTRAP_FROM_EMAIL') ||
      'support@example.com';

    return {
      customerName: 'Alex Johnson',
      customerEmail: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'Johnson',
      tenantName: 'Acme Properties',
      industryName: 'Real Estate & Property Management',
      verifyUrl: `${appUrl}/verify-email?token=sample-preview-token`,
      loginUrl: `${appUrl}/login`,
      addonName: 'CRM Suite',
      addonSlug: 'crm',
      termMonths: '3',
      termLabel: termLabelFromMonths(3),
      amountFormatted: formatEmailCurrency(45000),
      periodStart: formatEmailDate(new Date()),
      periodEnd: formatEmailDate(
        new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      ),
      actionLabel: 'Subscription confirmed',
      dashboardUrl: `${appUrl}/dashboard`,
      marketplaceUrl: `${appUrl}/dashboard/marketplace`,
      trialDays: '7',
      appName,
      supportEmail,
    };
  }

  actionLabelForTrigger(triggerKey: EmailTriggerKey): string {
    switch (triggerKey) {
      case 'addon_subscribe':
        return 'Subscription confirmed';
      case 'addon_renew':
        return 'Renewal confirmed';
      case 'addon_extend':
        return 'Extension confirmed';
      case 'addon_admin_extend':
        return 'Admin extension confirmed';
      case 'auth_verify_email':
        return 'Verify email';
      case 'auth_welcome':
        return 'Welcome';
    }
  }
}
