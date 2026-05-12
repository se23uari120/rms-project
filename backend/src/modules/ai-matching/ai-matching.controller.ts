import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AIMatchingService } from './ai-matching.service';
import { CreateAIMatchingDto, FindMatchesDto, BulkMatchDto } from './ai-matching.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('ai-matching')
@UseGuards(JwtAuthGuard)
export class AIMatchingController {
  constructor(private readonly aiMatchingService: AIMatchingService) {}

  @Post()
  async createMatching(@Body() dto: CreateAIMatchingDto) {
    return this.aiMatchingService.createMatching(dto);
  }

  @Post('match/:candidateId/:jobId')
  async matchCandidateToJob(
    @Param('candidateId') candidateId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.aiMatchingService.matchCandidateToJob(candidateId, jobId);
  }

  @Post('bulk')
  async bulkMatch(@Body() dto: BulkMatchDto) {
    return this.aiMatchingService.bulkMatch(dto);
  }

  @Get('find')
  async findMatches(@Query() query: FindMatchesDto) {
    return this.aiMatchingService.findMatches({
      candidateId: query.candidateId,
      jobId: query.jobId,
      minScore: query.minScore,
      page: query.page || 1,
      limit: query.limit || 20,
    });
  }

  @Get('job/:jobId')
  async getJobMatches(
    @Param('jobId') jobId: string,
    @Query('limit') limit?: number,
  ) {
    return this.aiMatchingService.getJobMatches(jobId, limit || 20);
  }

  @Get('candidate/:candidateId')
  async getCandidateMatches(
    @Param('candidateId') candidateId: string,
    @Query('limit') limit?: number,
  ) {
    return this.aiMatchingService.getCandidateMatches(candidateId, limit || 20);
  }
}
