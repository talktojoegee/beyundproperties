import { BadRequestException, Injectable } from '@nestjs/common';
import {
  canTransitionLogisticsStatus,
  LOGISTICS_STATUS_TRANSITIONS,
  type LogisticsShipmentStatus,
} from '@saas/constants';

@Injectable()
export class LogisticsStateMachine {
  assertTransition(
    from: LogisticsShipmentStatus,
    to: LogisticsShipmentStatus,
  ): void {
    if (from === to) {
      throw new BadRequestException(`Shipment is already in status "${from}"`);
    }

    if (!canTransitionLogisticsStatus(from, to)) {
      throw new BadRequestException(
        `Invalid status transition from "${from}" to "${to}"`,
      );
    }
  }

  allowedNext(from: LogisticsShipmentStatus): LogisticsShipmentStatus[] {
    return [...(LOGISTICS_STATUS_TRANSITIONS[from] ?? [])];
  }
}
