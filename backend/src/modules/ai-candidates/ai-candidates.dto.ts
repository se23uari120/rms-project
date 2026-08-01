import { IsString, IsNumber, IsOptional, IsObject, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAIScoreDto {
  @IsString()
  candidateId: string;

  @IsOptional()
  @IsString()
  jobId?: string;

  @IsNumber()
  overallScore: number;

  @IsNumber()
  technicalScore: number;

  @IsNumber()
  experienceScore: number;

  @IsNumber()
  skillsMatch: number;

  @IsNumber()
  cultureFit: number;

  @IsOptional()
  @IsObject()
  matchDetails?: any;

  @IsOptional()
  @IsString()
  analysis?: string;
}

export class FilterCandidatesDto {
  @IsOptional()
  @IsString()
  jobId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  offset?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];
}

export class AIFilterQueryDto {
  @IsOptional()
  @IsString()
  jobId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
