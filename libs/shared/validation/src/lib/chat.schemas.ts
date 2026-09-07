import { z } from 'zod';

export const createChatRoomSchema = z
  .object({
    type: z.enum(['dm', 'group']),
    name: z.string().trim().min(1).max(120).optional(),
    memberMembershipIds: z.array(z.string().uuid()).min(1).max(50),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'group' && !value.name?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Group name is required',
        path: ['name'],
      });
    }
    if (value.type === 'dm' && value.memberMembershipIds.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Direct messages require exactly one other member',
        path: ['memberMembershipIds'],
      });
    }
  });

export const listChatMessagesSchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const sendChatMessageSchema = z
  .object({
    body: z.string().trim().max(4000).default(''),
    mediaFileIds: z.array(z.string().uuid()).max(5).default([]),
  })
  .superRefine((value, ctx) => {
    if (!value.body.trim() && value.mediaFileIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Message text or at least one file is required',
        path: ['body'],
      });
    }
  });

export const addChatRoomMembersSchema = z.object({
  memberMembershipIds: z.array(z.string().uuid()).min(1).max(50),
});

export const updateChatRoomSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export type CreateChatRoomInput = z.infer<typeof createChatRoomSchema>;
export type ListChatMessagesInput = z.infer<typeof listChatMessagesSchema>;
export type SendChatMessageInput = z.infer<typeof sendChatMessageSchema>;
export type AddChatRoomMembersInput = z.infer<typeof addChatRoomMembersSchema>;
export type UpdateChatRoomInput = z.infer<typeof updateChatRoomSchema>;
