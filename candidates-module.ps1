# RMS — Candidates Module Setup Script
# Run from C:\Users\srinivasan\rms-project
# Command: powershell -ExecutionPolicy Bypass -File candidates-module.ps1

Write-Host "Building Candidates Module..." -ForegroundColor Cyan

# ── Create directories ────────────────────────────────────────────────────────
$dirs = @(
    "backend\src\modules\candidates",
    "frontend\src\pages\candidates",
    "frontend\src\components\candidates"
)
foreach ($d in $dirs) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

# ══════════════════════════════════════════════════════════════════════════════
# 1. UPDATE PRISMA SCHEMA — add Candidate model
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\prisma\schema.prisma" @'
generator client {
  provider = "prisma-client-js"
}
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  SUPER_ADMIN
  HR_ADMIN
  RECRUITER
  HIRING_MANAGER
  INTERVIEWER
  VENDOR
  READ_ONLY
}
enum UserStatus {
  ACTIVE
  INACTIVE
  INVITED
  SUSPENDED
}
enum JobStatus {
  DRAFT
  OPEN
  ON_HOLD
  CLOSED
  CANCELLED
}
enum JobType {
  FULL_TIME
  PART_TIME
  CONTRACT
  INTERNSHIP
  FREELANCE
}
enum ExperienceLevel {
  ENTRY
  MID
  SENIOR
  LEAD
  MANAGER
  DIRECTOR
}
enum ApprovalStatus {
  PENDING
  APPROVED
  REJECTED
}
enum CandidateStage {
  PROFILE_SCREENING
  SHORTLISTED
  PHONE_SCREEN
  TECHNICAL_ROUND
  HR_ROUND
  FINAL_ROUND
  OFFER_SENT
  OFFER_ACCEPTED
  JOINED
  REJECTED
  WITHDRAWN
}
enum CandidateSource {
  LINKEDIN
  NAUKRI
  INDEED
  REFERRAL
  VENDOR
  DIRECT
  CAMPUS
  OTHER
}

model User {
  id                  String       @id @default(cuid())
  email               String       @unique
  passwordHash        String?
  firstName           String
  lastName            String
  role                Role         @default(RECRUITER)
  status              UserStatus   @default(INVITED)
  department          String?
  avatarUrl           String?
  mfaEnabled          Boolean      @default(false)
  mfaSecret           String?
  refreshToken        String?
  passwordResetToken  String?
  passwordResetExpiry DateTime?
  inviteToken         String?
  inviteExpiry        DateTime?
  ssoProvider         String?
  ssoId               String?
  lastLoginAt         DateTime?
  lastLoginIp         String?
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt
  createdById         String?
  createdBy           User?        @relation("CreatedByUser", fields: [createdById], references: [id])
  createdUsers        User[]       @relation("CreatedByUser")
  activityLogs        ActivityLog[]
  jobsCreated         Job[]        @relation("JobCreatedBy")
  jobsAssigned        Job[]        @relation("JobAssignedTo")
  candidatesCreated   Candidate[]  @relation("CandidateCreatedBy")
  candidateNotes      CandidateNote[]
  @@map("users")
}

model ActivityLog {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  action    String
  entity    String?
  entityId  String?
  ipAddress String?
  userAgent String?
  meta      Json?
  createdAt DateTime @default(now())
  @@map("activity_logs")
}

model Job {
  id               String          @id @default(cuid())
  title            String
  code             String?         @unique
  department       String
  location         String
  jobType          JobType         @default(FULL_TIME)
  experienceLevel  ExperienceLevel @default(MID)
  status           JobStatus       @default(DRAFT)
  approvalStatus   ApprovalStatus  @default(PENDING)
  description      String?
  requirements     String?
  responsibilities String?
  benefits         String?
  minSalary        Float?
  maxSalary        Float?
  currency         String?         @default("INR")
  salaryVisible    Boolean         @default(false)
  headcount        Int             @default(1)
  filledCount      Int             @default(0)
  publishedOn      String[]        @default([])
  publishedAt      DateTime?
  closedAt         DateTime?
  targetDate       DateTime?
  createdById      String
  createdBy        User            @relation("JobCreatedBy", fields: [createdById], references: [id])
  assignedToId     String?
  assignedTo       User?           @relation("JobAssignedTo", fields: [assignedToId], references: [id])
  createdAt        DateTime        @default(now())
  updatedAt        DateTime        @updatedAt
  applications     CandidateJob[]
  @@map("jobs")
}

model Candidate {
  id              String          @id @default(cuid())
  firstName       String
  lastName        String
  email           String          @unique
  phone           String?
  location        String?
  currentTitle    String?
  currentCompany  String?
  totalExperience Float?
  noticePeriod    Int?
  expectedSalary  Float?
  currentSalary   Float?
  currency        String?         @default("INR")
  linkedinUrl     String?
  portfolioUrl    String?
  resumeUrl       String?
  resumeText      String?
  skills          String[]        @default([])
  source          CandidateSource @default(DIRECT)
  rating          Int?
  tags            String[]        @default([])
  summary         String?
  createdById     String
  createdBy       User            @relation("CandidateCreatedBy", fields: [createdById], references: [id])
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  applications    CandidateJob[]
  notes           CandidateNote[]
  @@map("candidates")
}

model CandidateJob {
  id          String         @id @default(cuid())
  candidateId String
  candidate   Candidate      @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  jobId       String
  job         Job            @relation(fields: [jobId], references: [id], onDelete: Cascade)
  stage       CandidateStage @default(PROFILE_SCREENING)
  rejectedAt  DateTime?
  offeredAt   DateTime?
  joinedAt    DateTime?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  @@unique([candidateId, jobId])
  @@map("candidate_jobs")
}

model CandidateNote {
  id          String    @id @default(cuid())
  candidateId String
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  authorId    String
  author      User      @relation(fields: [authorId], references: [id])
  content     String
  createdAt   DateTime  @default(now())
  @@map("candidate_notes")
}
'@

Write-Host "  Prisma schema updated with Candidate models" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# 2. BACKEND — Candidates DTOs
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\candidates\candidates.dto.ts" @'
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
'@

# ══════════════════════════════════════════════════════════════════════════════
# 3. BACKEND — Candidates Service
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\candidates\candidates.service.ts" @'
import { Injectable, NotFoundException, ConflictException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCandidateDto, UpdateCandidateDto, AddNoteDto, ApplyToJobDto, UpdateStageDto, CandidateQueryDto } from "./candidates.dto";

@Injectable()
export class CandidatesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCandidateDto, userId: string) {
    const existing = await this.prisma.candidate.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("A candidate with this email already exists");
    return this.prisma.candidate.create({
      data: { ...dto, createdById: userId },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async findAll(query: CandidateQueryDto) {
    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.search) where.OR = [
      { firstName: { contains: query.search, mode: "insensitive" } },
      { lastName:  { contains: query.search, mode: "insensitive" } },
      { email:     { contains: query.search, mode: "insensitive" } },
      { currentTitle:   { contains: query.search, mode: "insensitive" } },
      { currentCompany: { contains: query.search, mode: "insensitive" } },
    ];
    if (query.source)   where.source   = query.source;
    if (query.location) where.location = { contains: query.location, mode: "insensitive" };
    if (query.skills)   where.skills   = { has: query.skills };

    const [candidates, total] = await Promise.all([
      this.prisma.candidate.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        include: {
          createdBy:    { select: { id: true, firstName: true, lastName: true } },
          applications: { include: { job: { select: { id: true, title: true, code: true } } }, orderBy: { createdAt: "desc" }, take: 3 },
          _count: { select: { applications: true, notes: true } },
        },
      }),
      this.prisma.candidate.count({ where }),
    ]);
    return { data: candidates, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id },
      include: {
        createdBy:    { select: { id: true, firstName: true, lastName: true, email: true } },
        applications: { include: { job: { select: { id: true, title: true, code: true, department: true, location: true, status: true } } }, orderBy: { createdAt: "desc" } },
        notes:        { include: { author: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
    if (!candidate) throw new NotFoundException("Candidate not found");
    return candidate;
  }

  async update(id: string, dto: UpdateCandidateDto) {
    await this.findOne(id);
    return this.prisma.candidate.update({
      where: { id }, data: dto,
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.candidate.delete({ where: { id } });
  }

  async addNote(candidateId: string, dto: AddNoteDto, authorId: string) {
    await this.findOne(candidateId);
    return this.prisma.candidateNote.create({
      data: { candidateId, authorId, content: dto.content },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async applyToJob(candidateId: string, dto: ApplyToJobDto) {
    await this.findOne(candidateId);
    const job = await this.prisma.job.findUnique({ where: { id: dto.jobId } });
    if (!job) throw new NotFoundException("Job not found");
    const existing = await this.prisma.candidateJob.findUnique({ where: { candidateId_jobId: { candidateId, jobId: dto.jobId } } });
    if (existing) throw new ConflictException("Candidate already applied to this job");
    return this.prisma.candidateJob.create({
      data: { candidateId, jobId: dto.jobId },
      include: { job: { select: { id: true, title: true, code: true } } },
    });
  }

  async updateStage(candidateId: string, jobId: string, dto: UpdateStageDto) {
    const application = await this.prisma.candidateJob.findUnique({ where: { candidateId_jobId: { candidateId, jobId } } });
    if (!application) throw new NotFoundException("Application not found");
    const data: any = { stage: dto.stage };
    if (dto.stage === "REJECTED")       data.rejectedAt = new Date();
    if (dto.stage === "OFFER_ACCEPTED") data.offeredAt  = new Date();
    if (dto.stage === "JOINED")         data.joinedAt   = new Date();
    return this.prisma.candidateJob.update({ where: { candidateId_jobId: { candidateId, jobId } }, data, include: { job: { select: { id: true, title: true, code: true } } } });
  }

  async getStats() {
    const [total, byStage, bySource] = await Promise.all([
      this.prisma.candidate.count(),
      this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } }),
      this.prisma.candidate.groupBy({ by: ["source"], _count: { source: true } }),
    ]);
    return { total, byStage, bySource };
  }
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 4. BACKEND — Candidates Controller
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\candidates\candidates.controller.ts" @'
import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { CandidatesService } from "./candidates.service";
import { CreateCandidateDto, UpdateCandidateDto, AddNoteDto, ApplyToJobDto, UpdateStageDto, CandidateQueryDto } from "./candidates.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { GetUser } from "../../common/decorators/index";

@ApiTags("Candidates")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("candidates")
export class CandidatesController {
  constructor(private candidatesService: CandidatesService) {}

  @Get("stats")
  @ApiOperation({ summary: "Get candidate statistics" })
  getStats() { return this.candidatesService.getStats(); }

  @Get()
  @ApiOperation({ summary: "Get all candidates" })
  findAll(@Query() query: CandidateQueryDto) { return this.candidatesService.findAll(query); }

  @Get(":id")
  @ApiOperation({ summary: "Get a single candidate" })
  findOne(@Param("id") id: string) { return this.candidatesService.findOne(id); }

  @Post()
  @ApiOperation({ summary: "Create a new candidate" })
  create(@Body() dto: CreateCandidateDto, @GetUser("id") userId: string) { return this.candidatesService.create(dto, userId); }

  @Put(":id")
  @ApiOperation({ summary: "Update a candidate" })
  update(@Param("id") id: string, @Body() dto: UpdateCandidateDto) { return this.candidatesService.update(id, dto); }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a candidate" })
  remove(@Param("id") id: string) { return this.candidatesService.remove(id); }

  @Post(":id/notes")
  @ApiOperation({ summary: "Add a note to a candidate" })
  addNote(@Param("id") id: string, @Body() dto: AddNoteDto, @GetUser("id") userId: string) { return this.candidatesService.addNote(id, dto, userId); }

  @Post(":id/apply")
  @ApiOperation({ summary: "Apply candidate to a job" })
  applyToJob(@Param("id") id: string, @Body() dto: ApplyToJobDto) { return this.candidatesService.applyToJob(id, dto); }

  @Put(":id/jobs/:jobId/stage")
  @ApiOperation({ summary: "Update candidate stage for a job" })
  updateStage(@Param("id") id: string, @Param("jobId") jobId: string, @Body() dto: UpdateStageDto) { return this.candidatesService.updateStage(id, jobId, dto); }
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 5. BACKEND — Candidates Module
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\candidates\candidates.module.ts" @'
import { Module } from "@nestjs/common";
import { CandidatesService } from "./candidates.service";
import { CandidatesController } from "./candidates.controller";
@Module({ providers: [CandidatesService], controllers: [CandidatesController], exports: [CandidatesService] })
export class CandidatesModule {}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 6. UPDATE APP MODULE
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\app.module.ts" @'
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { CandidatesModule } from "./modules/candidates/candidates.module";
import { PrismaModule } from "./prisma/prisma.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule, AuthModule, UsersModule, JobsModule, CandidatesModule,
  ],
})
export class AppModule {}
'@

Write-Host "  Backend Candidates module created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# 7. FRONTEND — Candidates API
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\lib\candidates.api.ts" @'
import api from "./api";

export type CandidateStage = "PROFILE_SCREENING"|"SHORTLISTED"|"PHONE_SCREEN"|"TECHNICAL_ROUND"|"HR_ROUND"|"FINAL_ROUND"|"OFFER_SENT"|"OFFER_ACCEPTED"|"JOINED"|"REJECTED"|"WITHDRAWN";
export type CandidateSource = "LINKEDIN"|"NAUKRI"|"INDEED"|"REFERRAL"|"VENDOR"|"DIRECT"|"CAMPUS"|"OTHER";

export interface Candidate {
  id: string; firstName: string; lastName: string; email: string; phone?: string;
  location?: string; currentTitle?: string; currentCompany?: string;
  totalExperience?: number; noticePeriod?: number; expectedSalary?: number;
  currentSalary?: number; currency: string; linkedinUrl?: string; portfolioUrl?: string;
  resumeUrl?: string; skills: string[]; source: CandidateSource; rating?: number;
  tags: string[]; summary?: string; createdAt: string; updatedAt: string;
  createdBy: { id: string; firstName: string; lastName: string };
  applications?: Application[];
  notes?: Note[];
  _count?: { applications: number; notes: number };
}

export interface Application {
  id: string; stage: CandidateStage; createdAt: string;
  job: { id: string; title: string; code: string; department?: string; location?: string; status?: string };
}

export interface Note {
  id: string; content: string; createdAt: string;
  author: { id: string; firstName: string; lastName: string };
}

export interface CandidatesResponse { data: Candidate[]; total: number; page: number; limit: number; totalPages: number; }
export interface CandidateStats { total: number; byStage: any[]; bySource: any[]; }
export interface CreateCandidatePayload { firstName: string; lastName: string; email: string; phone?: string; location?: string; currentTitle?: string; currentCompany?: string; totalExperience?: number; noticePeriod?: number; expectedSalary?: number; currentSalary?: number; currency?: string; skills?: string[]; source?: CandidateSource; rating?: number; tags?: string[]; summary?: string; }

export const candidatesApi = {
  getAll:      (q: any = {}) => api.get<CandidatesResponse>("/candidates", { params: q }).then(r => r.data),
  getOne:      (id: string) => api.get<Candidate>(`/candidates/${id}`).then(r => r.data),
  getStats:    () => api.get<CandidateStats>("/candidates/stats").then(r => r.data),
  create:      (payload: CreateCandidatePayload) => api.post<Candidate>("/candidates", payload).then(r => r.data),
  update:      (id: string, payload: Partial<CreateCandidatePayload>) => api.put<Candidate>(`/candidates/${id}`, payload).then(r => r.data),
  delete:      (id: string) => api.delete(`/candidates/${id}`).then(r => r.data),
  addNote:     (id: string, content: string) => api.post(`/candidates/${id}/notes`, { content }).then(r => r.data),
  applyToJob:  (id: string, jobId: string) => api.post(`/candidates/${id}/apply`, { jobId }).then(r => r.data),
  updateStage: (id: string, jobId: string, stage: CandidateStage) => api.put(`/candidates/${id}/jobs/${jobId}/stage`, { stage }).then(r => r.data),
};

export const STAGE_LABELS: Record<CandidateStage, string> = {
  PROFILE_SCREENING: "Profile Screening", SHORTLISTED: "Shortlisted", PHONE_SCREEN: "Phone Screen",
  TECHNICAL_ROUND: "Technical Round", HR_ROUND: "HR Round", FINAL_ROUND: "Final Round",
  OFFER_SENT: "Offer Sent", OFFER_ACCEPTED: "Offer Accepted", JOINED: "Joined",
  REJECTED: "Rejected", WITHDRAWN: "Withdrawn",
};
export const STAGE_COLORS: Record<CandidateStage, string> = {
  PROFILE_SCREENING: "bg-gray-100 text-gray-600", SHORTLISTED: "bg-blue-100 text-blue-700",
  PHONE_SCREEN: "bg-indigo-100 text-indigo-700", TECHNICAL_ROUND: "bg-purple-100 text-purple-700",
  HR_ROUND: "bg-pink-100 text-pink-700", FINAL_ROUND: "bg-orange-100 text-orange-700",
  OFFER_SENT: "bg-yellow-100 text-yellow-700", OFFER_ACCEPTED: "bg-teal-100 text-teal-700",
  JOINED: "bg-green-100 text-green-700", REJECTED: "bg-red-100 text-red-600", WITHDRAWN: "bg-gray-100 text-gray-500",
};
export const SOURCE_LABELS: Record<CandidateSource, string> = {
  LINKEDIN: "LinkedIn", NAUKRI: "Naukri", INDEED: "Indeed", REFERRAL: "Referral",
  VENDOR: "Vendor", DIRECT: "Direct", CAMPUS: "Campus", OTHER: "Other",
};
export const ALL_STAGES = Object.keys(STAGE_LABELS) as CandidateStage[];
export const ALL_SOURCES = Object.keys(SOURCE_LABELS) as CandidateSource[];
'@

# ══════════════════════════════════════════════════════════════════════════════
# 8. FRONTEND — Candidates List Page
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\candidates\CandidatesPage.tsx" @'
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Users, Star, ChevronLeft, ChevronRight, X } from "lucide-react";
import { candidatesApi, STAGE_COLORS, SOURCE_LABELS, ALL_SOURCES, type CandidateSource } from "@/lib/candidates.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<CandidateSource | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["candidates", search, source, page],
    queryFn: () => candidatesApi.getAll({ search: search || undefined, source: source || undefined, page, limit: 15 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => candidatesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidates"] }),
  });

  const initials = (f: string, l: string) => `${f[0]}${l[0]}`.toUpperCase();
  const avatarColor = (name: string) => { const colors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"]; return colors[name.charCodeAt(0) % colors.length]; };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidates</h2>
          <p className="text-sm text-gray-500 mt-0.5">{data?.total ?? 0} total profiles</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/candidates/new")}>Add Candidate</Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, company..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={source} onChange={(e) => { setSource(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">All Sources</option>
          {ALL_SOURCES.map(s => <option key={s} value={s}>{SOURCE_LABELS[s]}</option>)}
        </select>
      </div>

      {/* Candidate Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-48" />)}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No candidates yet. Add your first candidate!</p>
          <Button size="sm" className="mt-4" onClick={() => navigate("/candidates/new")} leftIcon={<Plus className="w-3 h-3" />}>Add Candidate</Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {data?.data.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm cursor-pointer transition-all relative group"
              onClick={() => navigate(`/candidates/${c.id}`)}>
              {/* Delete btn */}
              <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete this candidate?")) deleteMutation.mutate(c.id); }}
                className="absolute top-3 right-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all">
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Avatar + name */}
              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarColor(c.firstName))}>
                  {initials(c.firstName, c.lastName)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.firstName} {c.lastName}</p>
                  <p className="text-xs text-gray-400 truncate">{c.currentTitle || "—"}</p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-gray-500 truncate">{c.email}</p>
                {c.currentCompany && <p className="text-xs text-gray-500 truncate">{c.currentCompany}</p>}
                {c.location && <p className="text-xs text-gray-400">{c.location}</p>}
                {c.totalExperience !== undefined && <p className="text-xs text-gray-400">{c.totalExperience} yrs experience</p>}
              </div>

              {/* Skills */}
              {c.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {c.skills.slice(0, 3).map(s => <span key={s} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">{s}</span>)}
                  {c.skills.length > 3 && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{c.skills.length - 3}</span>}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{SOURCE_LABELS[c.source]}</span>
                <div className="flex items-center gap-2">
                  {c.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} className={cn("w-3 h-3", i < c.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
                  <span className="text-xs text-gray-400">{c._count?.applications ?? 0} jobs</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded border hover:bg-gray-50 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
            <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded border hover:bg-gray-50 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 9. FRONTEND — Candidate Form Page
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\candidates\CandidateFormPage.tsx" @'
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { candidatesApi, ALL_SOURCES, SOURCE_LABELS } from "@/lib/candidates.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const schema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName:  z.string().min(1, "Last name is required"),
  email:     z.string().email("Valid email required"),
  phone: z.string().optional(), location: z.string().optional(),
  currentTitle: z.string().optional(), currentCompany: z.string().optional(),
  totalExperience: z.coerce.number().optional(), noticePeriod: z.coerce.number().optional(),
  currentSalary: z.coerce.number().optional(), expectedSalary: z.coerce.number().optional(),
  currency: z.string().optional(), linkedinUrl: z.string().optional(),
  source: z.string().optional(), summary: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function CandidateFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const { data: candidate } = useQuery({ queryKey: ["candidate", id], queryFn: () => candidatesApi.getOne(id!), enabled: isEdit });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { currency: "INR", source: "DIRECT" } });

  useEffect(() => {
    if (candidate) {
      reset({ firstName: candidate.firstName, lastName: candidate.lastName, email: candidate.email, phone: candidate.phone ?? "", location: candidate.location ?? "", currentTitle: candidate.currentTitle ?? "", currentCompany: candidate.currentCompany ?? "", totalExperience: candidate.totalExperience ?? undefined, noticePeriod: candidate.noticePeriod ?? undefined, currentSalary: candidate.currentSalary ?? undefined, expectedSalary: candidate.expectedSalary ?? undefined, currency: candidate.currency ?? "INR", linkedinUrl: candidate.linkedinUrl ?? "", source: candidate.source, summary: candidate.summary ?? "" });
      setSkills(candidate.skills || []);
      setTags(candidate.tags || []);
    }
  }, [candidate]);

  const addSkill = () => { const s = skillInput.trim(); if (s && !skills.includes(s)) setSkills(prev => [...prev, s]); setSkillInput(""); };
  const addTag   = () => { const t = tagInput.trim();   if (t && !tags.includes(t))   setTags(prev => [...prev, t]);     setTagInput("");   };

  const mutation = useMutation({
    mutationFn: (data: FormData) => isEdit ? candidatesApi.update(id!, { ...data, skills, tags }) : candidatesApi.create({ ...data, skills, tags } as any),
    onSuccess: (result) => { qc.invalidateQueries({ queryKey: ["candidates"] }); navigate(`/candidates/${result.id}`); },
  });

  const Field = ({ label, name, type = "text", placeholder = "" }: any) => (
    <Input label={label} type={type} placeholder={placeholder} error={(errors as any)[name]?.message} {...register(name)} />
  );

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Candidates</button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Candidate" : "Add New Candidate"}</h2>
      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Please try again.</Alert></div>}

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-5">
        {/* Personal */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="First Name" name="firstName" placeholder="Jane" />
            <Field label="Last Name"  name="lastName"  placeholder="Smith" />
            <Field label="Email"      name="email"     placeholder="jane@email.com" type="email" />
            <Field label="Phone"      name="phone"     placeholder="+91 98765 43210" />
            <Field label="Location"   name="location"  placeholder="Hyderabad, India" />
            <Field label="LinkedIn URL" name="linkedinUrl" placeholder="https://linkedin.com/in/..." />
          </div>
        </div>

        {/* Professional */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Professional Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Current Title"   name="currentTitle"   placeholder="Senior Developer" />
            <Field label="Current Company" name="currentCompany" placeholder="TCS" />
            <Field label="Total Experience (yrs)" name="totalExperience" type="number" placeholder="5" />
            <Field label="Notice Period (days)"   name="noticePeriod"    type="number" placeholder="30" />
            <Field label="Current Salary"  name="currentSalary"  type="number" placeholder="800000" />
            <Field label="Expected Salary" name="expectedSalary" type="number" placeholder="1200000" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Source</label>
              <select {...register("source")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                {ALL_SOURCES.map(s => <option key={s} value={s}>{SOURCE_LABELS[s]}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Currency</label>
              <select {...register("currency")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                {[["INR","INR ₹"],["USD","USD $"],["GBP","GBP £"],["EUR","EUR €"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Skills</h3>
          <div className="flex gap-2 mb-3">
            <input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addSkill())} placeholder="Type a skill and press Enter" className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addSkill}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map(s => <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{s}<button type="button" onClick={() => setSkills(prev => prev.filter(x => x !== s))}><X className="w-3 h-3" /></button></span>)}
          </div>
        </div>

        {/* Tags */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Tags</h3>
          <div className="flex gap-2 mb-3">
            <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="e.g. shortlisted, hot-candidate" className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addTag}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map(t => <span key={t} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full">{t}<button type="button" onClick={() => setTags(prev => prev.filter(x => x !== t))}><X className="w-3 h-3" /></button></span>)}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Summary</h3>
          <textarea rows={4} placeholder="Brief summary about the candidate..." {...register("summary")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Add Candidate"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/candidates")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 10. FRONTEND — Candidate Detail Page
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\candidates\CandidateDetailPage.tsx" @'
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Mail, Phone, MapPin, Briefcase, Star, Send, Link } from "lucide-react";
import { candidatesApi, STAGE_LABELS, STAGE_COLORS, SOURCE_LABELS, ALL_STAGES, type CandidateStage } from "@/lib/candidates.api";
import { jobsApi } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [showApply, setShowApply] = useState(false);
  const [selectedJob, setSelectedJob] = useState("");
  const [activeTab, setActiveTab] = useState<"timeline"|"notes">("timeline");

  const { data: candidate, isLoading } = useQuery({ queryKey: ["candidate", id], queryFn: () => candidatesApi.getOne(id!) });
  const { data: jobs } = useQuery({ queryKey: ["jobs-open"], queryFn: () => jobsApi.getAll({ status: "OPEN", limit: 50 }), enabled: showApply });

  const noteMutation   = useMutation({ mutationFn: () => candidatesApi.addNote(id!, note), onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setNote(""); } });
  const applyMutation  = useMutation({ mutationFn: () => candidatesApi.applyToJob(id!, selectedJob), onSuccess: () => { qc.invalidateQueries({ queryKey: ["candidate", id] }); setShowApply(false); } });
  const stageMutation  = useMutation({ mutationFn: ({ jobId, stage }: { jobId: string; stage: CandidateStage }) => candidatesApi.updateStage(id!, jobId, stage), onSuccess: () => qc.invalidateQueries({ queryKey: ["candidate", id] }) });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!candidate) return <div className="text-center py-16 text-gray-400">Candidate not found.</div>;

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const avatarBg = avatarColors[candidate.firstName.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-5xl">
      <button onClick={() => navigate("/candidates")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Candidates</button>

      {/* Profile Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start gap-5">
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0", avatarBg)}>
            {candidate.firstName[0]}{candidate.lastName[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-gray-900">{candidate.firstName} {candidate.lastName}</h2>
              {candidate.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-4 h-4", i < candidate.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
            </div>
            <p className="text-gray-500 text-sm mb-3">{candidate.currentTitle}{candidate.currentCompany ? ` @ ${candidate.currentCompany}` : ""}</p>
            <div className="flex flex-wrap gap-4">
              {candidate.email    && <a href={`mailto:${candidate.email}`}    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600"><Mail  className="w-4 h-4"/>{candidate.email}</a>}
              {candidate.phone    && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Phone  className="w-4 h-4"/>{candidate.phone}</span>}
              {candidate.location && <span className="flex items-center gap-1.5 text-sm text-gray-500"><MapPin className="w-4 h-4"/>{candidate.location}</span>}
              {candidate.linkedinUrl && <a href={candidate.linkedinUrl} target="_blank" className="flex items-center gap-1.5 text-sm text-primary-600 hover:underline"><Link className="w-4 h-4"/>LinkedIn</a>}
            </div>
            {candidate.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {candidate.skills.map(s => <span key={s} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5"/>} onClick={() => navigate(`/candidates/${id}/edit`)}>Edit</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Left — tabs */}
        <div className="col-span-2 flex flex-col gap-5">
          {/* Tabs */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex border-b border-gray-100">
              {(["timeline","notes"] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={cn("px-5 py-3 text-sm font-medium capitalize transition-colors", activeTab === tab ? "text-primary-600 border-b-2 border-primary-600" : "text-gray-500 hover:text-gray-700")}>
                  {tab} {tab === "notes" && candidate.notes?.length ? `(${candidate.notes.length})` : ""}
                </button>
              ))}
            </div>

            {activeTab === "timeline" && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-700">Job Applications</h3>
                  <Button size="sm" leftIcon={<Briefcase className="w-3.5 h-3.5"/>} onClick={() => setShowApply(true)}>Apply to Job</Button>
                </div>
                {!candidate.applications?.length ? (
                  <p className="text-sm text-gray-400 text-center py-8">No applications yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {candidate.applications.map(app => (
                      <div key={app.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100">
                        <div>
                          <p className="text-sm font-medium text-gray-800 cursor-pointer hover:text-primary-600" onClick={() => navigate(`/jobs/${app.job.id}`)}>{app.job.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{app.job.code}</p>
                        </div>
                        <select value={app.stage} onChange={e => stageMutation.mutate({ jobId: app.job.id, stage: e.target.value as CandidateStage })}
                          className={cn("text-xs font-medium px-2.5 py-1.5 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500", STAGE_COLORS[app.stage])}>
                          {ALL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "notes" && (
              <div className="p-5">
                <div className="flex gap-2 mb-5">
                  <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note about this candidate..." rows={2}
                    className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
                  <Button leftIcon={<Send className="w-3.5 h-3.5"/>} disabled={!note.trim()} loading={noteMutation.isPending} onClick={() => noteMutation.mutate()}>Add</Button>
                </div>
                {!candidate.notes?.length ? (
                  <p className="text-sm text-gray-400 text-center py-8">No notes yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {candidate.notes.map(n => (
                      <div key={n.id} className="p-3 rounded-lg bg-gray-50 border border-gray-100">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-xs font-medium text-gray-600">{n.author.firstName} {n.author.lastName}</p>
                          <p className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString("en-IN")}</p>
                        </div>
                        <p className="text-sm text-gray-700">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Summary */}
          {candidate.summary && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Summary</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{candidate.summary}</p>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[
              { label: "Source",      value: SOURCE_LABELS[candidate.source] },
              { label: "Experience",  value: candidate.totalExperience !== undefined ? `${candidate.totalExperience} years` : "—" },
              { label: "Notice",      value: candidate.noticePeriod !== undefined ? `${candidate.noticePeriod} days` : "—" },
              { label: "Current CTC", value: candidate.currentSalary  ? `${candidate.currency} ${(candidate.currentSalary/100000).toFixed(1)}L`  : "—" },
              { label: "Expected CTC",value: candidate.expectedSalary ? `${candidate.currency} ${(candidate.expectedSalary/100000).toFixed(1)}L` : "—" },
              { label: "Added by",    value: `${candidate.createdBy.firstName} ${candidate.createdBy.lastName}` },
              { label: "Added on",    value: new Date(candidate.createdAt).toLocaleDateString("en-IN") },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col mb-3 last:mb-0">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {candidate.tags?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {candidate.tags.map(t => <span key={t} className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full">{t}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Apply to Job Modal */}
      {showApply && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Apply to a Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select an open job for <strong>{candidate.firstName} {candidate.lastName}</strong></p>
            <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-5 bg-white">
              <option value="">Select a job...</option>
              {jobs?.data.map(j => <option key={j.id} value={j.id}>{j.title} ({j.code})</option>)}
            </select>
            <div className="flex gap-3">
              <Button className="flex-1" disabled={!selectedJob} loading={applyMutation.isPending} onClick={() => applyMutation.mutate()}>Apply</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowApply(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 11. UPDATE APP ROUTER
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\App.tsx" @'
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";

const DashboardPage       = lazy(() => import("@/pages/dashboard/DashboardPage"));
const JobsPage            = lazy(() => import("@/pages/jobs/JobsPage"));
const JobFormPage         = lazy(() => import("@/pages/jobs/JobFormPage"));
const JobDetailPage       = lazy(() => import("@/pages/jobs/JobDetailPage"));
const CandidatesPage      = lazy(() => import("@/pages/candidates/CandidatesPage"));
const CandidateFormPage   = lazy(() => import("@/pages/candidates/CandidateFormPage"));
const CandidateDetailPage = lazy(() => import("@/pages/candidates/CandidateDetailPage"));

const Placeholder = ({ name }: { name: string }) => <div className="flex items-center justify-center h-64 rounded-xl bg-white border border-gray-200"><p className="text-gray-400 text-sm">{name} — coming soon</p></div>;
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });
const Loader = () => <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/unauthorized"    element={<div className="min-h-screen flex items-center justify-center"><div className="text-center"><p className="text-6xl font-bold text-gray-200 mb-2">403</p><p className="text-gray-500">You do not have permission.</p></div></div>} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard"             element={<DashboardPage />} />
                <Route path="/jobs"                  element={<JobsPage />} />
                <Route path="/jobs/new"              element={<JobFormPage />} />
                <Route path="/jobs/:id"              element={<JobDetailPage />} />
                <Route path="/jobs/:id/edit"         element={<JobFormPage />} />
                <Route path="/candidates"            element={<CandidatesPage />} />
                <Route path="/candidates/new"        element={<CandidateFormPage />} />
                <Route path="/candidates/:id"        element={<CandidateDetailPage />} />
                <Route path="/candidates/:id/edit"   element={<CandidateFormPage />} />
                <Route path="/vendors"               element={<Placeholder name="Vendors" />} />
                <Route path="/resume-checker"        element={<Placeholder name="Resume Checker" />} />
                <Route path="/analytics"             element={<Placeholder name="Analytics" />} />
                <Route path="/settings"              element={<Placeholder name="Settings" />} />
                <Route element={<ProtectedRoute allowedRoles={["SUPER_ADMIN", "HR_ADMIN"]} />}>
                  <Route path="/users" element={<Placeholder name="User Administration" />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 12. UPDATE DASHBOARD — add candidate stats
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\dashboard\DashboardPage.tsx" @'
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS } from "@/types/auth";
import { jobsApi } from "@/lib/jobs.api";
import { candidatesApi } from "@/lib/candidates.api";
import { Briefcase, Users, Clock, TrendingUp, Plus, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { data: jobStats }       = useQuery({ queryKey: ["jobStats"],       queryFn: jobsApi.getStats });
  const { data: candidateStats } = useQuery({ queryKey: ["candidateStats"], queryFn: candidatesApi.getStats });
  const { data: recentJobs }     = useQuery({ queryKey: ["recentJobs"],     queryFn: () => jobsApi.getAll({ limit: 5 }) });
  const { data: recentCandidates}= useQuery({ queryKey: ["recentCandidates"],queryFn: () => candidatesApi.getAll({ limit: 5 }) });

  const kpis = [
    { label: "Open Jobs",        value: jobStats?.open       ?? "—", icon: Briefcase,  color: "bg-blue-50   border-blue-200",   text: "text-blue-700",   sub: `${jobStats?.total ?? 0} total`, path: "/jobs" },
    { label: "Total Candidates", value: candidateStats?.total ?? "—", icon: Users,      color: "bg-purple-50 border-purple-200", text: "text-purple-700", sub: "All profiles",                  path: "/candidates" },
    { label: "Draft Jobs",       value: jobStats?.draft      ?? "—", icon: Clock,      color: "bg-yellow-50 border-yellow-200", text: "text-yellow-700", sub: "Pending publish",               path: "/jobs" },
    { label: "Closed Jobs",      value: jobStats?.closed     ?? "—", icon: TrendingUp, color: "bg-green-50  border-green-200",  text: "text-green-700",  sub: "Filled positions",              path: "/jobs" },
  ];

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome back, {user?.firstName}! 👋</h2>
          <p className="text-sm text-gray-500 mt-0.5">Role: <strong>{user ? ROLE_LABELS[user.role] : ""}</strong></p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate("/jobs/new")} className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"><Plus className="w-4 h-4" /> New Job</button>
          <button onClick={() => navigate("/candidates/new")} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"><Plus className="w-4 h-4" /> Add Candidate</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`rounded-xl border p-5 cursor-pointer hover:shadow-sm transition-shadow ${kpi.color}`} onClick={() => navigate(kpi.path)}>
            <div className="flex items-start justify-between">
              <div>
                <p className={`text-sm font-medium opacity-75 ${kpi.text}`}>{kpi.label}</p>
                <p className={`text-3xl font-bold mt-1 ${kpi.text}`}>{kpi.value}</p>
                <p className={`text-xs mt-1 opacity-60 ${kpi.text}`}>{kpi.sub}</p>
              </div>
              <kpi.icon className={`w-5 h-5 opacity-50 mt-1 ${kpi.text}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Recent Jobs */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Recent Jobs</h3>
            <button onClick={() => navigate("/jobs")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
          </div>
          {!recentJobs?.data.length ? (
            <div className="px-5 py-10 text-center"><p className="text-sm text-gray-400">No jobs yet.</p><button onClick={() => navigate("/jobs/new")} className="mt-2 text-sm text-primary-600 hover:underline">Create first job →</button></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentJobs.data.map(job => (
                <div key={job.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/jobs/${job.id}`)}>
                  <div><p className="text-sm font-medium text-gray-800">{job.title}</p><p className="text-xs text-gray-400">{job.department} · {job.location}</p></div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${job.status === "OPEN" ? "bg-green-100 text-green-700" : job.status === "DRAFT" ? "bg-gray-100 text-gray-600" : "bg-yellow-100 text-yellow-700"}`}>{job.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Candidates */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Recent Candidates</h3>
            <button onClick={() => navigate("/candidates")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
          </div>
          {!recentCandidates?.data.length ? (
            <div className="px-5 py-10 text-center"><p className="text-sm text-gray-400">No candidates yet.</p><button onClick={() => navigate("/candidates/new")} className="mt-2 text-sm text-primary-600 hover:underline">Add first candidate →</button></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentCandidates.data.map(c => (
                <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/candidates/${c.id}`)}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${avatarColors[c.firstName.charCodeAt(0) % avatarColors.length]}`}>{c.firstName[0]}{c.lastName[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{c.firstName} {c.lastName}</p>
                    <p className="text-xs text-gray-400 truncate">{c.currentTitle || c.email}</p>
                  </div>
                  <span className="text-xs text-gray-400">{c._count?.applications ?? 0} jobs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
'@

Write-Host "  Frontend Candidates pages created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# DONE
# ══════════════════════════════════════════════════════════════════════════════
Write-Host ""
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  Candidates Module created successfully!" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Now run these commands:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Step 1 - Stop backend (Ctrl+C), then migrate:" -ForegroundColor White
Write-Host "  cd backend" -ForegroundColor Green
Write-Host "  npx prisma migrate dev --name add_candidates" -ForegroundColor Green
Write-Host ""
Write-Host "  Step 2 - Restart backend:" -ForegroundColor White
Write-Host "  npm run start:dev" -ForegroundColor Green
Write-Host ""
Write-Host "  Step 3 - Frontend auto-refreshes. Open:" -ForegroundColor White
Write-Host "  http://localhost:5174/candidates" -ForegroundColor Green
Write-Host ""
Write-Host "  You can now:" -ForegroundColor Yellow
Write-Host "  - Add candidates with skills and tags" -ForegroundColor White
Write-Host "  - Apply candidates to open jobs" -ForegroundColor White
Write-Host "  - Move candidates through pipeline stages" -ForegroundColor White
Write-Host "  - Add recruiter notes" -ForegroundColor White
Write-Host "  - See live counts on Dashboard" -ForegroundColor White
Write-Host ""