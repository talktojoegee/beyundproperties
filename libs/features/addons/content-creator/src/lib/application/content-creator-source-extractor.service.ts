import {
  BadRequestException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { ExtractCreatorSourceInput } from '@saas/validation';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const MAX_HTML_BYTES = 1_500_000;
const MAX_TEXT_CHARS = 20_000;
const FETCH_TIMEOUT_MS = 15_000;

@Injectable()
export class ContentCreatorSourceExtractorService {
  async extractFromUrl(input: ExtractCreatorSourceInput) {
    const url = this.parseAndValidateUrl(input.url);
    await this.assertPublicHost(url.hostname);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent':
            'SaaS-ContentCreator/1.0 (+https://workspace-engine.local/content-creator)',
        },
        redirect: 'follow',
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new BadRequestException(
          'URL fetch timed out. Try a shorter page.',
        );
      }
      throw new BadRequestException(
        'Unable to fetch URL. Check the link and try again.',
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new UnprocessableEntityException(
        `URL returned HTTP ${response.status}. The page may be private or unavailable.`,
      );
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (
      !contentType.includes('text/html') &&
      !contentType.includes('text/plain')
    ) {
      throw new BadRequestException(
        'URL must point to a web page or plain text document.',
      );
    }

    const html = await this.readLimitedText(response);
    const title = this.extractTitle(html) ?? url.hostname;
    const excerpt = this.extractMetaDescription(html);
    const text = this.htmlToText(html);

    if (!text.trim()) {
      throw new UnprocessableEntityException(
        'No readable text found at this URL. Paste the content manually instead.',
      );
    }

    const normalized = text.slice(0, MAX_TEXT_CHARS);
    const wordCount = normalized.split(/\s+/).filter(Boolean).length;

    return {
      url: url.toString(),
      title,
      excerpt: excerpt ?? normalized.slice(0, 280),
      text: normalized,
      wordCount,
      truncated: text.length > MAX_TEXT_CHARS,
    };
  }

  private parseAndValidateUrl(raw: string): URL {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new BadRequestException('Invalid URL.');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new BadRequestException('Only http and https URLs are supported.');
    }

    return url;
  }

  private async assertPublicHost(hostname: string): Promise<void> {
    const normalized = hostname.toLowerCase();
    const blockedHosts = ['localhost', '0.0.0.0', '127.0.0.1', '::1'];
    if (
      blockedHosts.includes(normalized) ||
      normalized.endsWith('.local') ||
      normalized.endsWith('.internal')
    ) {
      throw new BadRequestException('Private or local URLs are not allowed.');
    }

    if (isIP(normalized)) {
      this.assertPublicIp(normalized);
      return;
    }

    const records = await lookup(normalized, { all: true });
    for (const record of records) {
      this.assertPublicIp(record.address);
    }
  }

  private assertPublicIp(address: string): void {
    if (
      address === '127.0.0.1' ||
      address === '::1' ||
      address.startsWith('10.') ||
      address.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(address) ||
      address.startsWith('169.254.') ||
      address.startsWith('fc') ||
      address.startsWith('fd') ||
      address.startsWith('fe80:')
    ) {
      throw new BadRequestException('Private network URLs are not allowed.');
    }
  }

  private async readLimitedText(response: Response): Promise<string> {
    const reader = response.body?.getReader();
    if (!reader) {
      return (await response.text()).slice(0, MAX_HTML_BYTES);
    }

    const chunks: Uint8Array[] = [];
    let total = 0;

    while (total < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) {
        break;
      }
      chunks.push(value);
      total += value.length;
    }

    await reader.cancel();
    const buffer = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
    return buffer.toString('utf8').slice(0, MAX_HTML_BYTES);
  }

  private extractTitle(html: string): string | null {
    const ogTitle = html.match(
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    );
    if (ogTitle?.[1]) {
      return this.decodeEntities(ogTitle[1].trim());
    }

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch?.[1]) {
      return this.decodeEntities(titleMatch[1].trim());
    }

    return null;
  }

  private extractMetaDescription(html: string): string | null {
    const match = html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    );
    return match?.[1] ? this.decodeEntities(match[1].trim()) : null;
  }

  private htmlToText(html: string): string {
    const articleMatch = html.match(/<article[\s\S]*?>([\s\S]*?)<\/article>/i);
    const mainMatch = html.match(/<main[\s\S]*?>([\s\S]*?)<\/main>/i);
    const bodyMatch = html.match(/<body[\s\S]*?>([\s\S]*?)<\/body>/i);
    const focused =
      articleMatch?.[1] ?? mainMatch?.[1] ?? bodyMatch?.[1] ?? html;

    return this.decodeEntities(
      focused
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<\/h[1-6]>/gi, '\n\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\u00a0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim(),
    );
  }

  private decodeEntities(value: string): string {
    return value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }
}
