import { Module } from '@nestjs/common';
import { AICandidatesService } from './ai-candidates.service';
import { AICandidatesController } from './ai-candidates.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [PrismaModule, IntegrationsModule],
  controllers: [AICandidatesController],
  providers: [AICandidatesService],
  exports: [AICandidatesService],
})
export class AICandidatesModule {}
