import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAIMatchingDto, FindMatchesDto, BulkMatchDto } from './ai-matching.dto';
import { OpenAIService } from '../integrations/openai.service';

@Injectable()
export class AIMatchingService {
  constructor(
    private prisma: PrismaService,
    private openaiService: OpenAIService,
  ) {}

  async createMatching(dto: CreateAIMatchingDto) {
    return this.prisma.aIMatching.upsert({
      where: { candidateId_jobId: { candidateId: dto.candidateId, jobId: dto.jobId } },
      update: {
        matchScore: dto.matchScore,
        matchProbability: dto.matchProbability,
        reasoning: dto.reasoning,
        recommendations: dto.recommendations,
      },
      create: {
        candidateId: dto.candidateId,
        jobId: dto.jobId,
        matchScore: dto.matchScore,
        matchProbability: dto.matchProbability,
        reasoning: dto.reasoning,
        recommendations: dto.recommendations,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, email: true } },
        job: { select: { id: true, title: true, code: true } },
      },
    });
  }

  async findMatches(dto: FindMatchesDto) {
    const limit = dto.limit || 20;
    const page = dto.page || 1;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (dto.candidateId) where.candidateId = dto.candidateId;
    if (dto.jobId) where.jobId = dto.jobId;
    if (dto.minScore) where.matchScore = { gte: dto.minScore };

    const [matches, total] = await Promise.all([
      this.prisma.aIMatching.findMany({
        where,
        include: {
          candidate: { select: { id: true, firstName: true, lastName: true, email: true, skills: true } },
          job: { select: { id: true, title: true, code: true, department: true } },
        },
        orderBy: { matchScore: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.aIMatching.count({ where }),
    ]);

    return {
      data: matches,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async matchCandidateToJob(candidateId: string, jobId: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id: candidateId },
      include: { profile: true },
    });

    const job = await this.prisma.job.findUnique({ where: { id: jobId } });

    if (!candidate || !job) throw new Error('Candidate or Job not found');

    // Use OpenAI to match candidate to job
    const matching = await this.openaiService.matchCandidateToJob({
      candidate,
      job,
    });

    return this.createMatching({
      candidateId,
      jobId,
      matchScore: matching.score,
      matchProbability: matching.probability,
      reasoning: matching.reasoning,
      recommendations: matching.recommendations,
    });
  }

  async bulkMatch(dto: BulkMatchDto) {
    const jobId = dto.jobId;
    const limit = dto.limit || 50;

    // Get all candidates with their AI scores
    const candidates = await this.prisma.candidate.findMany({
      include: { profile: true, aiScores: { where: { jobId } } },
      take: limit,
    });

    const matchResults = await Promise.all(
      candidates.map(candidate => this.matchCandidateToJob(candidate.id, jobId)),
    );

    return {
      jobId,
      totalMatched: matchResults.length,
      matches: matchResults,
    };
  }

  async getJobMatches(jobId: string, limit: number = 20) {
    return this.findMatches({
      jobId,
      limit,
    });
  }

  async getCandidateMatches(candidateId: string, limit: number = 20) {
    return this.findMatches({
      candidateId,
      limit,
    });
  }
}
