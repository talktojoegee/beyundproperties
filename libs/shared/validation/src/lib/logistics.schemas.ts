import {
  LOGISTICS_COD_PAYMENT_METHODS,
  LOGISTICS_COD_STATUSES,
  LOGISTICS_COMMISSION_STATUSES,
  LOGISTICS_COMMISSION_TYPES,
  LOGISTICS_FAILURE_REASONS,
  LOGISTICS_PACKAGE_TYPES,
  LOGISTICS_PAYMENT_STATUSES,
  LOGISTICS_PRIORITIES,
  LOGISTICS_RIDER_STATUSES,
  LOGISTICS_SHIPMENT_STATUSES,
  LOGISTICS_VEHICLE_TYPES,
} from '@saas/constants';
import { z } from 'zod';
import { paginationSchema } from './property.schemas';

const logisticsShipmentStatusSchema = z.enum(
  LOGISTICS_SHIPMENT_STATUSES as unknown as [
    (typeof LOGISTICS_SHIPMENT_STATUSES)[number],
    ...(typeof LOGISTICS_SHIPMENT_STATUSES)[number][],
  ],
);
const logisticsPaymentStatusSchema = z.enum(
  LOGISTICS_PAYMENT_STATUSES as unknown as [
    (typeof LOGISTICS_PAYMENT_STATUSES)[number],
    ...(typeof LOGISTICS_PAYMENT_STATUSES)[number][],
  ],
);
const logisticsCodStatusSchema = z.enum(
  LOGISTICS_COD_STATUSES as unknown as [
    (typeof LOGISTICS_COD_STATUSES)[number],
    ...(typeof LOGISTICS_COD_STATUSES)[number][],
  ],
);
const logisticsPrioritySchema = z.enum(
  LOGISTICS_PRIORITIES as unknown as [
    (typeof LOGISTICS_PRIORITIES)[number],
    ...(typeof LOGISTICS_PRIORITIES)[number][],
  ],
);
const logisticsPackageTypeSchema = z.enum(
  LOGISTICS_PACKAGE_TYPES as unknown as [
    (typeof LOGISTICS_PACKAGE_TYPES)[number],
    ...(typeof LOGISTICS_PACKAGE_TYPES)[number][],
  ],
);

const optionalEmail = z
  .string()
  .trim()
  .email()
  .max(255)
  .optional()
  .or(z.literal('').transform(() => undefined));

const partyAddressSchema = z.object({
  name: z.string().trim().min(1).max(255),
  phone: z.string().trim().min(7).max(40),
  email: optionalEmail,
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().trim().max(255).optional(),
  landmark: z.string().trim().max(255).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().max(120).optional(),
  lga: z.string().trim().max(120).optional(),
  country: z.string().trim().length(2).default('NG'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const shipmentItemSchema = z.object({
  description: z.string().trim().min(1).max(255),
  quantity: z.number().int().min(1).max(10_000).default(1),
  weightKg: z.number().min(0).max(100_000).optional(),
  declaredValue: z.number().min(0).max(1_000_000_000).optional(),
});

export const listLogisticsShipmentsSchema = paginationSchema.extend({
  status: logisticsShipmentStatusSchema.optional(),
  priority: logisticsPrioritySchema.optional(),
  paymentStatus: logisticsPaymentStatusSchema.optional(),
  codStatus: logisticsCodStatusSchema.optional(),
  riderId: z.string().uuid().optional(),
  dateFrom: z.string().datetime({ offset: true }).optional(),
  dateTo: z.string().datetime({ offset: true }).optional(),
});

export const createLogisticsShipmentSchema = z.object({
  shipmentReference: z.string().trim().max(100).optional(),
  orderReference: z.string().trim().max(100).optional(),
  priority: logisticsPrioritySchema.default('standard'),
  packageType: logisticsPackageTypeSchema.default('parcel'),
  packageDescription: z.string().trim().max(5000).optional(),
  quantity: z.number().int().min(1).max(10_000).default(1),
  weightKg: z.number().min(0).max(100_000).optional(),
  lengthCm: z.number().min(0).max(100_000).optional(),
  widthCm: z.number().min(0).max(100_000).optional(),
  heightCm: z.number().min(0).max(100_000).optional(),
  declaredValue: z.number().min(0).max(1_000_000_000).optional(),
  deliveryFee: z.number().min(0).max(1_000_000_000).default(0),
  insuranceFee: z.number().min(0).max(1_000_000_000).default(0),
  codAmount: z.number().min(0).max(1_000_000_000).default(0),
  currencyCode: z.string().trim().length(3).default('NGN'),
  sender: partyAddressSchema,
  recipient: partyAddressSchema,
  pickupAt: z.string().datetime({ offset: true }).optional(),
  expectedDeliveryAt: z.string().datetime({ offset: true }).optional(),
  notes: z.string().trim().max(5000).optional(),
  specialInstructions: z.string().trim().max(5000).optional(),
  items: z.array(shipmentItemSchema).max(50).optional(),
  publish: z.boolean().default(true),
  saveSenderContact: z.boolean().optional(),
  saveRecipientContact: z.boolean().optional(),
});

export const updateLogisticsShipmentSchema = z.object({
  shipmentReference: z.string().trim().max(100).optional(),
  orderReference: z.string().trim().max(100).optional(),
  priority: logisticsPrioritySchema.optional(),
  packageType: logisticsPackageTypeSchema.optional(),
  packageDescription: z.string().trim().max(5000).nullable().optional(),
  quantity: z.number().int().min(1).max(10_000).optional(),
  weightKg: z.number().min(0).max(100_000).nullable().optional(),
  lengthCm: z.number().min(0).max(100_000).nullable().optional(),
  widthCm: z.number().min(0).max(100_000).nullable().optional(),
  heightCm: z.number().min(0).max(100_000).nullable().optional(),
  declaredValue: z.number().min(0).max(1_000_000_000).nullable().optional(),
  deliveryFee: z.number().min(0).max(1_000_000_000).optional(),
  insuranceFee: z.number().min(0).max(1_000_000_000).optional(),
  codAmount: z.number().min(0).max(1_000_000_000).optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  specialInstructions: z.string().trim().max(5000).nullable().optional(),
  pickupAt: z.string().datetime({ offset: true }).nullable().optional(),
  expectedDeliveryAt: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional(),
  sender: partyAddressSchema.partial().optional(),
  recipient: partyAddressSchema.partial().optional(),
});

export const transitionLogisticsShipmentSchema = z.object({
  status: logisticsShipmentStatusSchema,
  location: z.string().trim().max(255).optional(),
  reason: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(5000).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const updateLogisticsSettingsSchema = z.object({
  trackingPrefix: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .regex(/^[A-Z0-9_-]+$/i, 'Prefix must be alphanumeric')
    .optional(),
  currencyCode: z.string().trim().length(3).optional(),
  defaultCountry: z.string().trim().length(2).optional(),
  allowCod: z.boolean().optional(),
  requireWeight: z.boolean().optional(),
  requireDimensions: z.boolean().optional(),
  allowInsurance: z.boolean().optional(),
  maxDeliveryAttempts: z.number().int().min(1).max(20).optional(),
  requirePodSignature: z.boolean().optional(),
  requirePodPhoto: z.boolean().optional(),
  requirePodOtp: z.boolean().optional(),
  defaultBaseFee: z.number().min(0).max(1_000_000_000).optional(),
  pricePerKg: z.number().min(0).max(1_000_000_000).optional(),
  pricePerKm: z.number().min(0).max(1_000_000_000).optional(),
  expressSurcharge: z.number().min(0).max(1_000_000_000).optional(),
  sameDaySurcharge: z.number().min(0).max(1_000_000_000).optional(),
  insuranceRatePercent: z.number().min(0).max(100).optional(),
  defaultCommissionType: z
    .enum(
      LOGISTICS_COMMISSION_TYPES as unknown as [
        (typeof LOGISTICS_COMMISSION_TYPES)[number],
        ...(typeof LOGISTICS_COMMISSION_TYPES)[number][],
      ],
    )
    .optional(),
  defaultCommissionValue: z.number().min(0).max(1_000_000_000).optional(),
  mapProvider: z.enum(['osm', 'google', 'mapbox']).optional(),
  enableLiveRiderTracking: z.boolean().optional(),
  defaultMapLat: z.number().min(-90).max(90).optional(),
  defaultMapLng: z.number().min(-180).max(180).optional(),
  defaultMapZoom: z.number().int().min(1).max(20).optional(),
});

export const publicTrackLogisticsSchema = z.object({
  trackingNumber: z.string().trim().min(4).max(64),
});

const logisticsRiderStatusSchema = z.enum(
  LOGISTICS_RIDER_STATUSES as unknown as [
    (typeof LOGISTICS_RIDER_STATUSES)[number],
    ...(typeof LOGISTICS_RIDER_STATUSES)[number][],
  ],
);
const logisticsVehicleTypeSchema = z.enum(
  LOGISTICS_VEHICLE_TYPES as unknown as [
    (typeof LOGISTICS_VEHICLE_TYPES)[number],
    ...(typeof LOGISTICS_VEHICLE_TYPES)[number][],
  ],
);
const logisticsFailureReasonSchema = z.enum(
  LOGISTICS_FAILURE_REASONS as unknown as [
    (typeof LOGISTICS_FAILURE_REASONS)[number],
    ...(typeof LOGISTICS_FAILURE_REASONS)[number][],
  ],
);

export const listLogisticsRidersSchema = paginationSchema.extend({
  status: logisticsRiderStatusSchema.optional(),
});

export const createLogisticsRiderSchema = z.object({
  riderCode: z.string().trim().max(50).optional(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(40),
  email: optionalEmail,
  address: z.string().trim().max(255).optional(),
  status: logisticsRiderStatusSchema.default('available'),
  vehicleType: logisticsVehicleTypeSchema.default('motorcycle'),
  vehicleRegistration: z.string().trim().max(50).optional(),
  vehicleModel: z.string().trim().max(100).optional(),
  licenseNumber: z.string().trim().max(100).optional(),
  licenseExpiry: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  idType: z.string().trim().max(50).optional(),
  idNumber: z.string().trim().max(100).optional(),
  emergencyContactName: z.string().trim().max(255).optional(),
  emergencyContactPhone: z.string().trim().max(40).optional(),
  bankName: z.string().trim().max(100).optional(),
  bankAccountName: z.string().trim().max(255).optional(),
  bankAccountNumber: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(5000).optional(),
  hubId: z.string().uuid().optional(),
});

export const updateLogisticsRiderSchema = createLogisticsRiderSchema.partial();

export const assignLogisticsRiderSchema = z.object({
  riderId: z.string().uuid(),
  notes: z.string().trim().max(5000).optional(),
  location: z.string().trim().max(255).optional(),
});

export const logisticsShipmentActionSchema = z.object({
  location: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(5000).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const failLogisticsDeliverySchema = logisticsShipmentActionSchema.extend(
  {
    reason: logisticsFailureReasonSchema,
    reasonNotes: z.string().trim().max(5000).optional(),
  },
);

export const returnLogisticsShipmentSchema =
  logisticsShipmentActionSchema.extend({
    reason: z.string().trim().min(1).max(255),
  });

export type ListLogisticsShipmentsInput = z.infer<
  typeof listLogisticsShipmentsSchema
>;
export type CreateLogisticsShipmentInput = z.infer<
  typeof createLogisticsShipmentSchema
>;
export type UpdateLogisticsShipmentInput = z.infer<
  typeof updateLogisticsShipmentSchema
>;
export type TransitionLogisticsShipmentInput = z.infer<
  typeof transitionLogisticsShipmentSchema
>;
export type UpdateLogisticsSettingsInput = z.infer<
  typeof updateLogisticsSettingsSchema
>;
export type ListLogisticsRidersInput = z.infer<
  typeof listLogisticsRidersSchema
>;
export type CreateLogisticsRiderInput = z.infer<
  typeof createLogisticsRiderSchema
>;
export type UpdateLogisticsRiderInput = z.infer<
  typeof updateLogisticsRiderSchema
>;
export type AssignLogisticsRiderInput = z.infer<
  typeof assignLogisticsRiderSchema
>;
export type LogisticsShipmentActionInput = z.infer<
  typeof logisticsShipmentActionSchema
>;
export type FailLogisticsDeliveryInput = z.infer<
  typeof failLogisticsDeliverySchema
>;
export type ReturnLogisticsShipmentInput = z.infer<
  typeof returnLogisticsShipmentSchema
>;

const hubStatusSchema = z.enum(['active', 'inactive']);
const runStatusSchema = z.enum([
  'draft',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
]);

export const listLogisticsHubsSchema = paginationSchema.extend({
  status: hubStatusSchema.optional(),
});

export const createLogisticsHubSchema = z.object({
  name: z.string().trim().min(1).max(150),
  code: z.string().trim().min(1).max(50),
  phone: z.string().trim().max(40).optional(),
  email: optionalEmail,
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().trim().max(255).optional(),
  landmark: z.string().trim().max(255).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().max(120).optional(),
  lga: z.string().trim().max(120).optional(),
  country: z.string().trim().length(2).default('NG'),
  managerName: z.string().trim().max(255).optional(),
  status: hubStatusSchema.default('active'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const updateLogisticsHubSchema = createLogisticsHubSchema.partial();

export const listLogisticsZonesSchema = paginationSchema.extend({
  isActive: z.coerce.boolean().optional(),
  hubId: z.string().uuid().optional(),
});

export const createLogisticsZoneSchema = z.object({
  name: z.string().trim().min(1).max(150),
  code: z.string().trim().min(1).max(50),
  state: z.string().trim().max(120).optional(),
  lga: z.string().trim().max(120).optional(),
  coverageDescription: z.string().trim().max(5000).optional(),
  baseDeliveryFee: z.number().min(0).max(1_000_000_000).default(0),
  additionalFee: z.number().min(0).max(1_000_000_000).default(0),
  estimatedHours: z.number().int().min(1).max(720).optional(),
  hubId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
});

export const updateLogisticsZoneSchema = createLogisticsZoneSchema.partial();

export const listLogisticsDispatchSchema = paginationSchema.extend({
  status: logisticsShipmentStatusSchema.optional(),
  hubId: z.string().uuid().optional(),
  zoneId: z.string().uuid().optional(),
  riderId: z.string().uuid().optional(),
  unassignedOnly: z.coerce.boolean().optional(),
});

export const listLogisticsDeliveryRunsSchema = paginationSchema.extend({
  status: runStatusSchema.optional(),
  riderId: z.string().uuid().optional(),
});

export const createLogisticsDeliveryRunSchema = z.object({
  riderId: z.string().uuid().optional(),
  hubId: z.string().uuid().optional(),
  vehicleLabel: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(5000).optional(),
  shipmentIds: z.array(z.string().uuid()).min(1).max(100),
});

export const updateLogisticsDeliveryRunSchema = z.object({
  status: runStatusSchema.optional(),
  riderId: z.string().uuid().nullable().optional(),
  hubId: z.string().uuid().nullable().optional(),
  vehicleLabel: z.string().trim().max(100).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  shipmentIds: z.array(z.string().uuid()).min(1).max(100).optional(),
});

export const moveShipmentToHubSchema = z.object({
  hubId: z.string().uuid(),
  notes: z.string().trim().max(5000).optional(),
  location: z.string().trim().max(255).optional(),
});

export const setShipmentZoneSchema = z.object({
  zoneId: z.string().uuid().nullable(),
});

export type ListLogisticsHubsInput = z.infer<typeof listLogisticsHubsSchema>;
export type CreateLogisticsHubInput = z.infer<typeof createLogisticsHubSchema>;
export type UpdateLogisticsHubInput = z.infer<typeof updateLogisticsHubSchema>;
export type ListLogisticsZonesInput = z.infer<typeof listLogisticsZonesSchema>;
export type CreateLogisticsZoneInput = z.infer<
  typeof createLogisticsZoneSchema
>;
export type UpdateLogisticsZoneInput = z.infer<
  typeof updateLogisticsZoneSchema
>;
export type ListLogisticsDispatchInput = z.infer<
  typeof listLogisticsDispatchSchema
>;
export type ListLogisticsDeliveryRunsInput = z.infer<
  typeof listLogisticsDeliveryRunsSchema
>;
export type CreateLogisticsDeliveryRunInput = z.infer<
  typeof createLogisticsDeliveryRunSchema
>;
export type UpdateLogisticsDeliveryRunInput = z.infer<
  typeof updateLogisticsDeliveryRunSchema
>;
export type MoveShipmentToHubInput = z.infer<typeof moveShipmentToHubSchema>;
export type SetShipmentZoneInput = z.infer<typeof setShipmentZoneSchema>;

const commissionTypeSchema = z.enum(
  LOGISTICS_COMMISSION_TYPES as unknown as [
    (typeof LOGISTICS_COMMISSION_TYPES)[number],
    ...(typeof LOGISTICS_COMMISSION_TYPES)[number][],
  ],
);
const commissionStatusSchema = z.enum(
  LOGISTICS_COMMISSION_STATUSES as unknown as [
    (typeof LOGISTICS_COMMISSION_STATUSES)[number],
    ...(typeof LOGISTICS_COMMISSION_STATUSES)[number][],
  ],
);
const codPaymentMethodSchema = z.enum(
  LOGISTICS_COD_PAYMENT_METHODS as unknown as [
    (typeof LOGISTICS_COD_PAYMENT_METHODS)[number],
    ...(typeof LOGISTICS_COD_PAYMENT_METHODS)[number][],
  ],
);

export const listLogisticsPricingRulesSchema = paginationSchema.extend({
  isActive: z.coerce.boolean().optional(),
});

export const createLogisticsPricingRuleSchema = z.object({
  name: z.string().trim().min(1).max(150),
  originZoneId: z.string().uuid().optional(),
  destinationZoneId: z.string().uuid().optional(),
  packageType: logisticsPackageTypeSchema.optional(),
  priority: logisticsPrioritySchema.optional(),
  minWeightKg: z.number().min(0).max(100_000).optional(),
  maxWeightKg: z.number().min(0).max(100_000).optional(),
  basePrice: z.number().min(0).max(1_000_000_000).default(0),
  pricePerKg: z.number().min(0).max(1_000_000_000).default(0),
  pricePerKm: z.number().min(0).max(1_000_000_000).default(0),
  expressSurcharge: z.number().min(0).max(1_000_000_000).default(0),
  sameDaySurcharge: z.number().min(0).max(1_000_000_000).default(0),
  sortOrder: z.number().int().min(0).max(10_000).default(100),
  isActive: z.boolean().default(true),
});

export const updateLogisticsPricingRuleSchema =
  createLogisticsPricingRuleSchema.partial();

export const quoteLogisticsPricingSchema = z.object({
  destinationZoneId: z.string().uuid().optional(),
  originZoneId: z.string().uuid().optional(),
  weightKg: z.number().min(0).max(100_000).optional(),
  distanceKm: z.number().min(0).max(10_000).optional(),
  priority: logisticsPrioritySchema.default('standard'),
  packageType: logisticsPackageTypeSchema.default('parcel'),
  declaredValue: z.number().min(0).max(1_000_000_000).optional(),
  includeInsurance: z.boolean().default(false),
  originLat: z.number().min(-90).max(90).optional(),
  originLng: z.number().min(-180).max(180).optional(),
  destinationLat: z.number().min(-90).max(90).optional(),
  destinationLng: z.number().min(-180).max(180).optional(),
});

export const listLogisticsMapMarkersSchema = z.object({
  shipmentId: z.string().uuid().optional(),
});

export const geocodeLogisticsSchema = z.object({
  query: z.string().trim().min(3).max(500),
  countryCode: z.string().trim().length(2).optional(),
});

export const logisticsDistanceSchema = z.object({
  from: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  to: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
});

export const logisticsOverviewQuerySchema = z.object({
  dateFrom: z.string().datetime({ offset: true }).optional(),
  dateTo: z.string().datetime({ offset: true }).optional(),
  riderId: z.string().uuid().optional(),
});

export const listLogisticsCodSchema = paginationSchema.extend({
  codStatus: logisticsCodStatusSchema.optional(),
  riderId: z.string().uuid().optional(),
  dateFrom: z.string().datetime({ offset: true }).optional(),
  dateTo: z.string().datetime({ offset: true }).optional(),
});

export const collectLogisticsCodSchema = z.object({
  amount: z.number().min(0.01).max(1_000_000_000),
  paymentMethod: codPaymentMethodSchema.default('cash'),
  riderId: z.string().uuid().optional(),
  notes: z.string().trim().max(5000).optional(),
});

export const remitLogisticsCodSchema = z.object({
  amount: z.number().min(0.01).max(1_000_000_000),
  paymentMethod: codPaymentMethodSchema.default('cash'),
  notes: z.string().trim().max(5000).optional(),
});

export const settleLogisticsCodSchema = z.object({
  notes: z.string().trim().max(5000).optional(),
});

export const listLogisticsCommissionsSchema = paginationSchema.extend({
  riderId: z.string().uuid().optional(),
  status: commissionStatusSchema.optional(),
  dateFrom: z.string().datetime({ offset: true }).optional(),
  dateTo: z.string().datetime({ offset: true }).optional(),
});

export const updateLogisticsCommissionSchema = z.object({
  status: commissionStatusSchema,
  notes: z.string().trim().max(5000).optional(),
});

const logisticsContactRoleSchema = z.enum(['sender', 'recipient', 'both']);

export const listLogisticsContactsSchema = paginationSchema.extend({
  role: logisticsContactRoleSchema.optional(),
});

export const createLogisticsContactSchema = z.object({
  role: logisticsContactRoleSchema.default('both'),
  name: z.string().trim().min(1).max(255),
  phone: z.string().trim().min(7).max(40),
  email: optionalEmail,
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().trim().max(255).optional(),
  landmark: z.string().trim().max(255).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().max(120).optional(),
  lga: z.string().trim().max(120).optional(),
  country: z.string().trim().length(2).default('NG'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  notes: z.string().trim().max(5000).optional(),
});

export const updateLogisticsContactSchema =
  createLogisticsContactSchema.partial();

export const notifyLogisticsShipmentSchema = z
  .object({
    audience: z.enum(['sender', 'recipient', 'both']).default('both'),
    channel: z.enum(['email', 'sms', 'both']),
    message: z.string().trim().min(1).max(2000).optional(),
    subject: z.string().trim().max(200).optional(),
    /** Approved Bulk SMS sender label (not a UUID). Required when channel includes SMS. */
    senderId: z.string().trim().min(1).max(20).optional(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.channel === 'sms' || value.channel === 'both') &&
      !value.senderId?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['senderId'],
        message:
          'Select an approved Bulk SMS sender ID before sending SMS notifications.',
      });
    }
  });

export const notifyLogisticsContactSchema = z
  .object({
    channel: z.enum(['email', 'sms', 'both']),
    message: z.string().trim().min(1).max(2000),
    subject: z.string().trim().max(200).optional(),
    /** Approved Bulk SMS sender label (not a UUID). Required when channel includes SMS. */
    senderId: z.string().trim().min(1).max(20).optional(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.channel === 'sms' || value.channel === 'both') &&
      !value.senderId?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['senderId'],
        message:
          'Select an approved Bulk SMS sender ID before sending SMS notifications.',
      });
    }
  });

export type ListLogisticsPricingRulesInput = z.infer<
  typeof listLogisticsPricingRulesSchema
>;
export type CreateLogisticsPricingRuleInput = z.infer<
  typeof createLogisticsPricingRuleSchema
>;
export type UpdateLogisticsPricingRuleInput = z.infer<
  typeof updateLogisticsPricingRuleSchema
>;
export type QuoteLogisticsPricingInput = z.infer<
  typeof quoteLogisticsPricingSchema
>;
export type ListLogisticsMapMarkersInput = z.infer<
  typeof listLogisticsMapMarkersSchema
>;
export type GeocodeLogisticsInput = z.infer<typeof geocodeLogisticsSchema>;
export type LogisticsDistanceInput = z.infer<typeof logisticsDistanceSchema>;
export type ListLogisticsCodInput = z.infer<typeof listLogisticsCodSchema>;
export type CollectLogisticsCodInput = z.infer<
  typeof collectLogisticsCodSchema
>;
export type RemitLogisticsCodInput = z.infer<typeof remitLogisticsCodSchema>;
export type SettleLogisticsCodInput = z.infer<typeof settleLogisticsCodSchema>;
export type LogisticsOverviewQueryInput = z.infer<
  typeof logisticsOverviewQuerySchema
>;
export type ListLogisticsCommissionsInput = z.infer<
  typeof listLogisticsCommissionsSchema
>;
export type UpdateLogisticsCommissionInput = z.infer<
  typeof updateLogisticsCommissionSchema
>;
export type ListLogisticsContactsInput = z.infer<
  typeof listLogisticsContactsSchema
>;
export type CreateLogisticsContactInput = z.infer<
  typeof createLogisticsContactSchema
>;
export type UpdateLogisticsContactInput = z.infer<
  typeof updateLogisticsContactSchema
>;
export type NotifyLogisticsShipmentInput = z.infer<
  typeof notifyLogisticsShipmentSchema
>;
export type NotifyLogisticsContactInput = z.infer<
  typeof notifyLogisticsContactSchema
>;
