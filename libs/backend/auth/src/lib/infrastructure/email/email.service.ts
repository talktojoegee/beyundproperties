import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { request as httpsRequest } from 'node:https';
import { Resend } from 'resend';
import { PrismaService } from '@saas/database';
import {
  buildInvoiceEmailHtml,
  buildInvoiceEmailText,
} from './invoice-email.template';
import {
  buildCalendarReminderEmailHtml,
  buildCalendarReminderEmailText,
  type CalendarReminderEmailParams,
} from './calendar-reminder-email.template';
import {
  buildPasswordResetEmailHtml,
  buildPasswordResetEmailText,
} from './password-reset-email.template';
import {
  buildAuthLifecycleEmailHtml,
  buildAuthLifecycleEmailText,
  defaultAuthEmailSubject,
} from './auth-lifecycle-email.template';
import {
  buildEmployeeWelcomeEmailHtml,
  buildEmployeeWelcomeEmailText,
  type EmployeeWelcomeEmailTemplateParams,
} from './employee-welcome-email.template';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface AuthLifecycleEmailContext {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  tenantName: string;
  tenantId?: string;
  industryName?: string | null;
  token?: string;
}

export type EmailProvider = 'resend' | 'mailtrap' | 'log';

const MERGE_TAG_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

function renderMergeTags(
  subject: string,
  htmlBody: string,
  textBody: string | null | undefined,
  variables: Record<string, string>,
) {
  const replaceTags = (input: string) =>
    input.replace(MERGE_TAG_PATTERN, (_, key: string) => variables[key] ?? '');
  const html = replaceTags(htmlBody);
  const text = replaceTags(
    textBody?.trim() ||
      html
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
  );
  return { subject: replaceTags(subject), html, text };
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resendClient: Resend | null | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Provider selection:
   * - Explicit EMAIL_PROVIDER wins (resend | mailtrap | log)
   * - Else Resend when RESEND_API_KEY is set (production default)
   * - Else Mailtrap when MAILTRAP_API_TOKEN is set (local/dev)
   * - Else stdout log fallback
   */
  resolveProvider(): EmailProvider {
    const explicit = this.configService
      .get<string>('EMAIL_PROVIDER')
      ?.trim()
      .toLowerCase();

    if (
      explicit === 'resend' ||
      explicit === 'mailtrap' ||
      explicit === 'log'
    ) {
      return explicit;
    }

    // Legacy alias from earlier SES rollout
    if (explicit === 'ses') {
      return 'resend';
    }

    if (this.configService.get<string>('RESEND_API_KEY')) {
      return 'resend';
    }

    if (this.configService.get<string>('MAILTRAP_API_TOKEN')) {
      return 'mailtrap';
    }

    return 'log';
  }

  hasDeliveryConfigured(): boolean {
    const provider = this.resolveProvider();
    if (provider === 'resend') {
      return Boolean(this.configService.get<string>('RESEND_API_KEY'));
    }
    if (provider === 'mailtrap') {
      return Boolean(this.configService.get<string>('MAILTRAP_API_TOKEN'));
    }
    return false;
  }

  isSandboxMode(): boolean {
    if (this.resolveProvider() !== 'mailtrap') {
      return false;
    }
    const inboxId = this.configService.get<string>('MAILTRAP_INBOX_ID');
    return this.isMailtrapSandboxEnabled() || Boolean(inboxId);
  }

  getFromName(): string {
    return (
      this.configService.get<string>('RESEND_FROM_NAME') ||
      this.configService.get<string>('MAILTRAP_FROM_NAME') ||
      'MyWorkspace'
    );
  }

  getFromEmail(): string {
    return (
      this.configService.get<string>('RESEND_FROM_EMAIL') ||
      this.configService.get<string>('MAILTRAP_FROM_EMAIL') ||
      this.configService.get<string>(
        'SMTP_FROM',
        'noreply@workspace-engine.local',
      ) ||
      'noreply@workspace-engine.local'
    );
  }

  async send(message: EmailMessage): Promise<void> {
    const provider = this.resolveProvider();

    if (provider === 'resend') {
      await this.sendViaResend(message);
      return;
    }

    if (provider === 'mailtrap') {
      const apiToken = this.configService.get<string>('MAILTRAP_API_TOKEN');
      if (!apiToken) {
        throw new BadGatewayException(
          'EMAIL_PROVIDER=mailtrap but MAILTRAP_API_TOKEN is missing.',
        );
      }
      await this.sendViaMailtrap(apiToken, message);
      return;
    }

    this.logger.warn(
      `[DEV EMAIL — not sent] No email provider configured. Set EMAIL_PROVIDER=resend + RESEND_API_KEY, or MAILTRAP_API_TOKEN for local delivery.`,
    );
    this.logger.log(
      `[DEV EMAIL] from=${this.getFromEmail()} to=${message.to} subject="${message.subject}"`,
    );
    this.logger.log(message.text ?? message.html.replace(/<[^>]+>/g, ' '));
  }

  private getResendClient(): Resend {
    if (this.resendClient) {
      return this.resendClient;
    }

    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      throw new BadGatewayException(
        'EMAIL_PROVIDER=resend requires RESEND_API_KEY.',
      );
    }

    this.resendClient = new Resend(apiKey);
    return this.resendClient;
  }

  private async sendViaResend(message: EmailMessage): Promise<void> {
    const fromEmail = this.getFromEmail();
    const fromName = this.getFromName();
    const text =
      message.text?.trim() ||
      message.html
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    try {
      const { data, error } = await this.getResendClient().emails.send({
        from: `${fromName} <${fromEmail}>`,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text,
      });

      if (error) {
        const detail =
          typeof error === 'object' && error && 'message' in error
            ? String((error as { message: string }).message)
            : JSON.stringify(error);
        this.logger.error(`Resend send failed to=${message.to}: ${detail}`);
        throw new BadGatewayException(`Email delivery failed: ${detail}`);
      }

      this.logger.log(
        `Email sent via Resend to=${message.to} subject="${message.subject}" messageId=${data?.id ?? 'n/a'}`,
      );
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }
      const detail =
        error instanceof Error ? error.message : 'Unknown Resend error';
      this.logger.error(
        `Resend send failed to=${message.to}: ${detail}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException(`Email delivery failed: ${detail}`);
    }
  }

  private async sendViaMailtrap(
    apiToken: string,
    message: EmailMessage,
  ): Promise<void> {
    const fromEmail = this.getFromEmail();
    const fromName = this.getFromName();
    const inboxId = this.configService.get<string>('MAILTRAP_INBOX_ID');
    const useSandbox = this.isMailtrapSandboxEnabled() || Boolean(inboxId);

    const payload = {
      from: { email: fromEmail, name: fromName },
      to: [{ email: message.to }],
      subject: message.subject,
      html: message.html,
      text: message.text ?? message.html.replace(/<[^>]+>/g, ''),
    };

    if (useSandbox && inboxId) {
      await this.postMailtrap(
        `https://sandbox.api.mailtrap.io/api/send/${inboxId}`,
        apiToken,
        payload,
        'sandbox',
      );
      return;
    }

    await this.postMailtrap(
      'https://send.api.mailtrap.io/api/send',
      apiToken,
      payload,
      'sending',
    );
  }

  private isMailtrapSandboxEnabled(): boolean {
    const value = this.configService.get<boolean | string>(
      'MAILTRAP_USE_SANDBOX',
    );
    return value === true || value === 'true' || value === '1';
  }

  private async postMailtrap(
    url: string,
    apiToken: string,
    payload: Record<string, unknown>,
    mode: 'sandbox' | 'sending',
  ): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        await this.executeMailtrapRequest(url, apiToken, payload, mode);
        return;
      } catch (error) {
        lastError = error;
        if (attempt === 1 && this.isRetryableMailtrapError(error)) {
          this.logger.warn(
            `Mailtrap ${mode} request failed (attempt ${attempt}), retrying...`,
          );
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        throw error;
      }
    }

    throw lastError;
  }

  private isRetryableMailtrapError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    const message = error.message.toLowerCase();
    return (
      message.includes('fetch failed') ||
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('econnreset') ||
      message.includes('etimedout')
    );
  }

  private async executeMailtrapRequest(
    url: string,
    apiToken: string,
    payload: Record<string, unknown>,
    mode: 'sandbox' | 'sending',
  ): Promise<void> {
    let response: { statusCode: number; body: string };

    try {
      response = await this.postJson(
        url,
        {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${apiToken}`,
          'Api-Token': apiToken,
        },
        payload,
      );
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'Unknown network error';
      this.logger.error(
        `Mailtrap ${mode} network error for ${url}: ${detail}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException(
        `Could not reach Mailtrap (${mode}). Check your internet connection and Mailtrap settings, then try again.`,
      );
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      const errorBody = response.body;
      this.logger.error(
        `Mailtrap ${mode} send failed (${response.statusCode}): ${errorBody}`,
      );

      let detail = `Mailtrap ${mode} API returned ${response.statusCode}`;
      try {
        const parsed = JSON.parse(errorBody) as {
          errors?: string[];
          message?: string;
        };
        if (parsed.errors?.length) {
          detail = parsed.errors.join(', ');
        } else if (parsed.message) {
          detail = parsed.message;
        }
      } catch {
        if (errorBody.trim()) {
          detail = errorBody.slice(0, 200);
        }
      }

      if (mode === 'sending' && response.statusCode === 401) {
        throw new BadGatewayException(
          'Mailtrap sending API rejected the token. For development, set MAILTRAP_USE_SANDBOX=true and MAILTRAP_INBOX_ID in .env.',
        );
      }

      throw new BadGatewayException(`Email delivery failed: ${detail}`);
    }

    const recipient =
      Array.isArray(payload['to']) &&
      payload['to'][0] &&
      typeof payload['to'][0] === 'object' &&
      'email' in payload['to'][0]
        ? String((payload['to'][0] as { email: string }).email)
        : 'recipient';

    this.logger.log(
      `Email sent via Mailtrap ${mode} to=${recipient} subject="${String(payload['subject'])}"`,
    );
  }

  private postJson(
    url: string,
    headers: Record<string, string>,
    body: Record<string, unknown>,
  ): Promise<{ statusCode: number; body: string }> {
    return new Promise((resolve, reject) => {
      const target = new URL(url);
      const payload = JSON.stringify(body);

      const req = httpsRequest(
        {
          protocol: target.protocol,
          hostname: target.hostname,
          port: target.port || 443,
          path: `${target.pathname}${target.search}`,
          method: 'POST',
          family: 4,
          headers: {
            ...headers,
            'Content-Length': Buffer.byteLength(payload),
          },
          timeout: 25_000,
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => {
            resolve({
              statusCode: res.statusCode ?? 500,
              body: Buffer.concat(chunks).toString('utf8'),
            });
          });
        },
      );

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy(new Error('Mailtrap request timed out'));
      });
      req.write(payload);
      req.end();
    });
  }

  async sendVerificationEmail(
    context: AuthLifecycleEmailContext & { token: string },
  ): Promise<void> {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(context.token)}`;
    const variables = this.buildAuthVariables(context, { verifyUrl });

    const rendered = await this.renderAuthTemplate(
      'auth_verify_email',
      variables,
    );

    if (rendered) {
      await this.send({
        to: context.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });
      return;
    }

    // Fallback if templates are not seeded yet
    await this.send({
      to: context.email,
      subject: this.applyMergeTags(
        defaultAuthEmailSubject('auth_verify_email'),
        variables,
      ),
      html: this.applyMergeTags(
        buildAuthLifecycleEmailHtml('auth_verify_email'),
        variables,
      ),
      text: this.applyMergeTags(
        buildAuthLifecycleEmailText('auth_verify_email'),
        variables,
      ),
    });
  }

  async sendWelcomeEmail(context: AuthLifecycleEmailContext): Promise<void> {
    const variables = this.buildAuthVariables(context);
    const rendered = await this.renderAuthTemplate('auth_welcome', variables);

    if (rendered) {
      await this.send({
        to: context.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });
      return;
    }

    await this.send({
      to: context.email,
      subject: this.applyMergeTags(
        defaultAuthEmailSubject('auth_welcome'),
        variables,
      ),
      html: this.applyMergeTags(
        buildAuthLifecycleEmailHtml('auth_welcome'),
        variables,
      ),
      text: this.applyMergeTags(
        buildAuthLifecycleEmailText('auth_welcome'),
        variables,
      ),
    });
  }

  async sendEmployeeWelcomeEmail(
    to: string,
    params: EmployeeWelcomeEmailTemplateParams,
  ): Promise<void> {
    await this.send({
      to,
      subject: `Your ${params.tenantName} login details`,
      html: buildEmployeeWelcomeEmailHtml(params),
      text: buildEmployeeWelcomeEmailText(params),
    });
  }

  private buildAuthVariables(
    context: AuthLifecycleEmailContext,
    extra: Record<string, string> = {},
  ): Record<string, string> {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const appName = this.getFromName();
    const supportEmail = this.getFromEmail();
    const firstName = context.firstName?.trim() || 'there';
    const lastName = context.lastName?.trim() || '';
    const customerName =
      [firstName, lastName].filter(Boolean).join(' ') || context.email;

    return {
      firstName,
      lastName,
      customerName,
      customerEmail: context.email,
      tenantName: context.tenantName,
      industryName: context.industryName?.trim() || 'Your industry',
      verifyUrl: extra.verifyUrl ?? '',
      loginUrl: `${appUrl}/login`,
      dashboardUrl: `${appUrl}/dashboard`,
      marketplaceUrl: `${appUrl}/dashboard/marketplace`,
      billingUrl: `${appUrl}/dashboard/billing`,
      trialDays: '7',
      appName,
      supportEmail,
      ...extra,
    };
  }

  private applyMergeTags(
    template: string,
    variables: Record<string, string>,
  ): string {
    return template.replace(MERGE_TAG_PATTERN, (_, key: string) => {
      return variables[key] ?? '';
    });
  }

  private async renderAuthTemplate(
    triggerKey: 'auth_verify_email' | 'auth_welcome',
    variables: Record<string, string>,
  ) {
    try {
      const automation = await this.prisma.emailAutomation.findUnique({
        where: { triggerKey: triggerKey as never },
        include: { template: true },
      });
      const template = automation?.template;
      if (!automation?.isActive || !template?.isActive) {
        return null;
      }
      return renderMergeTags(
        template.subject,
        template.htmlBody,
        template.textBody,
        variables,
      );
    } catch (error) {
      this.logger.warn(
        `Auth email template lookup failed for ${triggerKey}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      return null;
    }
  }

  async sendPasswordResetEmail(
    email: string,
    token: string,
    tenantName: string,
  ): Promise<boolean> {
    if (!this.hasDeliveryConfigured()) {
      this.logger.warn(
        `[DEV EMAIL — not sent] Email delivery is not configured for password reset to ${email}`,
      );
      return false;
    }

    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const appName = this.getFromName();
    const link = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;
    const params = { resetUrl: link, tenantName, appName };

    await this.send({
      to: email,
      subject: `Reset your ${tenantName} password`,
      html: buildPasswordResetEmailHtml(params),
      text: buildPasswordResetEmailText(params),
    });
    return true;
  }

  async sendInvoiceEmail(params: {
    to: string;
    tenantName: string;
    invoiceNumber: string;
    title: string;
    totalAmount: string;
    balanceDue: string;
    dueDate: string | null;
    payUrl: string;
  }): Promise<void> {
    await this.send({
      to: params.to,
      subject: `Invoice ${params.invoiceNumber} from ${params.tenantName}`,
      html: buildInvoiceEmailHtml(params),
      text: buildInvoiceEmailText(params),
    });
  }

  async sendCalendarReminderEmail(
    to: string,
    params: CalendarReminderEmailParams,
  ): Promise<void> {
    await this.send({
      to,
      subject: `Reminder: ${params.title}`,
      html: buildCalendarReminderEmailHtml(params),
      text: buildCalendarReminderEmailText(params),
    });
  }
}
