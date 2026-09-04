import {
  canTransitionLogisticsStatus,
  LOGISTICS_STATUS_TRANSITIONS,
} from '@saas/constants';
import { LogisticsStateMachine } from './logistics-state-machine';

describe('LogisticsStateMachine', () => {
  const machine = new LogisticsStateMachine();

  it('allows awaiting_pickup → rider_assigned', () => {
    expect(() =>
      machine.assertTransition('awaiting_pickup', 'rider_assigned'),
    ).not.toThrow();
  });

  it('rejects delivered → awaiting_pickup', () => {
    expect(() =>
      machine.assertTransition('delivered', 'awaiting_pickup'),
    ).toThrow(/Invalid status transition/);
  });

  it('exposes allowed next statuses', () => {
    expect(machine.allowedNext('out_for_delivery')).toEqual(
      LOGISTICS_STATUS_TRANSITIONS.out_for_delivery,
    );
    expect(canTransitionLogisticsStatus('picked_up', 'in_transit')).toBe(true);
  });
});
