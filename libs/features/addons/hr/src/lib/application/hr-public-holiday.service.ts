import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CreateHrPublicHolidayInput,
  ListHrPublicHolidaysInput,
  UpdateHrPublicHolidayInput,
} from '@saas/validation';

@Injectable()
export class HrPublicHolidayService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: ListHrPublicHolidaysInput) {
    const where = {
      tenantId,
      ...(query.year
        ? {
            startDate: { lte: new Date(Date.UTC(query.year, 11, 31)) },
            endDate: { gte: new Date(Date.UTC(query.year, 0, 1)) },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrPublicHoliday.count({ where }),
      this.prisma.hrPublicHoliday.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ startDate: 'asc' }, { name: 'asc' }],
      }),
    ]);

    return {
      data: rows.map((row) => this.toDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async create(tenantId: string, input: CreateHrPublicHolidayInput) {
    const startDate = this.parseDate(input.startDate);
    const endDate = this.parseDate(input.endDate);
    this.assertValidRange(startDate, endDate);
    await this.assertUnique(tenantId, input.name.trim(), startDate, endDate);

    const created = await this.prisma.hrPublicHoliday.create({
      data: {
        tenantId,
        name: input.name.trim(),
        startDate,
        endDate,
      },
    });

    return this.toDto(created);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateHrPublicHolidayInput,
  ) {
    const existing = await this.requireHoliday(tenantId, id);
    const name = input.name?.trim() ?? existing.name;
    const startDate = input.startDate
      ? this.parseDate(input.startDate)
      : existing.startDate;
    const endDate = input.endDate
      ? this.parseDate(input.endDate)
      : existing.endDate;

    this.assertValidRange(startDate, endDate);

    if (
      name !== existing.name ||
      startDate.getTime() !== existing.startDate.getTime() ||
      endDate.getTime() !== existing.endDate.getTime()
    ) {
      await this.assertUnique(tenantId, name, startDate, endDate, id);
    }

    const updated = await this.prisma.hrPublicHoliday.update({
      where: { id },
      data: {
        name: input.name === undefined ? undefined : input.name.trim(),
        startDate: input.startDate === undefined ? undefined : startDate,
        endDate: input.endDate === undefined ? undefined : endDate,
      },
    });

    return this.toDto(updated);
  }

  async remove(tenantId: string, id: string) {
    await this.requireHoliday(tenantId, id);
    await this.prisma.hrPublicHoliday.delete({ where: { id } });
    return { message: 'Public holiday removed' };
  }

  private async requireHoliday(tenantId: string, id: string) {
    const row = await this.prisma.hrPublicHoliday.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Public holiday not found');
    }
    return row;
  }

  private assertValidRange(startDate: Date, endDate: Date) {
    if (endDate < startDate) {
      throw new BadRequestException('End date must be on or after start date');
    }
  }

  private async assertUnique(
    tenantId: string,
    name: string,
    startDate: Date,
    endDate: Date,
    excludeId?: string,
  ) {
    const duplicate = await this.prisma.hrPublicHoliday.findFirst({
      where: {
        tenantId,
        name,
        startDate,
        endDate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });

    if (duplicate) {
      throw new ConflictException(
        'A public holiday with this name and date range already exists',
      );
    }
  }

  private parseDate(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  private toDto(row: {
    id: string;
    name: string;
    startDate: Date;
    endDate: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      startDate: this.formatDateOnly(row.startDate),
      endDate: this.formatDateOnly(row.endDate),
    };
  }

  private formatDateOnly(date: Date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
