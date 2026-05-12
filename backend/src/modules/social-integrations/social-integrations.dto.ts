import { IsString, IsOptional, IsObject, IsEnum, IsNumber } from 'class-validator';

export enum SocialPlatformEnum {
  GITHUB = 'GITHUB',
  LEETCODE = 'LEETCODE',
  LINKEDIN = 'LINKEDIN',
  WHATSAPP = 'WHATSAPP',
}

export class CreateCandidateProfileDto {
  @IsString()
  candidateId: string;

  @IsOptional()
  @IsString()
  githubUrl?: string;

  @IsOptional()
  @IsString()
  githubUsername?: string;

  @IsOptional()
  @IsString()
  leetcodeUrl?: string;

  @IsOptional()
  @IsString()
  leetcodeUsername?: string;

  @IsOptional()
  @IsString()
  linkedinUrl?: string;

  @IsOptional()
  @IsString()
  whatsappNumber?: string;
}

export class SendOutreachDto {
  @IsString()
  candidateId: string;

  @IsOptional()
  @IsString()
  jobId?: string;

  @IsEnum(SocialPlatformEnum)
  platform: SocialPlatformEnum;

  @IsString()
  messageType: string;

  @IsOptional()
  @IsString()
  messageContent?: string;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

export class FetchGitHubStatsDto {
  @IsString()
  username: string;

  @IsString()
  candidateId: string;
}

export class FetchLeetCodeStatsDto {
  @IsString()
  username: string;

  @IsString()
  candidateId: string;
}

export class SendWhatsAppMessageDto {
  @IsString()
  phoneNumber: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsObject()
  variables?: any;
}

export class LinkedInConnectionDto {
  @IsString()
  candidateId: string;

  @IsOptional()
  @IsString()
  linkedinUrl?: string;

  @IsString()
  messageType: string;
}
