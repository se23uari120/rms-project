import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAIScoreDto, FilterCandidatesDto } from './ai-candidates.dto';
import { OpenAIService } from '../integrations/openai.service';

@Injectable()
export class AICandidatesService {
  constructor(
    private prisma: PrismaService,
    private openaiService: OpenAIService,
  ) {}

  async generateAIScore(dto: CreateAIScoreDto) {
    return this.prisma.aIScore.upsert({
      where: { candidateId_jobId: { candidateId: dto.candidateId, jobId: dto.jobId } },
      update: {
        overallScore: dto.overallScore,
        technicalScore: dto.technicalScore,
        experienceScore: dto.experienceScore,
        skillsMatch: dto.skillsMatch,
        cultureFit: dto.cultureFit,
        matchDetails: dto.matchDetails,
        analysis: dto.analysis,
      },
      create: {
        candidateId: dto.candidateId,
        jobId: dto.jobId,
        overallScore: dto.overallScore,
        technicalScore: dto.technicalScore,
        experienceScore: dto.experienceScore,
        skillsMatch: dto.skillsMatch,
        cultureFit: dto.cultureFit,
        matchDetails: dto.matchDetails,
        analysis: dto.analysis,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  async filterCandidates(dto: FilterCandidatesDto) {
    const limit = dto.limit || 20;
    const offset = dto.offset || 0;
    const where: any = {};

    if (dto.jobId) where.jobId = dto.jobId;
    if (dto.minScore) where.overallScore = { gte: dto.minScore };
    if (dto.skills && dto.skills.length > 0) {
      where.candidate = {
        skills: {
          hasSome: dto.skills,
        },
      };
    }

    const [scores, total] = await Promise.all([
      this.prisma.aIScore.findMany({
        where,
        include: {
          candidate: true,
          job: { select: { id: true, title: true, code: true } },
        },
        orderBy: { overallScore: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.aIScore.count({ where }),
    ]);

    return {
      data: scores,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    };
  }

  async analyzeCandidate(candidateId: string, jobId?: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id: candidateId },
      include: { profile: true },
    });

    if (!candidate) throw new Error('Candidate not found');

    const job = jobId
      ? await this.prisma.job.findUnique({ where: { id: jobId } })
      : null;

    // Use OpenAI to analyze candidate
    const analysis = await this.openaiService.analyzeCandidate({
      candidate,
      job,
    });

    return this.generateAIScore({
      candidateId,
      jobId,
      overallScore: analysis.overallScore,
      technicalScore: analysis.technicalScore,
      experienceScore: analysis.experienceScore,
      skillsMatch: analysis.skillsMatch,
      cultureFit: analysis.cultureFit,
      matchDetails: analysis.details,
      analysis: analysis.reasoning,
    });
  }

  async getTopCandidates(jobId: string, limit: number = 10) {
    return this.filterCandidates({
      jobId,
      limit,
    });
  }

  async getScoreHistory(candidateId: string) {
    return this.prisma.aIScore.findMany({
      where: { candidateId },
      include: { job: { select: { id: true, title: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
