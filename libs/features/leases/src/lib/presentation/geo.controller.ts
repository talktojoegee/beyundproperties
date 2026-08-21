import { Controller, Get, Query } from '@nestjs/common';
import { RequireTenant } from '@saas/tenancy';
import { GeoService } from '../application/geo.service';

/** Nigeria states/LGAs — shared reference data (not tied to a single addon). */
@Controller('geo')
@RequireTenant()
export class GeoController {
  constructor(private readonly geo: GeoService) {}

  @Get('states')
  listStates() {
    return this.geo.listStates();
  }

  @Get('lgas')
  listLgas(@Query('stateId') stateId: string) {
    return this.geo.listLgas(stateId);
  }
}
