import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { request as httpsRequest } from 'node:https';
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

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  hasDeliveryConfigured(): boolean {
    return Boolean(this.configService.get<string>('MAILTRAP_API_TOKEN'));
  }

  isSandboxMode(): boolean {
    const inboxId = this.configService.get<string>('MAILTRAP_INBOX_ID');
    return this.isMailtrapSandboxEnabled() || Boolean(inboxId);
  }

  async send(message: EmailMessage): Promise<void> {
    const apiToken = this.configService.get<string>('MAILTRAP_API_TOKEN');

    if (apiToken) {
      await this.sendViaMailtrap(apiToken, message);
      return;
    }

    const from = this.configService.get<string>(
      'SMTP_FROM',
      'noreply@saas-properties.local',
    );

    this.logger.warn(
      `[DEV EMAIL — not sent] MAILTRAP_API_TOKEN is missing. Configure Mailtrap in .env or use the development reset link from the API response.`,
    );
    this.logger.log(
      `[DEV EMAIL] from=${from} to=${message.to} subject="${message.subject}"`,
    );
    this.logger.log(message.text ?? message.html.replace(/<[^>]+>/g, ' '));
  }

  private async sendViaMailtrap(
    apiToken: string,
    message: EmailMessage,
  ): Promise<void> {
    const fromEmail = this.configService.get<string>(
      'MAILTRAP_FROM_EMAIL',
      this.configService.get<string>('SMTP_FROM', 'noreply@example.com'),
    );
    const fromName = this.configService.get<string>(
      'MAILTRAP_FROM_NAME',
      'SaaS Properties',
    );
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

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const link = `${appUrl}/verify-email?token=${token}`;

    await this.send({
      to: email,
      subject: 'Verify your email',
      html: `<p>Click <a href="${link}">here</a> to verify your email.</p>`,
      text: `Verify your email: ${link}`,
    });
  }

  async sendPasswordResetEmail(
    email: string,
    token: string,
    tenantName: string,
  ): Promise<boolean> {
    if (!this.hasDeliveryConfigured()) {
      this.logger.warn(
        `[DEV EMAIL — not sent] MAILTRAP_API_TOKEN is missing for password reset to ${email}`,
      );
      return false;
    }

    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:4300',
    );
    const appName = this.configService.get<string>(
      'MAILTRAP_FROM_NAME',
      'SaaS Properties',
    );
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
