import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '@saas/auth';
import { SubmitPlatformContactInput } from '@saas/validation';
import { PlatformSettingsService } from './platform-settings.service';

/** Cloudflare always-pass keys for local development only. */
const DEV_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
const DEV_TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';

@Injectable()
export class PlatformContactService {
  private readonly logger = new Logger(PlatformContactService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly settings: PlatformSettingsService,
    private readonly emailService: EmailService,
  ) {}

  getPublicConfig() {
    return {
      turnstileSiteKey: this.getSiteKey(),
      captchaRequired: Boolean(this.getSecretKey()),
    };
  }

  async submit(
    input: SubmitPlatformContactInput,
  ): Promise<{ message: string }> {
    await this.verifyTurnstile(input.turnstileToken);

    const platform = await this.settings.get();
    const to = platform.contactEmail?.trim();
    if (!to) {
      throw new ServiceUnavailableException(
        'Contact email is not configured for this platform yet.',
      );
    }

    const companyLine = input.company ? `\nCompany: ${input.company}` : '';
    const subject = `Contact form: ${input.name}${
      input.company ? ` (${input.company})` : ''
    }`;
    const text = [
      `New message from the public contact form`,
      '',
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      input.company ? `Company: ${input.company}` : null,
      '',
      'Message:',
      input.message,
    ]
      .filter(Boolean)
      .join('\n');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;line-height:1.5;color:#0f172a">
        <p style="margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#c00000">
          Contact form
        </p>
        <h2 style="margin:0 0 16px;font-size:20px">New message from ${escapeHtml(input.name)}</h2>
        <p style="margin:0 0 8px"><strong>Email:</strong> ${escapeHtml(input.email)}</p>
        ${
          input.company
            ? `<p style="margin:0 0 8px"><strong>Company:</strong> ${escapeHtml(input.company)}</p>`
            : ''
        }
        <p style="margin:16px 0 8px"><strong>Message</strong></p>
        <p style="margin:0;white-space:pre-wrap">${escapeHtml(input.message)}</p>
      </div>
    `;

    try {
      await this.emailService.send({
        to,
        subject,
        html,
        text,
      });
    } catch (error) {
      this.logger.error(
        `Failed to deliver contact form email${companyLine}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException(
        'Unable to deliver your message right now. Please try again shortly.',
      );
    }

    return {
      message: 'Thanks — your message was sent. We will get back to you soon.',
    };
  }

  private getSiteKey(): string | null {
    const configured = this.config.get<string>('TURNSTILE_SITE_KEY')?.trim();
    if (configured) return configured;
    if (this.isDev()) return DEV_TURNSTILE_SITE_KEY;
    return null;
  }

  private getSecretKey(): string | null {
    const configured = this.config.get<string>('TURNSTILE_SECRET_KEY')?.trim();
    if (configured) return configured;
    if (this.isDev()) return DEV_TURNSTILE_SECRET_KEY;
    return null;
  }

  private isDev(): boolean {
    return this.config.get<string>('NODE_ENV') !== 'production';
  }

  private async verifyTurnstile(token: string): Promise<void> {
    const secret = this.getSecretKey();
    if (!secret) {
      throw new ServiceUnavailableException(
        'Security check is not configured. Contact form submissions are disabled.',
      );
    }

    const body = new URLSearchParams({
      secret,
      response: token,
    });

    let payload: { success?: boolean; 'error-codes'?: string[] };
    try {
      const response = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        },
      );
      payload = (await response.json()) as typeof payload;
    } catch (error) {
      this.logger.error(
        'Turnstile verification request failed',
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadGatewayException(
        'Unable to verify the security check. Please try again.',
      );
    }

    if (!payload.success) {
      this.logger.warn(
        `Turnstile rejected token: ${(payload['error-codes'] ?? []).join(', ')}`,
      );
      throw new BadRequestException(
        'Security check failed. Please complete the captcha and try again.',
      );
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
