import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AICandidatesService } from './ai-candidates.service';
import { CreateAIScoreDto, AIFilterQueryDto } from './ai-candidates.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('ai-candidates')
@UseGuards(JwtAuthGuard)
export class AICandidatesController {
  constructor(private readonly aiCandidatesService: AICandidatesService) {}

  @Post('score')
  async createScore(@Body() dto: CreateAIScoreDto) {
    return this.aiCandidatesService.generateAIScore(dto);
  }

  @Post('analyze/:candidateId')
  async analyzeCandidate(
    @Param('candidateId') candidateId: string,
    @Query('jobId') jobId?: string,
  ) {
    return this.aiCandidatesService.analyzeCandidate(candidateId, jobId);
  }

  @Get('filter')
  async filterCandidates(@Query() query: AIFilterQueryDto) {
    return this.aiCandidatesService.filterCandidates({
      jobId: query.jobId,
      minScore: query.minScore,
      limit: query.limit || 20,
      offset: ((query.page || 1) - 1) * (query.limit || 20),
    });
  }

  @Get('top/:jobId')
  async getTopCandidates(
    @Param('jobId') jobId: string,
    @Query('limit') limit?: number,
  ) {
    return this.aiCandidatesService.getTopCandidates(jobId, limit || 10);
  }

  @Get('history/:candidateId')
  async getScoreHistory(@Param('candidateId') candidateId: string) {
    return this.aiCandidatesService.getScoreHistory(candidateId);
  }
}
