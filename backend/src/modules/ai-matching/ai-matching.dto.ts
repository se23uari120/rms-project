import { IsString, IsNumber, IsOptional, IsObject } from 'class-validator';

export class CreateAIMatchingDto {
  @IsString()
  candidateId: string;

  @IsString()
  jobId: string;

  @IsNumber()
  matchScore: number;

  @IsOptional()
  @IsNumber()
  matchProbability?: number;

  @IsOptional()
  @IsString()
  reasoning?: string;

  @IsOptional()
  @IsObject()
  recommendations?: any;
}

export class FindMatchesDto {
  @IsOptional()
  @IsString()
  candidateId?: string;

  @IsOptional()
  @IsString()
  jobId?: string;

  @IsOptional()
  @IsNumber()
  minScore?: number;

  @IsOptional()
  @IsNumber()
  page?: number;

  @IsOptional()
  @IsNumber()
  limit?: number;
}

export class BulkMatchDto {
  @IsString()
  jobId: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}
