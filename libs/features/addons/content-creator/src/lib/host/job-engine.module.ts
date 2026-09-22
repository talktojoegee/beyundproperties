import { Module } from '@nestjs/common';
import { JobEngineMetadataResolver } from './job-engine-metadata.resolver';

@Module({
  providers: [JobEngineMetadataResolver],
  exports: [JobEngineMetadataResolver],
})
export class JobEngineModule {}
