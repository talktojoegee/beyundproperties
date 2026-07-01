import { Module } from '@nestjs/common';
import { LeaseService } from './application/lease.service';
import {
  LeasesController,
  ResidentsController,
} from './presentation/leases.controller';

@Module({
  controllers: [ResidentsController, LeasesController],
  providers: [LeaseService],
  exports: [LeaseService],
})
export class FeatureLeasesModule {}
