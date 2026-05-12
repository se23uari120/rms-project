import { Module } from '@nestjs/common';
import { AIMatchingService } from './ai-matching.service';
import { AIMatchingController } from './ai-matching.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [PrismaModule, IntegrationsModule],
  controllers: [AIMatchingController],
  providers: [AIMatchingService],
  exports: [AIMatchingService],
})
export class AIMatchingModule {}
