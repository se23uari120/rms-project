import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { SocialIntegrationsService } from './social-integrations.service';
import {
  CreateCandidateProfileDto,
  SendOutreachDto,
  FetchGitHubStatsDto,
  FetchLeetCodeStatsDto,
  SendWhatsAppMessageDto,
  LinkedInConnectionDto,
  SocialPlatformEnum,
} from './social-integrations.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('social-integrations')
@UseGuards(JwtAuthGuard)
export class SocialIntegrationsController {
  constructor(private readonly socialService: SocialIntegrationsService) {}

  @Post('profile')
  async createProfile(@Body() dto: CreateCandidateProfileDto) {
    return this.socialService.createOrUpdateProfile(dto);
  }

  @Get('profile/:candidateId')
  async getProfile(@Param('candidateId') candidateId: string) {
    return this.socialService.getCandidateProfiles(candidateId);
  }

  @Post('outreach')
  async sendOutreach(@Body() dto: SendOutreachDto) {
    return this.socialService.sendOutreach(dto);
  }

  @Post('github/fetch')
  async fetchGitHub(@Body() dto: FetchGitHubStatsDto) {
    return this.socialService.fetchGitHubStats(dto);
  }

  @Post('leetcode/fetch')
  async fetchLeetCode(@Body() dto: FetchLeetCodeStatsDto) {
    return this.socialService.fetchLeetCodeStats(dto);
  }

  @Post('whatsapp/send')
  async sendWhatsApp(@Body() dto: SendWhatsAppMessageDto) {
    return this.socialService.sendWhatsAppMessage(dto);
  }

  @Post('linkedin/invite')
  async sendLinkedInInvite(@Body() dto: LinkedInConnectionDto) {
    return this.socialService.sendLinkedInInvitation(dto);
  }

  @Get('outreach/:candidateId')
  async getOutreachHistory(
    @Param('candidateId') candidateId: string,
    @Query('platform') platform?: SocialPlatformEnum,
  ) {
    return this.socialService.getOutreachHistory(candidateId, platform);
  }
}
