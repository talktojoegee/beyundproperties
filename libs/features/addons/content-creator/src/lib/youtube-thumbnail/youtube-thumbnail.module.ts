import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CreatorS3StorageService } from '../application/creator-s3-storage.service';
import { PoyoClient } from '../application/poyo.client';
import { ContentCreatorAuditService } from '../application/content-creator-audit.service';
import { ContentCreatorDefaultsService } from '../application/content-creator-defaults.service';
import { ContentCreatorMediaService } from '../application/content-creator-media.service';
import { ContentCreatorPostService } from '../application/content-creator-post.service';
import { FileStorageService } from '../host/file-storage.service';
import { ThumbnailLibraryService } from '../host/thumbnail-library.service';
import { CreditsModule } from '../host/credits.module';
import { JobEngineModule } from '../host/job-engine.module';
import { PrismaModule } from '../host/prisma.module';
import {
  ThumbnailImageProvider,
  ThumbnailHeadlineService,
  ThumbnailTextCompositor,
} from './youtube-thumbnail.brain';
import {
  PoyoThumbnailHeadlineService,
  PoyoYoutubeThumbnailProvider,
  SharpThumbnailTextCompositor,
} from './youtube-thumbnail.adapters';
import { PoyoThumbnailGateway } from './poyo/poyo-thumbnail.gateway';
import { ThumbnailDirectorService } from './director/thumbnail-director.service';
import { ThumbnailBrandSnapshotService } from './brand/thumbnail-brand-snapshot.service';
import { ThumbnailReferenceAnalyzer } from './references/reference-analyzer.service';
import { YoutubeThumbnailController } from './youtube-thumbnail.controller';
import { YoutubeThumbnailService } from './youtube-thumbnail.service';
import { ThumbnailFinalizationAdapter } from './compositor/thumbnail-finalization.adapter';
import { ThumbnailModelRoutingService } from './services/model-routing.service';
import { MobileSquintService } from './services/mobile-squint.service';
import { VisibleTextVerificationService } from './services/visible-text-verification.service';
import { DeterministicUpscaleService } from './services/deterministic-upscale.service';
import { YoutubeReferenceResolver } from './services/youtube-reference.resolver';

@Module({
  imports: [
    PrismaModule,
    JobEngineModule,
    CreditsModule,
    JwtModule.register({}),
  ],
  controllers: [YoutubeThumbnailController],
  providers: [
    YoutubeThumbnailService,
    CreatorS3StorageService,
    FileStorageService,
    PoyoClient,
    // Library publishing: stateless services, safe to instantiate per-module.
    ContentCreatorDefaultsService,
    ContentCreatorAuditService,
    ContentCreatorMediaService,
    ContentCreatorPostService,
    ThumbnailLibraryService,
    PoyoThumbnailGateway,
    PoyoYoutubeThumbnailProvider,
    PoyoThumbnailHeadlineService,
    SharpThumbnailTextCompositor,
    ThumbnailDirectorService,
    ThumbnailBrandSnapshotService,
    ThumbnailReferenceAnalyzer,
    ThumbnailModelRoutingService,
    MobileSquintService,
    VisibleTextVerificationService,
    DeterministicUpscaleService,
    YoutubeReferenceResolver,
    {
      provide: ThumbnailImageProvider,
      useExisting: PoyoYoutubeThumbnailProvider,
    },
    {
      provide: ThumbnailHeadlineService,
      useExisting: PoyoThumbnailHeadlineService,
    },
    {
      provide: ThumbnailTextCompositor,
      useExisting: SharpThumbnailTextCompositor,
    },
    ThumbnailFinalizationAdapter,
  ],
})
export class YoutubeThumbnailModule {}
