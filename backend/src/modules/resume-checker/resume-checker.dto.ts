import { IsString, IsOptional, IsArray, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AnalyzeResumeDto {
  @ApiProperty() @IsString() resumeText: string;
  @ApiPropertyOptional() @IsOptional() @IsString() jobJd?: string;
}

export class ResumeMatchDto {
  @ApiProperty() @IsString() resumeId: string;
  @ApiProperty() @IsString() jobId: string;
}

export interface SkillMatch {
  skill: string;
  found: boolean;
  proficiency?: string;
}

export interface ResumeAnalysis {
  id: string;
  candidateName: string;
  email: string;
  phone: string;
  location: string;
  experience: string;
  skills: string[];
  education: string;
  certifications: string[];
  keywords: string[];
  score: number;
  strengths: string[];
  improvements: string[];
  language: string;
  format: string;
  readability: number;
  createdAt: Date;
}

export interface JobMatchResult {
  overallMatch: number;
  skillsMatch: SkillMatch[];
  experienceMatch: boolean;
  educationMatch: boolean;
  keywordsMatch: string[];
  recommendations: string[];
}