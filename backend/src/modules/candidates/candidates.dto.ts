import { IsString, IsOptional, IsEnum, IsNumber, IsArray, IsEmail, Min, Max } from "class-validator";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { CandidateSource, CandidateStage } from "@prisma/client";

export class CreateCandidateDto {
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentCompany?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() totalExperience?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() noticePeriod?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() expectedSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() currentSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() linkedinUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() portfolioUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() resumeUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @ApiPropertyOptional({ enum: CandidateSource }) @IsOptional() @IsEnum(CandidateSource) source?: CandidateSource;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) @Max(5) rating?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() summary?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() resumeText?: string;
}

export class UpdateCandidateDto extends PartialType(CreateCandidateDto) {}

export class AddNoteDto {
  @ApiProperty() @IsString() content: string;
}

export class ApplyToJobDto {
  @ApiProperty() @IsString() jobId: string;
}

export class UpdateStageDto {
  @ApiProperty({ enum: CandidateStage }) @IsEnum(CandidateStage) stage: CandidateStage;
}

export class CandidateQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(CandidateSource) source?: CandidateSource;
  @IsOptional() @IsString() skills?: string;
  @IsOptional() @IsString() location?: string;
  @IsOptional() @IsString() stage?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}
