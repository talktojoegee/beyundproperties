import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const mediaMimeCategoryEnum = z.enum([
  'all',
  'image',
  'pdf',
  'document',
  'spreadsheet',
  'presentation',
]);

export const mediaFileSortByEnum = z.enum([
  'createdAt',
  'fileSize',
  'fileName',
]);

export const mediaSortOrderEnum = z.enum(['asc', 'desc']);

export const listEmployeeMediaSchema = paginationSchema.extend({
  folderId: z.string().uuid().optional().nullable(),
  search: z.string().trim().max(200).optional(),
  mimeCategory: mediaMimeCategoryEnum.optional(),
  uploadedFrom: z.string().date().optional(),
  uploadedTo: z.string().date().optional(),
  sortBy: mediaFileSortByEnum.optional(),
  sortOrder: mediaSortOrderEnum.optional(),
  unlockToken: z.string().max(2000).optional(),
});

export const createEmployeeMediaFolderSchema = z.object({
  name: z.string().trim().min(1).max(255),
  parentId: z.string().uuid().optional().nullable(),
});

export const updateEmployeeMediaFolderSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
});

export const lockEmployeeMediaSchema = z.object({
  pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4 to 8 digits'),
});

export const unlockEmployeeMediaSchema = z.object({
  pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4 to 8 digits'),
});

export const createEmployeeMediaShareSchema = z
  .object({
    sharedWithEmployeeId: z.string().uuid(),
    folderId: z.string().uuid().optional().nullable(),
    fileId: z.string().uuid().optional().nullable(),
    permission: z.enum(['view']).default('view'),
  })
  .refine((value) => Boolean(value.folderId) !== Boolean(value.fileId), {
    message: 'Provide either folderId or fileId',
  });

export const createTenantMediaShareSchema = z
  .object({
    sharedWithMembershipId: z.string().uuid().optional().nullable(),
    sharedWithEmployeeId: z.string().uuid().optional().nullable(),
    folderId: z.string().uuid().optional().nullable(),
    fileId: z.string().uuid().optional().nullable(),
    permission: z.enum(['view']).default('view'),
  })
  .refine((value) => Boolean(value.folderId) !== Boolean(value.fileId), {
    message: 'Provide either folderId or fileId',
  })
  .refine(
    (value) =>
      Boolean(value.sharedWithMembershipId) !==
      Boolean(value.sharedWithEmployeeId),
    {
      message: 'Provide either sharedWithMembershipId or sharedWithEmployeeId',
    },
  );

export const listTenantMediaSharesSchema = z
  .object({
    folderId: z.string().uuid().optional().nullable(),
    fileId: z.string().uuid().optional().nullable(),
  })
  .refine((value) => Boolean(value.folderId) !== Boolean(value.fileId), {
    message: 'Provide either folderId or fileId',
  });

export type ListEmployeeMediaInput = z.infer<typeof listEmployeeMediaSchema>;
export type CreateEmployeeMediaFolderInput = z.infer<
  typeof createEmployeeMediaFolderSchema
>;
export type UpdateEmployeeMediaFolderInput = z.infer<
  typeof updateEmployeeMediaFolderSchema
>;
export type LockEmployeeMediaInput = z.infer<typeof lockEmployeeMediaSchema>;
export type UnlockEmployeeMediaInput = z.infer<
  typeof unlockEmployeeMediaSchema
>;
export type CreateEmployeeMediaShareInput = z.infer<
  typeof createEmployeeMediaShareSchema
>;
export type CreateTenantMediaShareInput = z.infer<
  typeof createTenantMediaShareSchema
>;
export type ListTenantMediaSharesInput = z.infer<
  typeof listTenantMediaSharesSchema
>;

export const presignTenantMediaFilesSchema = z.object({
  folderId: z.string().uuid().optional().nullable(),
  files: z
    .array(
      z.object({
        fileName: z.string().trim().min(1).max(255),
        contentType: z.string().trim().min(1).max(120),
        size: z
          .number()
          .int()
          .positive()
          .max(25 * 1024 * 1024),
      }),
    )
    .min(1)
    .max(10),
});

export const completeTenantMediaFilesSchema = z.object({
  folderId: z.string().uuid().optional().nullable(),
  files: z
    .array(
      z.object({
        filePath: z.string().trim().min(1).max(500),
        fileName: z.string().trim().min(1).max(255),
        contentType: z.string().trim().min(1).max(120),
        size: z
          .number()
          .int()
          .positive()
          .max(25 * 1024 * 1024),
      }),
    )
    .min(1)
    .max(10),
});

export type PresignTenantMediaFilesInput = z.infer<
  typeof presignTenantMediaFilesSchema
>;
export type CompleteTenantMediaFilesInput = z.infer<
  typeof completeTenantMediaFilesSchema
>;
