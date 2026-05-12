import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { OpenAIService } from './openai.service';
import { GitHubService } from './github.service';
import { LeetCodeService } from './leetcode.service';
import { WhatsAppService } from './whatsapp.service';
import { LinkedInService } from './linkedin.service';

@Module({
  imports: [ConfigModule, PrismaModule],
  providers: [OpenAIService, GitHubService, LeetCodeService, WhatsAppService, LinkedInService],
  exports: [OpenAIService, GitHubService, LeetCodeService, WhatsAppService, LinkedInService],
})
export class IntegrationsModule {}
