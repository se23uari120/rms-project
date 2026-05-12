import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCandidateProfileDto,
  SendOutreachDto,
  FetchGitHubStatsDto,
  FetchLeetCodeStatsDto,
  SendWhatsAppMessageDto,
  LinkedInConnectionDto,
  SocialPlatformEnum,
} from './social-integrations.dto';
import { GitHubService } from '../integrations/github.service';
import { LeetCodeService } from '../integrations/leetcode.service';
import { WhatsAppService } from '../integrations/whatsapp.service';
import { LinkedInService } from '../integrations/linkedin.service';

@Injectable()
export class SocialIntegrationsService {
  constructor(
    private prisma: PrismaService,
    private githubService: GitHubService,
    private leetcodeService: LeetCodeService,
    private whatsappService: WhatsAppService,
    private linkedinService: LinkedInService,
  ) {}

  async createOrUpdateProfile(dto: CreateCandidateProfileDto) {
    return this.prisma.candidateProfile.upsert({
      where: { candidateId: dto.candidateId },
      update: {
        githubUrl: dto.githubUrl,
        githubUsername: dto.githubUsername,
        leetcodeUrl: dto.leetcodeUrl,
        leetcodeUsername: dto.leetcodeUsername,
        linkedinUrl: dto.linkedinUrl,
        whatsappNumber: dto.whatsappNumber,
      },
      create: {
        candidateId: dto.candidateId,
        githubUrl: dto.githubUrl,
        githubUsername: dto.githubUsername,
        leetcodeUrl: dto.leetcodeUrl,
        leetcodeUsername: dto.leetcodeUsername,
        linkedinUrl: dto.linkedinUrl,
        whatsappNumber: dto.whatsappNumber,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  async sendOutreach(dto: SendOutreachDto) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id: dto.candidateId },
      include: { profile: true },
    });

    if (!candidate) throw new Error('Candidate not found');

    let result;
    switch (dto.platform) {
      case SocialPlatformEnum.WHATSAPP:
        result = await this.whatsappService.sendCandidateMessage(
          dto.candidateId,
          candidate.profile?.whatsappNumber,
          dto.messageType,
          dto.metadata,
        );
        break;
      case SocialPlatformEnum.LINKEDIN:
        result = await this.linkedinService.sendInvitation(
          dto.candidateId,
          candidate.profile?.linkedinUrl,
          dto.messageContent,
        );
        break;
      case SocialPlatformEnum.GITHUB:
      case SocialPlatformEnum.LEETCODE:
        result = { platform: dto.platform, messageType: dto.messageType, status: 'PROFILE_VIEW' };
        break;
      default:
        throw new Error('Unsupported platform');
    }

    // Track outreach
    const outreach = await this.prisma.socialOutreach.create({
      data: {
        candidateId: dto.candidateId,
        jobId: dto.jobId,
        platform: dto.platform,
        messageType: dto.messageType,
        messageContent: dto.messageContent,
        status: result.status || 'SENT',
        metadata: result,
      },
    });

    return outreach;
  }

  async fetchGitHubStats(dto: FetchGitHubStatsDto) {
    const stats = await this.githubService.fetchUserStats(dto.username);
    const synced = await this.githubService.syncCandidateProfile(dto.candidateId, dto.username);

    return {
      synced,
      stats,
    };
  }

  async fetchLeetCodeStats(dto: FetchLeetCodeStatsDto) {
    const stats = await this.leetcodeService.fetchUserStats(dto.username);
    const synced = await this.leetcodeService.syncCandidateProfile(dto.candidateId, dto.username);

    return {
      synced,
      stats,
    };
  }

  async sendWhatsAppMessage(dto: SendWhatsAppMessageDto) {
    return this.whatsappService.sendMessage(dto.phoneNumber, dto.message);
  }

  async sendLinkedInInvitation(dto: LinkedInConnectionDto) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id: dto.candidateId },
      include: { profile: true },
    });

    if (!candidate) throw new Error('Candidate not found');

    return this.linkedinService.sendInvitation(
      dto.candidateId,
      dto.linkedinUrl || candidate.profile?.linkedinUrl,
      `Hi! I'm reaching out because ${dto.messageType}. Let's connect!`,
    );
  }

  async getCandidateProfiles(candidateId: string) {
    return this.prisma.candidateProfile.findUnique({
      where: { candidateId },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  async getOutreachHistory(candidateId: string, platform?: SocialPlatformEnum) {
    const where: any = { candidateId };
    if (platform) where.platform = platform;

    return this.prisma.socialOutreach.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        job: { select: { id: true, title: true } },
      },
    });
  }
}
