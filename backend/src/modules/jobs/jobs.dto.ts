import { IsString, IsOptional, IsEnum, IsNumber, IsBoolean, IsArray, IsDateString, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { JobStatus, JobType, ExperienceLevel } from "@prisma/client";

export class CreateJobDto {
  @ApiProperty({ example: "Senior React Developer" })
  @IsString() title: string;

  @ApiPropertyOptional({ example: "JOB-001" })
  @IsOptional() @IsString() code?: string;

  @ApiProperty({ example: "Engineering" })
  @IsString() department: string;

  @ApiProperty({ example: "Hyderabad" })
  @IsString() location: string;

  @ApiPropertyOptional({ enum: JobType })
  @IsOptional() @IsEnum(JobType) jobType?: JobType;

  @ApiPropertyOptional({ enum: ExperienceLevel })
  @IsOptional() @IsEnum(ExperienceLevel) experienceLevel?: ExperienceLevel;

  @ApiPropertyOptional()
  @IsOptional() @IsString() description?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() requirements?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() responsibilities?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() benefits?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber() @Min(0) minSalary?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber() @Min(0) maxSalary?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() currency?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean() salaryVisible?: boolean;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber() @Min(1) headcount?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsDateString() targetDate?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() assignedToId?: string;
}

export class UpdateJobDto extends PartialType(CreateJobDto) {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional() @IsEnum(JobStatus) status?: JobStatus;
}

export class PublishJobDto {
  @ApiProperty({ example: ["LinkedIn", "Naukri", "Indeed"] })
  @IsArray() @IsString({ each: true }) platforms: string[];
}

export class JobQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(JobStatus) status?: JobStatus;
  @IsOptional() @IsEnum(JobType) jobType?: JobType;
  @IsOptional() @IsString() department?: string;
  @IsOptional() @IsString() location?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}
