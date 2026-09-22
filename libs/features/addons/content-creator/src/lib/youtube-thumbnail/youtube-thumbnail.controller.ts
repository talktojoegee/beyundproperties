import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { RequireTenant } from '@saas/tenancy';
import { CONTENT_CREATOR_PERMISSIONS } from '../content-creator.addon';
import { CurrentUser } from '../host/auth/current-user.decorator';
import { JwtAuthGuard } from '../host/auth/jwt-auth.guard';
import {
  CreateYoutubeThumbnailDto,
  SuggestThumbnailHeadlinesDto,
  YoutubeThumbnailConfirmDto,
  YoutubeThumbnailGenerateDto,
  YoutubeThumbnailQuoteDto,
  YoutubeThumbnailReviseDto,
  YoutubeThumbnailSubmitResponseDto,
  YoutubeThumbnailUpscaleDto,
} from './youtube-thumbnail.dto';
import { YoutubeThumbnailService } from './youtube-thumbnail.service';

function extractThumbnailErrorMessage(error: unknown): string {
  if (error instanceof HttpException) {
    const response = error.getResponse();
    if (typeof response === 'string') return response;
    if (response && typeof response === 'object' && 'message' in response) {
      const message = (response as { message?: string | string[] }).message;
      if (Array.isArray(message)) return message.join('; ');
      if (typeof message === 'string') return message;
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    if (typeof record['message'] === 'string') return record['message'];
    if (record['body'] && typeof record['body'] === 'object') {
      const body = record['body'] as Record<string, unknown>;
      if (typeof body['detail'] === 'string') return body['detail'];
      if (body['detail'] !== undefined) return JSON.stringify(body['detail']);
      if (typeof body['message'] === 'string') return body['message'];
    }
  }
  return 'Thumbnail request failed';
}

function translateThumbnailError(error: unknown): HttpException {
  if (error instanceof HttpException) return error;
  const message = extractThumbnailErrorMessage(error);
  if (message.startsWith('[YouTubeThumbnail]')) {
    return new BadRequestException(
      message.replace(/^\[YouTubeThumbnail\]\s*/, ''),
    );
  }
  if (/PrismaClient|column .* does not exist|database/i.test(message)) {
    return new BadGatewayException(
      'Thumbnail job storage is temporarily unavailable. Please try again shortly.',
    );
  }
  if (
    /poyo|provider|unauthorized|forbidden|api key|POYO_API_KEY|validation failed/i.test(
      message,
    )
  ) {
    return new BadGatewayException(message);
  }
  return new BadGatewayException(
    'The thumbnail provider could not complete this request. Please try again.',
  );
}

function normalizeSuggestHeadlinesDto(
  dto: SuggestThumbnailHeadlinesDto,
): SuggestThumbnailHeadlinesDto {
  const topic =
    (typeof dto.topic === 'string' && dto.topic.trim()) ||
    (typeof dto.title === 'string' && dto.title.trim()) ||
    dto.topic;
  return {
    ...dto,
    topic: typeof topic === 'string' ? topic.trim() : topic,
  };
}

@Controller(['youtube-thumbnail', 'thumbnail'])
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CONTENT_CREATOR)
@UseGuards(JwtAuthGuard)
export class YoutubeThumbnailController {
  constructor(private readonly thumbnails: YoutubeThumbnailService) {}

  @Get('catalog')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getCatalog() {
    return this.thumbnails.getCatalog();
  }

  @Post('suggest-headlines')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async suggestHeadlines(
    @CurrentUser() user: { sub: string },
    @Body() dto: SuggestThumbnailHeadlinesDto,
  ) {
    try {
      return await this.thumbnails.suggestHeadlines(
        user.sub,
        normalizeSuggestHeadlinesDto(dto),
      );
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('preview')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  async preview(
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateYoutubeThumbnailDto,
  ) {
    try {
      return await this.thumbnails.preview(user.sub, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('preflight')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async preflight(
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateYoutubeThumbnailDto,
  ) {
    try {
      return await this.thumbnails.preflight(
        user.sub,
        dto,
        dto.headline ? 'plan' : 'explore',
      );
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('quote')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  async quote(
    @CurrentUser() user: { sub: string },
    @Body() dto: YoutubeThumbnailQuoteDto,
  ) {
    try {
      return await this.thumbnails.quote(user.sub, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('confirm')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async confirm(
    @CurrentUser() user: { sub: string },
    @Body() dto: YoutubeThumbnailConfirmDto,
  ) {
    try {
      return await this.thumbnails.confirm(user.sub, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('generate')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async generate(
    @CurrentUser() user: { sub: string },
    @Body() dto: YoutubeThumbnailGenerateDto,
  ) {
    try {
      return await this.thumbnails.generate(user.sub, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Get('jobs/:jobId')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  async getJob(
    @CurrentUser() user: { sub: string },
    @Param('jobId') jobId: string,
  ) {
    try {
      return await this.thumbnails.getStatus(user.sub, jobId);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('jobs/:jobId/revise')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async revise(
    @CurrentUser() user: { sub: string },
    @Param('jobId') jobId: string,
    @Body() dto: YoutubeThumbnailReviseDto,
  ) {
    try {
      return await this.thumbnails.revise(user.sub, jobId, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post('jobs/:jobId/upscale')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async upscale(
    @CurrentUser() user: { sub: string },
    @Param('jobId') jobId: string,
    @Body() dto: YoutubeThumbnailUpscaleDto,
  ) {
    try {
      return await this.thumbnails.upscale(user.sub, jobId, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Post()
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  async submit(
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateYoutubeThumbnailDto,
  ): Promise<YoutubeThumbnailSubmitResponseDto> {
    try {
      return await this.thumbnails.submit(user.sub, dto);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }

  @Get(':jobId')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  async getStatus(
    @CurrentUser() user: { sub: string },
    @Param('jobId') jobId: string,
  ) {
    try {
      return await this.thumbnails.getStatus(user.sub, jobId);
    } catch (error) {
      throw translateThumbnailError(error);
    }
  }
}
