export const LOGISTICS_SHIPMENT_STATUSES = [
  'draft',
  'created',
  'awaiting_pickup',
  'rider_assigned',
  'pickup_in_progress',
  'picked_up',
  'at_origin_hub',
  'in_transit',
  'at_destination_hub',
  'assigned_for_delivery',
  'out_for_delivery',
  'delivery_attempted',
  'delivered',
  'delivery_failed',
  'rescheduled',
  'returned',
  'cancelled',
  'lost',
  'damaged',
] as const;

export type LogisticsShipmentStatus =
  (typeof LOGISTICS_SHIPMENT_STATUSES)[number];

export const LOGISTICS_SHIPMENT_STATUS_LABELS: Record<
  LogisticsShipmentStatus,
  string
> = {
  draft: 'Draft',
  created: 'Shipment Created',
  awaiting_pickup: 'Awaiting Pickup',
  rider_assigned: 'Rider Assigned',
  pickup_in_progress: 'Pickup In Progress',
  picked_up: 'Picked Up',
  at_origin_hub: 'At Origin Hub',
  in_transit: 'In Transit',
  at_destination_hub: 'At Destination Hub',
  assigned_for_delivery: 'Assigned for Delivery',
  out_for_delivery: 'Out for Delivery',
  delivery_attempted: 'Delivery Attempted',
  delivered: 'Delivered',
  delivery_failed: 'Delivery Failed',
  rescheduled: 'Rescheduled',
  returned: 'Returned',
  cancelled: 'Cancelled',
  lost: 'Lost',
  damaged: 'Damaged',
};

/** Allowed transitions. Empty array = terminal (no outbound transitions). */
export const LOGISTICS_STATUS_TRANSITIONS: Record<
  LogisticsShipmentStatus,
  LogisticsShipmentStatus[]
> = {
  draft: ['created', 'cancelled'],
  created: ['awaiting_pickup', 'cancelled'],
  awaiting_pickup: ['rider_assigned', 'cancelled'],
  rider_assigned: ['pickup_in_progress', 'awaiting_pickup', 'cancelled'],
  pickup_in_progress: ['picked_up', 'awaiting_pickup', 'cancelled'],
  picked_up: [
    'at_origin_hub',
    'in_transit',
    'assigned_for_delivery',
    'cancelled',
  ],
  at_origin_hub: ['in_transit', 'cancelled'],
  in_transit: [
    'at_destination_hub',
    'assigned_for_delivery',
    'lost',
    'damaged',
    'cancelled',
  ],
  at_destination_hub: ['assigned_for_delivery', 'cancelled'],
  assigned_for_delivery: [
    'out_for_delivery',
    'at_destination_hub',
    'cancelled',
  ],
  out_for_delivery: [
    'delivered',
    'delivery_attempted',
    'delivery_failed',
    'cancelled',
  ],
  delivery_attempted: [
    'out_for_delivery',
    'rescheduled',
    'delivery_failed',
    'returned',
    'cancelled',
  ],
  delivery_failed: ['rescheduled', 'out_for_delivery', 'returned', 'cancelled'],
  rescheduled: ['assigned_for_delivery', 'out_for_delivery', 'cancelled'],
  delivered: [],
  returned: ['delivered', 'cancelled'],
  cancelled: [],
  lost: [],
  damaged: ['returned', 'cancelled'],
};

export const LOGISTICS_PAYMENT_STATUSES = [
  'unpaid',
  'partial',
  'paid',
  'refunded',
  'not_applicable',
] as const;

export type LogisticsPaymentStatus =
  (typeof LOGISTICS_PAYMENT_STATUSES)[number];

export const LOGISTICS_COD_STATUSES = [
  'not_applicable',
  'pending',
  'assigned',
  'collected',
  'partially_collected',
  'failed',
  'refunded',
  'settled',
] as const;

export type LogisticsCodStatus = (typeof LOGISTICS_COD_STATUSES)[number];

export const LOGISTICS_COD_STATUS_LABELS: Record<LogisticsCodStatus, string> = {
  not_applicable: 'N/A',
  pending: 'Pending',
  assigned: 'Assigned',
  collected: 'Collected',
  partially_collected: 'Partially collected',
  failed: 'Failed',
  refunded: 'Refunded',
  settled: 'Settled',
};

export const LOGISTICS_COD_PAYMENT_METHODS = [
  'cash',
  'pos',
  'bank_transfer',
  'online',
] as const;
export type LogisticsCodPaymentMethod =
  (typeof LOGISTICS_COD_PAYMENT_METHODS)[number];
export const LOGISTICS_COD_PAYMENT_METHOD_LABELS: Record<
  LogisticsCodPaymentMethod,
  string
> = {
  cash: 'Cash',
  pos: 'POS',
  bank_transfer: 'Bank transfer',
  online: 'Online',
};

export const LOGISTICS_COMMISSION_TYPES = ['fixed', 'percent_of_fee'] as const;
export type LogisticsCommissionType =
  (typeof LOGISTICS_COMMISSION_TYPES)[number];
export const LOGISTICS_COMMISSION_TYPE_LABELS: Record<
  LogisticsCommissionType,
  string
> = {
  fixed: 'Fixed amount',
  percent_of_fee: '% of delivery fee',
};

export const LOGISTICS_COMMISSION_STATUSES = [
  'pending',
  'approved',
  'paid',
  'void',
] as const;
export type LogisticsCommissionStatus =
  (typeof LOGISTICS_COMMISSION_STATUSES)[number];
export const LOGISTICS_COMMISSION_STATUS_LABELS: Record<
  LogisticsCommissionStatus,
  string
> = {
  pending: 'Pending',
  approved: 'Approved',
  paid: 'Paid',
  void: 'Void',
};

export const LOGISTICS_PRIORITIES = [
  'standard',
  'express',
  'same_day',
] as const;

export type LogisticsPriority = (typeof LOGISTICS_PRIORITIES)[number];

export const LOGISTICS_PACKAGE_TYPES = [
  'document',
  'parcel',
  'fragile',
  'perishable',
  'bulk',
  'other',
] as const;

export type LogisticsPackageType = (typeof LOGISTICS_PACKAGE_TYPES)[number];

export const LOGISTICS_RIDER_STATUSES = [
  'active',
  'inactive',
  'suspended',
  'on_leave',
  'offline',
  'available',
  'busy',
] as const;

export type LogisticsRiderStatus = (typeof LOGISTICS_RIDER_STATUSES)[number];

export const LOGISTICS_RIDER_STATUS_LABELS: Record<
  LogisticsRiderStatus,
  string
> = {
  active: 'Active',
  inactive: 'Inactive',
  suspended: 'Suspended',
  on_leave: 'On Leave',
  offline: 'Offline',
  available: 'Available',
  busy: 'Busy',
};

export const LOGISTICS_VEHICLE_TYPES = [
  'motorcycle',
  'car',
  'van',
  'truck',
  'bicycle',
  'other',
] as const;

export type LogisticsVehicleType = (typeof LOGISTICS_VEHICLE_TYPES)[number];

export const LOGISTICS_VEHICLE_TYPE_LABELS: Record<
  LogisticsVehicleType,
  string
> = {
  motorcycle: 'Motorcycle',
  car: 'Car',
  van: 'Van',
  truck: 'Truck',
  bicycle: 'Bicycle',
  other: 'Other',
};

export const LOGISTICS_FAILURE_REASONS = [
  'recipient_unavailable',
  'wrong_address',
  'recipient_refused',
  'phone_unreachable',
  'customer_requested_reschedule',
  'security_access_issue',
  'vehicle_problem',
  'weather',
  'other',
] as const;

export type LogisticsFailureReason = (typeof LOGISTICS_FAILURE_REASONS)[number];

export const LOGISTICS_FAILURE_REASON_LABELS: Record<
  LogisticsFailureReason,
  string
> = {
  recipient_unavailable: 'Recipient unavailable',
  wrong_address: 'Wrong address',
  recipient_refused: 'Recipient refused',
  phone_unreachable: 'Phone unreachable',
  customer_requested_reschedule: 'Customer requested reschedule',
  security_access_issue: 'Security / access issue',
  vehicle_problem: 'Vehicle problem',
  weather: 'Weather',
  other: 'Other',
};

export const LOGISTICS_HUB_STATUSES = ['active', 'inactive'] as const;
export type LogisticsHubStatus = (typeof LOGISTICS_HUB_STATUSES)[number];
export const LOGISTICS_HUB_STATUS_LABELS: Record<LogisticsHubStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
};

export const LOGISTICS_DELIVERY_RUN_STATUSES = [
  'draft',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
] as const;
export type LogisticsDeliveryRunStatus =
  (typeof LOGISTICS_DELIVERY_RUN_STATUSES)[number];
export const LOGISTICS_DELIVERY_RUN_STATUS_LABELS: Record<
  LogisticsDeliveryRunStatus,
  string
> = {
  draft: 'Draft',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function getLogisticsStatusLabel(status: string): string {
  return (
    LOGISTICS_SHIPMENT_STATUS_LABELS[status as LogisticsShipmentStatus] ??
    status
  );
}

export function canTransitionLogisticsStatus(
  from: LogisticsShipmentStatus,
  to: LogisticsShipmentStatus,
): boolean {
  return LOGISTICS_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export type LogisticsNavItem = {
  id: string;
  label: string;
  href: string;
  exact?: boolean;
  children?: LogisticsNavItem[];
};

/** Sidebar + in-page logistics sub-menu (order matches product IA). */
export const LOGISTICS_NAV_OPERATIONS: LogisticsNavItem[] = [
  {
    id: 'logistics-overview',
    label: 'Overview',
    href: '/logistics',
    exact: true,
  },
  { id: 'logistics-dispatch', label: 'Dispatch', href: '/logistics/dispatch' },
  {
    id: 'logistics-shipments',
    label: 'Shipments',
    href: '/logistics/shipments',
    children: [
      {
        id: 'logistics-shipments-manage',
        label: 'Manage Shipments',
        href: '/logistics/shipments',
      },
      {
        id: 'logistics-create',
        label: 'Create',
        href: '/logistics/shipments/new',
        exact: true,
      },
    ],
  },
  {
    id: 'logistics-address-book',
    label: 'Address Book',
    href: '/logistics/address-book',
  },
  { id: 'logistics-runs', label: 'Runs', href: '/logistics/runs' },
  { id: 'logistics-riders', label: 'Riders', href: '/logistics/riders' },
  { id: 'logistics-pricing', label: 'Pricing', href: '/logistics/pricing' },
  { id: 'logistics-cod', label: 'COD', href: '/logistics/cod' },
  {
    id: 'logistics-commissions',
    label: 'Commissions',
    href: '/logistics/commissions',
  },
  {
    id: 'logistics-reports',
    label: 'Reports',
    href: '/logistics/reports',
    children: [
      {
        id: 'logistics-reports-overview',
        label: 'Operations',
        href: '/logistics/reports',
        exact: true,
      },
      {
        id: 'logistics-reports-revenue',
        label: 'Revenue',
        href: '/logistics/reports/revenue',
      },
      {
        id: 'logistics-reports-commissions',
        label: 'Commissions',
        href: '/logistics/reports/commissions',
      },
      {
        id: 'logistics-reports-cod',
        label: 'COD',
        href: '/logistics/reports/cod',
      },
    ],
  },
  {
    id: 'logistics-settings',
    label: 'Settings',
    href: '/logistics/settings',
    children: [
      {
        id: 'logistics-settings-general',
        label: 'General',
        href: '/logistics/settings',
        exact: true,
      },
      { id: 'logistics-hubs', label: 'Hubs', href: '/logistics/hubs' },
      { id: 'logistics-zones', label: 'Zones', href: '/logistics/zones' },
    ],
  },
];

export function flattenLogisticsNav(
  items: LogisticsNavItem[] = LOGISTICS_NAV_OPERATIONS,
): LogisticsNavItem[] {
  const result: LogisticsNavItem[] = [];
  for (const item of items) {
    if (item.children?.length) {
      result.push(...flattenLogisticsNav(item.children));
    } else {
      result.push(item);
    }
  }
  return result;
}

/** Horizontal shell tabs — primary ops only (Create/Runs/COD/Hubs/Zones/Settings live in sidebar). */
export const LOGISTICS_SHELL_NAV: LogisticsNavItem[] = [
  {
    id: 'logistics-overview',
    label: 'Overview',
    href: '/logistics',
    exact: true,
  },
  { id: 'logistics-dispatch', label: 'Dispatch', href: '/logistics/dispatch' },
  {
    id: 'logistics-shipments-manage',
    label: 'Shipments',
    href: '/logistics/shipments',
  },
  {
    id: 'logistics-address-book',
    label: 'Address Book',
    href: '/logistics/address-book',
  },
  { id: 'logistics-riders', label: 'Riders', href: '/logistics/riders' },
  { id: 'logistics-pricing', label: 'Pricing', href: '/logistics/pricing' },
  {
    id: 'logistics-commissions',
    label: 'Commissions',
    href: '/logistics/commissions',
  },
  { id: 'logistics-reports', label: 'Reports', href: '/logistics/reports' },
];
