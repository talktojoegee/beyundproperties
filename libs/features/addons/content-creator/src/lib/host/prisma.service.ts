import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { JobEngineStatus, type Prisma } from './prisma-client';

export type JobEngineRecord = {
  id: string;
  userId: string;
  prompt: string;
  modelKey: string;
  studioId: string | null;
  aspectRatioId: string | null;
  resolutionId: string | null;
  imageOutputStyle: string | null;
  outputCount: number;
  status: JobEngineStatus;
  jobId: string | null;
  payload: Prisma.JsonValue;
  creditsUsed: number;
  errorMessage: Prisma.JsonValue | null;
  rawResponse: Prisma.JsonValue | null;
  resultUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type WhereClause = {
  id?: string;
  userId?: string;
  jobId?: string;
  status?: JobEngineStatus | { in?: JobEngineStatus[] };
  payload?: { path: string[]; equals: unknown };
  OR?: WhereClause[];
  AND?: WhereClause[];
};

function readPath(payload: Prisma.JsonValue, pathParts: string[]): unknown {
  let cur: unknown = payload;
  for (const part of pathParts) {
    if (cur == null || typeof cur !== 'object' || Array.isArray(cur))
      return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function matchesWhere(row: JobEngineRecord, where: WhereClause): boolean {
  if (where.id && row.id !== where.id) return false;
  if (where.userId && row.userId !== where.userId) return false;
  if (where.jobId && row.jobId !== where.jobId) return false;
  if (where.status) {
    if (typeof where.status === 'object' && where.status.in) {
      if (!where.status.in.includes(row.status)) return false;
    } else if (row.status !== where.status) return false;
  }
  if (where.payload?.path) {
    if (readPath(row.payload, where.payload.path) !== where.payload.equals)
      return false;
  }
  if (where.OR?.length) {
    if (!where.OR.some((clause) => matchesWhere(row, clause))) return false;
  }
  if (where.AND?.length) {
    if (!where.AND.every((clause) => matchesWhere(row, clause))) return false;
  }
  return true;
}

/**
 * In-memory JobEngine store that mimics the Prisma API surface used by YoutubeThumbnailService.
 * Swap for real PrismaService.jobEngine in production hosts.
 */
@Injectable()
export class PrismaService {
  private readonly jobs = new Map<string, JobEngineRecord>();

  readonly jobEngine = {
    create: async (args: {
      data: {
        userId: string;
        prompt: string;
        modelKey?: string;
        studioId?: string | null;
        aspectRatioId?: string | null;
        resolutionId?: string | null;
        imageOutputStyle?: string | null;
        outputCount?: number;
        status?: JobEngineStatus;
        jobId?: string | null;
        payload?: unknown;
        creditsUsed?: number;
        errorMessage?: unknown;
        rawResponse?: unknown;
        resultUrl?: string | null;
      };
    }) => {
      const id = randomUUID();
      const now = new Date();
      const record: JobEngineRecord = {
        id,
        userId: args.data.userId,
        prompt: args.data.prompt,
        modelKey: args.data.modelKey ?? 'youtube-thumbnail',
        studioId: args.data.studioId ?? 'portable-image-studio',
        aspectRatioId: args.data.aspectRatioId ?? null,
        resolutionId: args.data.resolutionId ?? null,
        imageOutputStyle: args.data.imageOutputStyle ?? null,
        outputCount: args.data.outputCount ?? 1,
        status: args.data.status ?? JobEngineStatus.Pending,
        jobId: args.data.jobId ?? null,
        payload: (args.data.payload as Prisma.JsonValue) ?? null,
        creditsUsed: Number(args.data.creditsUsed ?? 0),
        errorMessage: (args.data.errorMessage as Prisma.JsonValue) ?? null,
        rawResponse: (args.data.rawResponse as Prisma.JsonValue) ?? null,
        resultUrl: args.data.resultUrl ?? null,
        createdAt: now,
        updatedAt: now,
      };
      this.jobs.set(id, record);
      return { ...record };
    },

    findFirst: async (args: { where: WhereClause; orderBy?: unknown }) => {
      const rows = [...this.jobs.values()].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
      for (const row of rows) {
        if (matchesWhere(row, args.where)) return { ...row };
      }
      return null;
    },

    update: async (args: {
      where: { id: string };
      data: {
        modelKey?: string;
        studioId?: string | null;
        aspectRatioId?: string | null;
        resolutionId?: string | null;
        imageOutputStyle?: string | null;
        outputCount?: number;
        status?: JobEngineStatus;
        jobId?: string | null;
        payload?: unknown;
        creditsUsed?: number;
        errorMessage?: unknown;
        rawResponse?: unknown;
        resultUrl?: string | null;
      };
    }) => {
      const existing = this.jobs.get(args.where.id);
      if (!existing) throw new Error(`JobEngine ${args.where.id} not found`);
      const next: JobEngineRecord = {
        ...existing,
        ...(args.data.modelKey !== undefined
          ? { modelKey: args.data.modelKey }
          : {}),
        ...(args.data.studioId !== undefined
          ? { studioId: args.data.studioId }
          : {}),
        ...(args.data.aspectRatioId !== undefined
          ? { aspectRatioId: args.data.aspectRatioId }
          : {}),
        ...(args.data.resolutionId !== undefined
          ? { resolutionId: args.data.resolutionId }
          : {}),
        ...(args.data.imageOutputStyle !== undefined
          ? { imageOutputStyle: args.data.imageOutputStyle }
          : {}),
        ...(args.data.outputCount !== undefined
          ? { outputCount: args.data.outputCount }
          : {}),
        ...(args.data.status !== undefined ? { status: args.data.status } : {}),
        ...(args.data.jobId !== undefined ? { jobId: args.data.jobId } : {}),
        ...(args.data.creditsUsed !== undefined
          ? { creditsUsed: args.data.creditsUsed }
          : {}),
        ...(args.data.resultUrl !== undefined
          ? { resultUrl: args.data.resultUrl }
          : {}),
        payload:
          args.data.payload !== undefined
            ? (args.data.payload as Prisma.JsonValue)
            : existing.payload,
        errorMessage:
          args.data.errorMessage !== undefined
            ? (args.data.errorMessage as Prisma.JsonValue)
            : existing.errorMessage,
        rawResponse:
          args.data.rawResponse !== undefined
            ? (args.data.rawResponse as Prisma.JsonValue)
            : existing.rawResponse,
        updatedAt: new Date(),
      };
      this.jobs.set(args.where.id, next);
      return { ...next };
    },

    updateMany: async (args: {
      where: WhereClause;
      data: Partial<JobEngineRecord>;
    }) => {
      let count = 0;
      for (const [id, row] of this.jobs) {
        if (!matchesWhere(row, args.where)) continue;
        this.jobs.set(id, { ...row, ...args.data, updatedAt: new Date() });
        count += 1;
      }
      return { count };
    },
  };

  async $transaction<T>(fn: (tx: PrismaService) => Promise<T>): Promise<T> {
    return fn(this);
  }
}
