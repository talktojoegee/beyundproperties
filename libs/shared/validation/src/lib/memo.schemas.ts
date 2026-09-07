import { z } from 'zod';

export const officeMemoKindSchema = z.enum([
  'memo',
  'circular',
  'notice',
  'directive',
]);

export const officeMemoPrioritySchema = z.enum([
  'normal',
  'urgent',
  'confidential',
]);

export const officeMemoAudienceSchema = z.enum([
  'all_staff',
  'departments',
  'members',
]);

const officeMemoBaseSchema = z.object({
  kind: officeMemoKindSchema.default('memo'),
  priority: officeMemoPrioritySchema.default('normal'),
  audience: officeMemoAudienceSchema.default('all_staff'),
  subject: z.string().trim().min(3).max(300),
  body: z.string().trim().min(1).max(50_000),
  requiresAcknowledgement: z.boolean().default(true),
  departmentIds: z.array(z.string().uuid()).max(50).default([]),
  memberMembershipIds: z.array(z.string().uuid()).max(500).default([]),
  publish: z.boolean().default(false),
});

function refineOfficeMemoAudience(
  value: {
    audience?: z.infer<typeof officeMemoAudienceSchema>;
    departmentIds?: string[];
    memberMembershipIds?: string[];
  },
  ctx: z.RefinementCtx,
) {
  if (
    value.audience === 'departments' &&
    (value.departmentIds?.length ?? 0) === 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Select at least one department',
      path: ['departmentIds'],
    });
  }
  if (
    value.audience === 'members' &&
    (value.memberMembershipIds?.length ?? 0) === 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Select at least one recipient',
      path: ['memberMembershipIds'],
    });
  }
}

export const createOfficeMemoSchema = officeMemoBaseSchema.superRefine(
  refineOfficeMemoAudience,
);

export const updateOfficeMemoSchema = officeMemoBaseSchema
  .partial()
  .superRefine(refineOfficeMemoAudience);

export const listOfficeMemosSchema = z.object({
  folder: z.enum(['inbox', 'sent', 'drafts']).default('inbox'),
  q: z.string().trim().max(120).optional(),
});

export type CreateOfficeMemoInput = z.infer<typeof createOfficeMemoSchema>;
export type UpdateOfficeMemoInput = z.infer<typeof updateOfficeMemoSchema>;
export type ListOfficeMemosInput = z.infer<typeof listOfficeMemosSchema>;
