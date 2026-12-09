import {
  DEFAULT_NATIONALITY,
  isNigerianNationality,
  normalizeResidentNationality,
} from '@saas/constants';
import { z } from 'zod';

const optionalText = z.string().max(500).optional().or(z.literal(''));

export const residentIdTypeEnum = z.enum([
  'nin',
  'passport',
  'drivers_license',
  'voters_card',
  'other',
]);

export const residentGenderEnum = z.enum(['male', 'female', 'other']);

export const residentMaritalStatusEnum = z.enum([
  'single',
  'married',
  'divorced',
  'widowed',
  'other',
]);

export const residentContactPersonSchema = z.object({
  fullName: z.string().min(1, 'Full name is required').max(200),
  relationship: z.string().max(100).optional().or(z.literal('')),
  phone: z.string().min(7, 'Phone is required').max(50),
  address: optionalText,
});

export const optionalResidentContactPersonSchema = z
  .object({
    fullName: z.string().max(200).optional().or(z.literal('')),
    relationship: z.string().max(100).optional().or(z.literal('')),
    phone: z.string().max(50).optional().or(z.literal('')),
    address: optionalText,
  })
  .optional();

export const residentGuarantorSchema = z.object({
  fullName: z.string().min(1, 'Guarantor name is required').max(200),
  phone: z.string().min(7, 'Guarantor phone is required').max(50),
  address: optionalText,
  occupation: z.string().max(150).optional().or(z.literal('')),
});

export const optionalResidentGuarantorSchema = z
  .object({
    fullName: z.string().max(200).optional().or(z.literal('')),
    phone: z.string().max(50).optional().or(z.literal('')),
    address: optionalText,
    occupation: z.string().max(150).optional().or(z.literal('')),
  })
  .optional();

export const residentPreviousLandlordSchema = z.object({
  fullName: z.string().max(200).optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  address: optionalText,
});

export const residentProfileSchema = z
  .object({
    title: z.string().max(20).optional().or(z.literal('')),
    dateOfBirth: z.string().max(10).optional().or(z.literal('')),
    gender: residentGenderEnum,
    maritalStatus: residentMaritalStatusEnum.optional(),
    nationality: z.string().min(1, 'Nationality is required').max(100),
    stateOfOriginId: z.string().max(10).optional().or(z.literal('')),
    lgaId: z.string().max(10).optional().or(z.literal('')),
    stateOfOrigin: z.string().max(100).optional().or(z.literal('')),
    lga: z.string().max(100).optional().or(z.literal('')),
    currentAddress: z
      .string()
      .min(1, 'Residential address is required')
      .max(500),
    currentCity: z.string().max(100).optional().or(z.literal('')),
    currentStateId: z.string().min(1, 'State is required').max(10),
    currentState: z.string().max(100).optional().or(z.literal('')),
    idType: residentIdTypeEnum,
    idNumber: z.string().min(1, 'ID number is required').max(50),
    occupation: z.string().min(1, 'Occupation is required').max(150),
    employerName: z.string().max(255).optional().or(z.literal('')),
    employerAddress: optionalText,
    monthlyIncome: z.coerce.number().min(0).optional(),
    numberOfOccupants: z.coerce.number().int().min(1).max(50).optional(),
    nextOfKin: residentContactPersonSchema,
    emergencyContact: optionalResidentContactPersonSchema,
    previousLandlord: residentPreviousLandlordSchema.optional(),
    guarantor: optionalResidentGuarantorSchema,
  })
  .superRefine((data, ctx) => {
    if (!isNigerianNationality(data.nationality)) {
      return;
    }

    if (!data.stateOfOriginId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'State of origin is required',
        path: ['stateOfOriginId'],
      });
    }

    if (!data.lgaId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'LGA of origin is required',
        path: ['lgaId'],
      });
    }
  });

function refineResidentNin(
  data: { profile?: { idType?: string; idNumber?: string } },
  ctx: z.RefinementCtx,
) {
  const idType = data.profile?.idType;
  const idNumber = data.profile?.idNumber?.trim();

  if (idType === 'nin' && idNumber && !/^\d{11}$/.test(idNumber)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'NIN must be exactly 11 digits',
      path: ['profile', 'idNumber'],
    });
  }
}

const createResidentBaseSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  middleName: z.string().max(100).optional().or(z.literal('')),
  lastName: z.string().min(1, 'Surname is required').max(100),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().min(7, 'Phone number is required').max(50),
  alternatePhone: z.string().max(50).optional().or(z.literal('')),
  profile: residentProfileSchema,
});

export const createResidentSchema =
  createResidentBaseSchema.superRefine(refineResidentNin);

export const updateResidentSchema = createResidentBaseSchema
  .partial()
  .superRefine(refineResidentNin);

export type CreateResidentFormInput = z.input<typeof createResidentSchema>;
export type ResidentProfileInput = z.infer<typeof residentProfileSchema>;
export type CreateResidentInput = z.infer<typeof createResidentSchema>;
export type UpdateResidentInput = z.infer<typeof updateResidentSchema>;

export const defaultResidentRegistrationForm = (): CreateResidentInput => ({
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  phone: '',
  alternatePhone: '',
  profile: {
    title: '',
    dateOfBirth: '',
    gender: 'male',
    maritalStatus: 'single',
    nationality: DEFAULT_NATIONALITY,
    stateOfOriginId: '',
    lgaId: '',
    stateOfOrigin: '',
    lga: '',
    currentAddress: '',
    currentCity: '',
    currentStateId: '',
    currentState: '',
    idType: 'nin',
    idNumber: '',
    occupation: '',
    employerName: '',
    employerAddress: '',
    numberOfOccupants: 1,
    nextOfKin: {
      fullName: '',
      relationship: '',
      phone: '',
      address: '',
    },
  },
});

export function residentRegistrationToCreateInput(
  values: CreateResidentInput,
): CreateResidentInput {
  const strip = (value?: string) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  };

  return {
    firstName: values.firstName.trim(),
    middleName: strip(values.middleName),
    lastName: values.lastName.trim(),
    email: strip(values.email),
    phone: values.phone.trim(),
    alternatePhone: strip(values.alternatePhone),
    profile: {
      ...values.profile,
      title: strip(values.profile.title),
      dateOfBirth: strip(values.profile.dateOfBirth),
      nationality: normalizeResidentNationality(values.profile.nationality),
      stateOfOriginId: values.profile.stateOfOriginId?.trim() ?? '',
      lgaId: values.profile.lgaId?.trim() ?? '',
      stateOfOrigin: strip(values.profile.stateOfOrigin),
      lga: strip(values.profile.lga),
      currentAddress: values.profile.currentAddress.trim(),
      currentCity: strip(values.profile.currentCity),
      currentStateId: values.profile.currentStateId.trim(),
      currentState: strip(values.profile.currentState),
      idNumber: values.profile.idNumber.trim(),
      occupation: values.profile.occupation.trim(),
      employerName: strip(values.profile.employerName),
      employerAddress: strip(values.profile.employerAddress),
      nextOfKin: {
        fullName: values.profile.nextOfKin.fullName.trim(),
        relationship: strip(values.profile.nextOfKin.relationship),
        phone: values.profile.nextOfKin.phone.trim(),
        address: strip(values.profile.nextOfKin.address),
      },
      emergencyContact: values.profile.emergencyContact?.fullName?.trim()
        ? {
            fullName: values.profile.emergencyContact.fullName.trim(),
            relationship: strip(values.profile.emergencyContact.relationship),
            phone: (values.profile.emergencyContact.phone ?? '').trim(),
            address: strip(values.profile.emergencyContact.address),
          }
        : undefined,
      previousLandlord: values.profile.previousLandlord?.fullName?.trim()
        ? {
            fullName: strip(values.profile.previousLandlord.fullName),
            phone: strip(values.profile.previousLandlord.phone),
            address: strip(values.profile.previousLandlord.address),
          }
        : undefined,
      guarantor:
        values.profile.guarantor?.fullName?.trim() &&
        values.profile.guarantor?.phone?.trim()
          ? {
              fullName: values.profile.guarantor.fullName.trim(),
              phone: values.profile.guarantor.phone.trim(),
              address: strip(values.profile.guarantor.address),
              occupation: strip(values.profile.guarantor.occupation),
            }
          : undefined,
    },
  };
}

/** Map a stored resident DTO into registration form defaults for editing. */
export function residentDtoToRegistrationForm(resident: {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  alternatePhone?: string | null;
  profile?: {
    title?: string | null;
    dateOfBirth?: string | null;
    gender?: 'male' | 'female' | 'other' | null;
    maritalStatus?:
      | 'single'
      | 'married'
      | 'divorced'
      | 'widowed'
      | 'other'
      | null;
    nationality?: string | null;
    stateOfOriginId?: string | null;
    lgaId?: string | null;
    stateOfOrigin?: string | null;
    lga?: string | null;
    currentAddress?: string | null;
    currentCity?: string | null;
    currentStateId?: string | null;
    currentState?: string | null;
    idType?:
      | 'nin'
      | 'passport'
      | 'drivers_license'
      | 'voters_card'
      | 'other'
      | null;
    idNumber?: string | null;
    occupation?: string | null;
    employerName?: string | null;
    employerAddress?: string | null;
    monthlyIncome?: number | null;
    numberOfOccupants?: number | null;
    nextOfKin?: {
      fullName?: string | null;
      relationship?: string | null;
      phone?: string | null;
      address?: string | null;
    } | null;
    emergencyContact?: {
      fullName?: string | null;
      relationship?: string | null;
      phone?: string | null;
      address?: string | null;
    } | null;
    previousLandlord?: {
      fullName?: string | null;
      phone?: string | null;
      address?: string | null;
    } | null;
    guarantor?: {
      fullName?: string | null;
      phone?: string | null;
      address?: string | null;
      occupation?: string | null;
    } | null;
  } | null;
}): CreateResidentInput {
  const defaults = defaultResidentRegistrationForm();
  const profile = resident.profile ?? {};
  const dateOfBirth = profile.dateOfBirth
    ? String(profile.dateOfBirth).slice(0, 10)
    : '';

  return {
    firstName: resident.firstName ?? '',
    middleName: resident.middleName ?? '',
    lastName: resident.lastName ?? '',
    email: resident.email ?? '',
    phone: resident.phone ?? '',
    alternatePhone: resident.alternatePhone ?? '',
    profile: {
      ...defaults.profile,
      title: profile.title ?? '',
      dateOfBirth,
      gender: profile.gender ?? 'male',
      maritalStatus: profile.maritalStatus ?? 'single',
      nationality: normalizeResidentNationality(profile.nationality),
      stateOfOriginId: profile.stateOfOriginId ?? '',
      lgaId: profile.lgaId ?? '',
      stateOfOrigin: profile.stateOfOrigin ?? '',
      lga: profile.lga ?? '',
      currentAddress: profile.currentAddress ?? '',
      currentCity: profile.currentCity ?? '',
      currentStateId: profile.currentStateId ?? '',
      currentState: profile.currentState ?? '',
      idType: profile.idType ?? 'nin',
      idNumber: profile.idNumber ?? '',
      occupation: profile.occupation ?? '',
      employerName: profile.employerName ?? '',
      employerAddress: profile.employerAddress ?? '',
      monthlyIncome: profile.monthlyIncome ?? undefined,
      numberOfOccupants: profile.numberOfOccupants ?? 1,
      nextOfKin: {
        fullName: profile.nextOfKin?.fullName ?? '',
        relationship: profile.nextOfKin?.relationship ?? '',
        phone: profile.nextOfKin?.phone ?? '',
        address: profile.nextOfKin?.address ?? '',
      },
      emergencyContact: {
        fullName: profile.emergencyContact?.fullName ?? '',
        relationship: profile.emergencyContact?.relationship ?? '',
        phone: profile.emergencyContact?.phone ?? '',
        address: profile.emergencyContact?.address ?? '',
      },
      previousLandlord: {
        fullName: profile.previousLandlord?.fullName ?? '',
        phone: profile.previousLandlord?.phone ?? '',
        address: profile.previousLandlord?.address ?? '',
      },
      guarantor: {
        fullName: profile.guarantor?.fullName ?? '',
        phone: profile.guarantor?.phone ?? '',
        address: profile.guarantor?.address ?? '',
        occupation: profile.guarantor?.occupation ?? '',
      },
    },
  };
}
