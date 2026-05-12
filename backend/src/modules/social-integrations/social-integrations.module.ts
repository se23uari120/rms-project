import { Module } from '@nestjs/common';
import { SocialIntegrationsService } from './social-integrations.service';
import { SocialIntegrationsController } from './social-integrations.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [PrismaModule, IntegrationsModule],
  controllers: [SocialIntegrationsController],
  providers: [SocialIntegrationsService],
  exports: [SocialIntegrationsService],
})
export class SocialIntegrationsModule {}
