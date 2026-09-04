import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';

@Injectable()
export class GeoService {
  constructor(private readonly prisma: PrismaService) {}

  listStates() {
    return this.prisma.geoState.findMany({
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true },
    });
  }

  listLgas(stateId: string) {
    const trimmed = stateId.trim();
    if (!trimmed) {
      throw new BadRequestException('stateId is required');
    }

    return this.prisma.geoLga.findMany({
      where: { stateId: trimmed },
      orderBy: { name: 'asc' },
      select: { id: true, stateId: true, name: true },
    });
  }
}
