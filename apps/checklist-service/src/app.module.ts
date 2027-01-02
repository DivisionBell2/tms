import { Module } from '@nestjs/common';
import { createPrismaModule } from '@tms/nest-common';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [createPrismaModule(PrismaService)],
})
export class AppModule {}
