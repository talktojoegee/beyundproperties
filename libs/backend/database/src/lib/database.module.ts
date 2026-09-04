import { Global, Module } from '@nestjs/common';
import { ObjectStorageService } from './object-storage.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, ObjectStorageService],
  exports: [PrismaService, ObjectStorageService],
})
export class DatabaseModule {}
