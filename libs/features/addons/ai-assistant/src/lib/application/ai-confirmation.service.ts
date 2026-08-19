import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';

@Injectable()
export class AiConfirmationService {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(input: {
    tenantId: string;
    membershipId: string;
    toolCallId: string;
    summary: string;
  }) {
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    return this.prisma.aiActionConfirmation.create({
      data: {
        tenantId: input.tenantId,
        membershipId: input.membershipId,
        toolCallId: input.toolCallId,
        summary: input.summary,
        expiresAt,
      },
    });
  }

  async resolve(
    tenantId: string,
    membershipId: string,
    confirmationId: string,
    confirmed: boolean,
  ) {
    const row = await this.prisma.aiActionConfirmation.findFirst({
      where: { id: confirmationId, tenantId, membershipId },
    });

    if (!row) {
      throw new NotFoundException('Confirmation not found');
    }

    if (row.status !== 'pending') {
      throw new BadRequestException('Confirmation already resolved');
    }

    if (row.expiresAt.getTime() < Date.now()) {
      await this.prisma.aiActionConfirmation.update({
        where: { id: row.id },
        data: { status: 'expired' },
      });
      throw new BadRequestException('Confirmation expired');
    }

    if (!confirmed) {
      return this.prisma.aiActionConfirmation.update({
        where: { id: row.id },
        data: { status: 'rejected', rejectedAt: new Date() },
      });
    }

    return this.prisma.aiActionConfirmation.update({
      where: { id: row.id },
      data: { status: 'confirmed', confirmedAt: new Date() },
    });
  }

  async assertCanConfirm(
    tenantId: string,
    membershipId: string,
    confirmationId: string,
  ) {
    const row = await this.prisma.aiActionConfirmation.findFirst({
      where: { id: confirmationId, tenantId, membershipId, status: 'pending' },
    });
    if (!row) {
      throw new ForbiddenException('Confirmation not available');
    }
    return row;
  }
}
