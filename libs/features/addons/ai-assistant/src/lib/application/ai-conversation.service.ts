import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import type {
  AiConversationDetailDto,
  AiConversationSummaryDto,
  AiMessageDto,
} from '@saas/types';
import type { CreateAiConversationInput, UpdateAiConversationInput } from '@saas/validation';
import {
  employeeFocusFromToolOutput,
  type ConversationRecordFocus,
} from './ai-follow-up.util';

@Injectable()
export class AiConversationService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    membershipId: string,
  ): Promise<AiConversationSummaryDto[]> {
    const rows = await this.prisma.aiConversation.findMany({
      where: { tenantId, membershipId, archivedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            content: true,
            role: true,
            createdAt: true,
          },
        },
      },
      take: 80,
    });

    return rows.map((row) =>
      this.toSummaryDto(row, row._count.messages, row.messages[0] ?? null),
    );
  }

  async getDetail(
    tenantId: string,
    membershipId: string,
    conversationId: string,
  ): Promise<AiConversationDetailDto> {
    const row = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, tenantId, membershipId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        _count: { select: { messages: true } },
        toolCalls: {
          where: {
            confirmation: { status: 'pending' },
          },
          include: { confirmation: true },
        },
      },
    });

    if (!row) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      ...this.toSummaryDto(
        row,
        row._count.messages,
        row.messages.length
          ? row.messages[row.messages.length - 1]
          : null,
      ),
      messages: row.messages.map((message) => this.toMessageDto(message)),
      pendingConfirmations: row.toolCalls
        .filter((call) => call.confirmation)
        .map((call) => ({
          id: call.confirmation!.id,
          toolCallId: call.id,
          status: call.confirmation!.status,
          summary: call.confirmation!.summary,
          toolName: call.toolName,
          expiresAt: call.confirmation!.expiresAt.toISOString(),
          createdAt: call.confirmation!.createdAt.toISOString(),
        })),
    };
  }

  async create(
    tenantId: string,
    membershipId: string,
    input: CreateAiConversationInput,
  ) {
    return this.prisma.aiConversation.create({
      data: {
        tenantId,
        membershipId,
        title: input.title ?? 'New conversation',
        contextModule: input.context?.module,
        contextRecordType: input.context?.recordType,
        contextRecordId: input.context?.recordId,
      },
    });
  }

  async update(
    tenantId: string,
    membershipId: string,
    conversationId: string,
    input: UpdateAiConversationInput,
  ) {
    await this.ensureOwned(tenantId, membershipId, conversationId);
    return this.prisma.aiConversation.update({
      where: { id: conversationId },
      data: { title: input.title },
    });
  }

  async archive(tenantId: string, membershipId: string, conversationId: string) {
    await this.ensureOwned(tenantId, membershipId, conversationId);
    await this.prisma.aiConversation.update({
      where: { id: conversationId },
      data: { archivedAt: new Date() },
    });
  }

  async addMessage(input: {
    conversationId: string;
    tenantId: string;
    role: 'user' | 'assistant' | 'system' | 'tool';
    content: string;
    model?: string;
    provider?: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    metadata?: Record<string, unknown>;
  }): Promise<AiMessageDto> {
    const message = await this.prisma.aiMessage.create({
      data: {
        conversationId: input.conversationId,
        tenantId: input.tenantId,
        role: input.role,
        content: input.content,
        model: input.model,
        provider: input.provider,
        promptTokens: input.promptTokens,
        completionTokens: input.completionTokens,
        totalTokens: input.totalTokens,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });

    await this.prisma.aiConversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() },
    });

    return this.toMessageDto(message);
  }

  async getRecentMessages(conversationId: string, limit = 20) {
    return this.prisma.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getRecordFocus(
    conversationId: string,
    tenantId: string,
  ): Promise<ConversationRecordFocus | null> {
    const row = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, tenantId },
      select: { contextRecordType: true, contextRecordId: true },
    });

    if (row?.contextRecordType === 'employee' && row.contextRecordId) {
      const focused = await this.loadEmployeeFocus(tenantId, row.contextRecordId);
      if (focused) {
        return focused;
      }
    }

    if (row?.contextRecordType && row.contextRecordId) {
      return { type: row.contextRecordType, id: row.contextRecordId };
    }

    const lastLookup = await this.prisma.aiToolCall.findFirst({
      where: {
        conversationId,
        tenantId,
        executed: true,
        toolName: { in: ['get_employee', 'get_employee_activity'] },
      },
      orderBy: { createdAt: 'desc' },
      select: { toolName: true, output: true },
    });

    const fromTool = employeeFocusFromToolOutput(
      lastLookup?.toolName ?? '',
      (lastLookup?.output as Record<string, unknown> | null) ?? {},
    );
    if (fromTool) {
      await this.setRecordFocus(conversationId, tenantId, fromTool);
      return this.loadEmployeeFocus(tenantId, fromTool.id);
    }

    const recent = await this.prisma.aiMessage.findMany({
      where: { conversationId, role: { in: ['assistant', 'user'] } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { content: true },
    });
    for (const message of recent) {
      const emailMatch = message.content.match(
        /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
      );
      if (!emailMatch) {
        continue;
      }
      const employee = await this.prisma.hrEmployee.findFirst({
        where: {
          tenantId,
          deletedAt: null,
          email: { equals: emailMatch[0], mode: 'insensitive' },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          employeeNumber: true,
        },
      });
      if (!employee) {
        continue;
      }
      const focus: ConversationRecordFocus = {
        type: 'employee',
        id: employee.id,
        name: [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim(),
        email: employee.email,
        employeeNumber: employee.employeeNumber,
      };
      await this.setRecordFocus(conversationId, tenantId, focus);
      return focus;
    }

    return null;
  }

  private async loadEmployeeFocus(
    tenantId: string,
    employeeId: string,
  ): Promise<ConversationRecordFocus | null> {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        employeeNumber: true,
      },
    });
    if (!employee) {
      return null;
    }
    return {
      type: 'employee',
      id: employee.id,
      name: [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim(),
      email: employee.email,
      employeeNumber: employee.employeeNumber,
    };
  }

  async setRecordFocus(
    conversationId: string,
    tenantId: string,
    focus: ConversationRecordFocus,
  ) {
    await this.prisma.aiConversation.updateMany({
      where: { id: conversationId, tenantId },
      data: {
        contextRecordType: focus.type,
        contextRecordId: focus.id,
      },
    });
  }

  async rememberFromToolResults(
    conversationId: string,
    tenantId: string,
    results: Array<{ toolName: string; output: Record<string, unknown> }>,
  ) {
    for (const result of [...results].reverse()) {
      const focus = employeeFocusFromToolOutput(result.toolName, result.output);
      if (focus) {
        await this.setRecordFocus(conversationId, tenantId, focus);
        return;
      }
    }
  }

  private async ensureOwned(
    tenantId: string,
    membershipId: string,
    conversationId: string,
  ) {
    const row = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, tenantId, membershipId },
      select: { id: true },
    });
    if (!row) {
      throw new ForbiddenException('Conversation not found');
    }
  }

  private toSummaryDto(
    row: {
      id: string;
      title: string;
      model: string | null;
      provider: string | null;
      contextModule: string | null;
      contextRecordType: string | null;
      contextRecordId: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    messageCount: number,
    lastMessage?: {
      content: string;
      role: string;
      createdAt: Date;
    } | null,
  ): AiConversationSummaryDto {
    const preview = lastMessage?.content?.replace(/\s+/g, ' ').trim() ?? '';
    return {
      id: row.id,
      title: row.title,
      model: row.model,
      provider: row.provider,
      contextModule: row.contextModule,
      contextRecordType: row.contextRecordType,
      contextRecordId: row.contextRecordId,
      messageCount,
      lastMessagePreview: preview ? preview.slice(0, 160) : null,
      lastMessageRole: lastMessage?.role ?? null,
      lastMessageAt: lastMessage?.createdAt.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toMessageDto(message: {
    id: string;
    role: string;
    content: string;
    model: string | null;
    provider: string | null;
    promptTokens: number | null;
    completionTokens: number | null;
    totalTokens: number | null;
    createdAt: Date;
  }): AiMessageDto {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      model: message.model,
      provider: message.provider,
      promptTokens: message.promptTokens,
      completionTokens: message.completionTokens,
      totalTokens: message.totalTokens,
      createdAt: message.createdAt.toISOString(),
    };
  }
}
