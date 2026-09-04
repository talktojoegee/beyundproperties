import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  CreateCalendarEntryInput,
  ListCalendarPublicHolidaysInput,
  UpdateCalendarEntryInput,
} from '@saas/validation';

function toDto(entry: {
  id: string;
  title: string;
  description: string | null;
  type: string;
  category: string;
  startAt: Date;
  endAt: Date;
  allDay: boolean;
  location: string | null;
  reminderMinutesBefore: number | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: entry.id,
    title: entry.title,
    description: entry.description,
    type: entry.type,
    category: entry.category,
    startAt: entry.startAt.toISOString(),
    endAt: entry.endAt.toISOString(),
    allDay: entry.allDay,
    location: entry.location,
    reminderMinutesBefore: entry.reminderMinutesBefore,
    color: entry.color,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  };
}

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async listEntries(tenantId: string, from: string, to: string) {
    const rangeStart = new Date(from);
    const rangeEnd = new Date(to);

    const entries = await this.prisma.calendarEntry.findMany({
      where: {
        tenantId,
        startAt: { lte: rangeEnd },
        endAt: { gte: rangeStart },
      },
      orderBy: [{ startAt: 'asc' }, { title: 'asc' }],
    });

    return entries.map(toDto);
  }

  async listPublicHolidays(
    tenantId: string,
    query: ListCalendarPublicHolidaysInput,
  ) {
    const rows = await this.prisma.hrPublicHoliday.findMany({
      where: {
        tenantId,
        startDate: { lte: new Date(Date.UTC(query.year, 11, 31)) },
        endDate: { gte: new Date(Date.UTC(query.year, 0, 1)) },
      },
      orderBy: [{ startDate: 'asc' }, { name: 'asc' }],
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      startDate: row.startDate.toISOString().slice(0, 10),
      endDate: row.endDate.toISOString().slice(0, 10),
    }));
  }

  async getEntry(tenantId: string, id: string) {
    const entry = await this.prisma.calendarEntry.findFirst({
      where: { id, tenantId },
    });

    if (!entry) {
      throw new NotFoundException('Calendar entry not found');
    }

    return toDto(entry);
  }

  async createEntry(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateCalendarEntryInput,
  ) {
    const entry = await this.prisma.calendarEntry.create({
      data: {
        tenantId,
        title: input.title,
        description: input.description ?? null,
        type: input.type,
        category: input.category,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
        allDay: input.allDay ?? false,
        location: input.location ?? null,
        reminderMinutesBefore: input.reminderMinutesBefore ?? null,
        color: input.color ?? null,
        createdByMembershipId: membershipId ?? null,
      },
    });

    return toDto(entry);
  }

  async updateEntry(
    tenantId: string,
    id: string,
    input: UpdateCalendarEntryInput,
  ) {
    await this.getEntry(tenantId, id);

    const data: Prisma.CalendarEntryUpdateInput = {};

    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) {
      data.description = input.description ?? null;
    }
    if (input.type !== undefined) data.type = input.type;
    if (input.category !== undefined) data.category = input.category;
    if (input.startAt !== undefined) data.startAt = new Date(input.startAt);
    if (input.endAt !== undefined) data.endAt = new Date(input.endAt);
    if (input.allDay !== undefined) data.allDay = input.allDay;
    if (input.location !== undefined) data.location = input.location ?? null;
    if (input.reminderMinutesBefore !== undefined) {
      data.reminderMinutesBefore = input.reminderMinutesBefore;
    }
    if (
      input.startAt !== undefined ||
      input.endAt !== undefined ||
      input.reminderMinutesBefore !== undefined
    ) {
      data.reminderEmailSentAt = null;
    }
    if (input.color !== undefined) data.color = input.color ?? null;

    const entry = await this.prisma.calendarEntry.update({
      where: { id },
      data,
    });

    return toDto(entry);
  }

  async deleteEntry(tenantId: string, id: string) {
    await this.getEntry(tenantId, id);
    await this.prisma.calendarEntry.delete({ where: { id } });
    return { message: 'Calendar entry deleted' };
  }
}
