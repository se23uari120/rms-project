# RMS — Jobs Module Setup Script
# Run from C:\Users\srinivasan\rms-project
# Command: powershell -ExecutionPolicy Bypass -File jobs-module.ps1

Write-Host "Building Jobs Module..." -ForegroundColor Cyan

# ── Create directories ────────────────────────────────────────────────────────
$dirs = @(
    "backend\src\modules\jobs",
    "frontend\src\pages\jobs",
    "frontend\src\components\jobs"
)
foreach ($d in $dirs) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

# ══════════════════════════════════════════════════════════════════════════════
# 1. UPDATE PRISMA SCHEMA — add Job model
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

  @@map("jobs")
}
'@

Write-Host "  Prisma schema updated" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# 2. BACKEND — Jobs DTOs
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\jobs\jobs.dto.ts" @'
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
'@

# ══════════════════════════════════════════════════════════════════════════════
# 3. BACKEND — Jobs Service
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\jobs\jobs.service.ts" @'
import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateJobDto, UpdateJobDto, PublishJobDto, JobQueryDto } from "./jobs.dto";
import { JobStatus, Role } from "@prisma/client";

@Injectable()
export class JobsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateJobDto, userId: string) {
    const count = await this.prisma.job.count();
    const code = dto.code || `JOB-${String(count + 1).padStart(3, "0")}`;
    return this.prisma.job.create({
      data: { ...dto, code, createdById: userId },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true, email: true } }, assignedTo: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async findAll(query: JobQueryDto) {
    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.search) where.OR = [{ title: { contains: query.search, mode: "insensitive" } }, { department: { contains: query.search, mode: "insensitive" } }, { location: { contains: query.search, mode: "insensitive" } }, { code: { contains: query.search, mode: "insensitive" } }];
    if (query.status) where.status = query.status;
    if (query.jobType) where.jobType = query.jobType;
    if (query.department) where.department = { contains: query.department, mode: "insensitive" };
    if (query.location) where.location = { contains: query.location, mode: "insensitive" };
    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { createdBy: { select: { id: true, firstName: true, lastName: true } }, assignedTo: { select: { id: true, firstName: true, lastName: true } } } }),
      this.prisma.job.count({ where }),
    ]);
    return { data: jobs, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({ where: { id }, include: { createdBy: { select: { id: true, firstName: true, lastName: true, email: true } }, assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } } } });
    if (!job) throw new NotFoundException("Job not found");
    return job;
  }

  async update(id: string, dto: UpdateJobDto, userId: string, userRole: Role) {
    const job = await this.findOne(id);
    if (job.createdById !== userId && userRole !== Role.SUPER_ADMIN && userRole !== Role.HR_ADMIN) throw new ForbiddenException("Not allowed to edit this job");
    return this.prisma.job.update({ where: { id }, data: dto, include: { createdBy: { select: { id: true, firstName: true, lastName: true } }, assignedTo: { select: { id: true, firstName: true, lastName: true } } } });
  }

  async publish(id: string, dto: PublishJobDto) {
    const job = await this.findOne(id);
    return this.prisma.job.update({ where: { id }, data: { status: JobStatus.OPEN, publishedOn: dto.platforms, publishedAt: new Date(), approvalStatus: "APPROVED" }, include: { createdBy: { select: { id: true, firstName: true, lastName: true } } } });
  }

  async close(id: string) {
    await this.findOne(id);
    return this.prisma.job.update({ where: { id }, data: { status: JobStatus.CLOSED, closedAt: new Date() } });
  }

  async remove(id: string, userId: string, userRole: Role) {
    const job = await this.findOne(id);
    if (job.createdById !== userId && userRole !== Role.SUPER_ADMIN && userRole !== Role.HR_ADMIN) throw new ForbiddenException("Not allowed to delete this job");
    return this.prisma.job.delete({ where: { id } });
  }

  async getStats() {
    const [total, open, draft, closed, onHold] = await Promise.all([
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: "OPEN" } }),
      this.prisma.job.count({ where: { status: "DRAFT" } }),
      this.prisma.job.count({ where: { status: "CLOSED" } }),
      this.prisma.job.count({ where: { status: "ON_HOLD" } }),
    ]);
    return { total, open, draft, closed, onHold };
  }

  async clone(id: string, userId: string) {
    const job = await this.findOne(id);
    const count = await this.prisma.job.count();
    const { id: _id, createdAt, updatedAt, publishedAt, closedAt, code, status, approvalStatus, filledCount, publishedOn, ...rest } = job as any;
    return this.prisma.job.create({ data: { ...rest, code: `JOB-${String(count + 1).padStart(3, "0")}`, title: `${rest.title} (Copy)`, status: "DRAFT", approvalStatus: "PENDING", createdById: userId, assignedToId: rest.assignedToId || null }, include: { createdBy: { select: { id: true, firstName: true, lastName: true } } } });
  }
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 4. BACKEND — Jobs Controller
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\jobs\jobs.controller.ts" @'
import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JobsService } from "./jobs.service";
import { CreateJobDto, UpdateJobDto, PublishJobDto, JobQueryDto } from "./jobs.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles, GetUser } from "../../common/decorators/index";
import { Role } from "@prisma/client";

@ApiTags("Jobs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("jobs")
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Get("stats")
  @ApiOperation({ summary: "Get job statistics for dashboard" })
  getStats() { return this.jobsService.getStats(); }

  @Get()
  @ApiOperation({ summary: "Get all jobs with filters and pagination" })
  findAll(@Query() query: JobQueryDto) { return this.jobsService.findAll(query); }

  @Get(":id")
  @ApiOperation({ summary: "Get a single job by ID" })
  findOne(@Param("id") id: string) { return this.jobsService.findOne(id); }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Create a new job requisition" })
  create(@Body() dto: CreateJobDto, @GetUser("id") userId: string) { return this.jobsService.create(dto, userId); }

  @Put(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Update a job" })
  update(@Param("id") id: string, @Body() dto: UpdateJobDto, @GetUser("id") userId: string, @GetUser("role") role: Role) { return this.jobsService.update(id, dto, userId, role); }

  @Post(":id/publish")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Publish job to selected platforms" })
  publish(@Param("id") id: string, @Body() dto: PublishJobDto) { return this.jobsService.publish(id, dto); }

  @Patch(":id/close")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Close a job" })
  close(@Param("id") id: string) { return this.jobsService.close(id); }

  @Post(":id/clone")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Clone a job as draft" })
  clone(@Param("id") id: string, @GetUser("id") userId: string) { return this.jobsService.clone(id, userId); }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a job" })
  remove(@Param("id") id: string, @GetUser("id") userId: string, @GetUser("role") role: Role) { return this.jobsService.remove(id, userId, role); }
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 5. BACKEND — Jobs Module
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\modules\jobs\jobs.module.ts" @'
import { Module } from "@nestjs/common";
import { JobsService } from "./jobs.service";
import { JobsController } from "./jobs.controller";
@Module({ providers: [JobsService], controllers: [JobsController], exports: [JobsService] })
export class JobsModule {}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 6. UPDATE APP MODULE — add JobsModule
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "backend\src\app.module.ts" @'
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { PrismaModule } from "./prisma/prisma.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    JobsModule,
  ],
})
export class AppModule {}
'@

Write-Host "  Backend Jobs module created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# 7. FRONTEND — Jobs API
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\lib\jobs.api.ts" @'
import api from "./api";

export type JobStatus = "DRAFT" | "OPEN" | "ON_HOLD" | "CLOSED" | "CANCELLED";
export type JobType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "FREELANCE";
export type ExperienceLevel = "ENTRY" | "MID" | "SENIOR" | "LEAD" | "MANAGER" | "DIRECTOR";

export interface Job {
  id: string; title: string; code: string; department: string; location: string;
  jobType: JobType; experienceLevel: ExperienceLevel; status: JobStatus;
  approvalStatus: string; description?: string; requirements?: string;
  responsibilities?: string; benefits?: string; minSalary?: number; maxSalary?: number;
  currency: string; salaryVisible: boolean; headcount: number; filledCount: number;
  publishedOn: string[]; publishedAt?: string; closedAt?: string; targetDate?: string;
  createdAt: string; updatedAt: string;
  createdBy: { id: string; firstName: string; lastName: string; email?: string };
  assignedTo?: { id: string; firstName: string; lastName: string };
}

export interface JobsResponse { data: Job[]; total: number; page: number; limit: number; totalPages: number; }
export interface JobStats { total: number; open: number; draft: number; closed: number; onHold: number; }
export interface CreateJobPayload { title: string; department: string; location: string; jobType?: JobType; experienceLevel?: ExperienceLevel; description?: string; requirements?: string; responsibilities?: string; benefits?: string; minSalary?: number; maxSalary?: number; currency?: string; headcount?: number; targetDate?: string; }
export interface JobQuery { search?: string; status?: JobStatus; jobType?: JobType; department?: string; page?: number; limit?: number; }

export const jobsApi = {
  getAll:   (q: JobQuery = {}) => api.get<JobsResponse>("/jobs", { params: q }).then(r => r.data),
  getOne:   (id: string) => api.get<Job>(`/jobs/${id}`).then(r => r.data),
  getStats: () => api.get<JobStats>("/jobs/stats").then(r => r.data),
  create:   (payload: CreateJobPayload) => api.post<Job>("/jobs", payload).then(r => r.data),
  update:   (id: string, payload: Partial<CreateJobPayload & { status: JobStatus }>) => api.put<Job>(`/jobs/${id}`, payload).then(r => r.data),
  publish:  (id: string, platforms: string[]) => api.post<Job>(`/jobs/${id}/publish`, { platforms }).then(r => r.data),
  close:    (id: string) => api.patch<Job>(`/jobs/${id}/close`).then(r => r.data),
  clone:    (id: string) => api.post<Job>(`/jobs/${id}/clone`).then(r => r.data),
  delete:   (id: string) => api.delete(`/jobs/${id}`).then(r => r.data),
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = { DRAFT: "Draft", OPEN: "Open", ON_HOLD: "On Hold", CLOSED: "Closed", CANCELLED: "Cancelled" };
export const JOB_STATUS_COLORS: Record<JobStatus, string> = { DRAFT: "bg-gray-100 text-gray-600", OPEN: "bg-green-100 text-green-700", ON_HOLD: "bg-yellow-100 text-yellow-700", CLOSED: "bg-red-100 text-red-600", CANCELLED: "bg-red-50 text-red-400" };
export const JOB_TYPE_LABELS: Record<JobType, string> = { FULL_TIME: "Full Time", PART_TIME: "Part Time", CONTRACT: "Contract", INTERNSHIP: "Internship", FREELANCE: "Freelance" };
export const EXP_LABELS: Record<ExperienceLevel, string> = { ENTRY: "Entry Level", MID: "Mid Level", SENIOR: "Senior", LEAD: "Lead", MANAGER: "Manager", DIRECTOR: "Director" };
export const PLATFORMS = ["LinkedIn", "Naukri", "Indeed", "Monster", "Glassdoor", "Internshala"];
'@

# ══════════════════════════════════════════════════════════════════════════════
# 8. FRONTEND — Jobs List Page
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\jobs\JobsPage.tsx" @'
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Briefcase, Copy, X, ChevronLeft, ChevronRight } from "lucide-react";
import { jobsApi, JOB_STATUS_LABELS, JOB_STATUS_COLORS, JOB_TYPE_LABELS, type JobStatus } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const STATUSES: { value: JobStatus | ""; label: string }[] = [
  { value: "", label: "All Status" }, { value: "OPEN", label: "Open" },
  { value: "DRAFT", label: "Draft" }, { value: "ON_HOLD", label: "On Hold" },
  { value: "CLOSED", label: "Closed" },
];

export default function JobsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<JobStatus | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["jobs", search, status, page],
    queryFn: () => jobsApi.getAll({ search: search || undefined, status: status || undefined, page, limit: 15 }),
  });

  const cloneMutation = useMutation({
    mutationFn: (id: string) => jobsApi.clone(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Jobs</h2>
          <p className="text-sm text-gray-500 mt-0.5">{data?.total ?? 0} total requisitions</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/jobs/new")}>
          New Job
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search jobs, departments..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {["Job Title", "Department", "Location", "Type", "Headcount", "Status", "Actions"].map(h => (
                <th key={h} className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {[...Array(7)].map((_, j) => (
                    <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse w-24" /></td>
                  ))}
                </tr>
              ))
            ) : data?.data.length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-16 text-center">
                <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">No jobs found. Create your first job!</p>
                <Button size="sm" className="mt-4" onClick={() => navigate("/jobs/new")} leftIcon={<Plus className="w-3 h-3" />}>New Job</Button>
              </td></tr>
            ) : (
              data?.data.map((job) => (
                <tr key={job.id} className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/jobs/${job.id}`)}>
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-gray-900">{job.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{job.code}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.department}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.location}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{JOB_TYPE_LABELS[job.jobType]}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{job.filledCount}/{job.headcount}</td>
                  <td className="px-5 py-4">
                    <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", JOB_STATUS_COLORS[job.status])}>
                      {JOB_STATUS_LABELS[job.status]}
                    </span>
                  </td>
                  <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <button onClick={() => cloneMutation.mutate(job.id)} title="Clone" className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { if (confirm("Delete this job?")) deleteMutation.mutate(job.id); }} title="Delete" className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 9. FRONTEND — Create/Edit Job Form
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\jobs\JobFormPage.tsx" @'
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { jobsApi, type CreateJobPayload } from "@/lib/jobs.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const schema = z.object({
  title: z.string().min(2, "Job title is required"),
  department: z.string().min(1, "Department is required"),
  location: z.string().min(1, "Location is required"),
  jobType: z.enum(["FULL_TIME","PART_TIME","CONTRACT","INTERNSHIP","FREELANCE"]).optional(),
  experienceLevel: z.enum(["ENTRY","MID","SENIOR","LEAD","MANAGER","DIRECTOR"]).optional(),
  headcount: z.coerce.number().min(1).optional(),
  minSalary: z.coerce.number().optional(),
  maxSalary: z.coerce.number().optional(),
  currency: z.string().optional(),
  description: z.string().optional(),
  requirements: z.string().optional(),
  responsibilities: z.string().optional(),
  benefits: z.string().optional(),
  targetDate: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: job } = useQuery({ queryKey: ["job", id], queryFn: () => jobsApi.getOne(id!), enabled: isEdit });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { jobType: "FULL_TIME", experienceLevel: "MID", headcount: 1, currency: "INR" } });

  useEffect(() => { if (job) reset({ title: job.title, department: job.department, location: job.location, jobType: job.jobType, experienceLevel: job.experienceLevel, headcount: job.headcount, minSalary: job.minSalary ?? undefined, maxSalary: job.maxSalary ?? undefined, currency: job.currency ?? "INR", description: job.description ?? "", requirements: job.requirements ?? "", responsibilities: job.responsibilities ?? "", benefits: job.benefits ?? "", targetDate: job.targetDate ? job.targetDate.split("T")[0] : "" }); }, [job]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => isEdit ? jobsApi.update(id!, data) : jobsApi.create(data as CreateJobPayload),
    onSuccess: (result) => { qc.invalidateQueries({ queryKey: ["jobs"] }); navigate(`/jobs/${result.id}`); },
  });

  const Field = ({ label, name, type = "text", placeholder = "" }: any) => (
    <Input label={label} type={type} placeholder={placeholder} error={(errors as any)[name]?.message} {...register(name)} />
  );

  const SelectField = ({ label, name, options }: any) => (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <select {...register(name)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
        {options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  const TextareaField = ({ label, name, placeholder = "", rows = 4 }: any) => (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <textarea rows={rows} placeholder={placeholder} {...register(name)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
    </div>
  );

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/jobs")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Job" : "Create New Job"}</h2>

      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Please try again.</Alert></div>}

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-6">

        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Job Title" name="title" placeholder="e.g. Senior React Developer" /></div>
            <Field label="Department" name="department" placeholder="e.g. Engineering" />
            <Field label="Location" name="location" placeholder="e.g. Hyderabad / Remote" />
            <SelectField label="Job Type" name="jobType" options={[{ value: "FULL_TIME", label: "Full Time" }, { value: "PART_TIME", label: "Part Time" }, { value: "CONTRACT", label: "Contract" }, { value: "INTERNSHIP", label: "Internship" }, { value: "FREELANCE", label: "Freelance" }]} />
            <SelectField label="Experience Level" name="experienceLevel" options={[{ value: "ENTRY", label: "Entry Level" }, { value: "MID", label: "Mid Level" }, { value: "SENIOR", label: "Senior" }, { value: "LEAD", label: "Lead" }, { value: "MANAGER", label: "Manager" }, { value: "DIRECTOR", label: "Director" }]} />
            <Field label="Headcount" name="headcount" type="number" placeholder="1" />
            <Field label="Target Close Date" name="targetDate" type="date" />
          </div>
        </div>

        {/* Salary */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Salary Range</h3>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Min Salary" name="minSalary" type="number" placeholder="500000" />
            <Field label="Max Salary" name="maxSalary" type="number" placeholder="1200000" />
            <SelectField label="Currency" name="currency" options={[{ value: "INR", label: "INR ₹" }, { value: "USD", label: "USD $" }, { value: "GBP", label: "GBP £" }, { value: "EUR", label: "EUR €" }]} />
          </div>
        </div>

        {/* Details */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Job Details</h3>
          <div className="flex flex-col gap-4">
            <TextareaField label="Job Description" name="description" placeholder="Describe the role..." rows={4} />
            <TextareaField label="Responsibilities" name="responsibilities" placeholder="Key responsibilities..." rows={4} />
            <TextareaField label="Requirements" name="requirements" placeholder="Required skills and qualifications..." rows={4} />
            <TextareaField label="Benefits" name="benefits" placeholder="Perks and benefits..." rows={3} />
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Create Job"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/jobs")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 10. FRONTEND — Job Detail Page
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\jobs\JobDetailPage.tsx" @'
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Share2, Copy, XCircle, Briefcase, MapPin, Users, Calendar, DollarSign } from "lucide-react";
import { jobsApi, JOB_STATUS_LABELS, JOB_STATUS_COLORS, JOB_TYPE_LABELS, EXP_LABELS, PLATFORMS, type JobStatus } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showPublish, setShowPublish] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  const { data: job, isLoading } = useQuery({ queryKey: ["job", id], queryFn: () => jobsApi.getOne(id!) });

  const publishMutation = useMutation({
    mutationFn: () => jobsApi.publish(id!, selectedPlatforms),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job", id] }); qc.invalidateQueries({ queryKey: ["jobs"] }); setShowPublish(false); },
  });

  const closeMutation = useMutation({
    mutationFn: () => jobsApi.close(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["job", id] }); qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!job) return <div className="text-center py-16 text-gray-400">Job not found.</div>;

  const salary = job.minSalary && job.maxSalary ? `${job.currency} ${(job.minSalary/100000).toFixed(1)}L – ${(job.maxSalary/100000).toFixed(1)}L` : "Not specified";

  return (
    <div className="max-w-4xl">
      <button onClick={() => navigate("/jobs")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Jobs</button>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold text-gray-900">{job.title}</h2>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", JOB_STATUS_COLORS[job.status])}>{JOB_STATUS_LABELS[job.status]}</span>
            </div>
            <p className="text-sm text-gray-400">{job.code}</p>
            <div className="flex flex-wrap gap-4 mt-4">
              {[{ icon: Briefcase, text: JOB_TYPE_LABELS[job.jobType] }, { icon: MapPin, text: job.location }, { icon: Users, text: `${job.filledCount}/${job.headcount} headcount` }, { icon: DollarSign, text: salary }, { icon: Calendar, text: job.targetDate ? new Date(job.targetDate).toLocaleDateString("en-IN") : "No target date" }].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-1.5 text-sm text-gray-500"><Icon className="w-4 h-4 text-gray-400" />{text}</div>
              ))}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {job.status !== "CLOSED" && job.status !== "CANCELLED" && (
              <>
                <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5" />} onClick={() => navigate(`/jobs/${id}/edit`)}>Edit</Button>
                {job.status === "DRAFT" && <Button size="sm" leftIcon={<Share2 className="w-3.5 h-3.5" />} onClick={() => setShowPublish(true)}>Publish</Button>}
                {job.status === "OPEN" && <Button variant="danger" size="sm" leftIcon={<XCircle className="w-3.5 h-3.5" />} onClick={() => { if (confirm("Close this job?")) closeMutation.mutate(); }}>Close</Button>}
              </>
            )}
          </div>
        </div>

        {/* Published platforms */}
        {job.publishedOn?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2">Published on</p>
            <div className="flex gap-2">{job.publishedOn.map(p => <span key={p} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full">{p}</span>)}</div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 flex flex-col gap-5">
          {[{ title: "Job Description", content: job.description }, { title: "Responsibilities", content: job.responsibilities }, { title: "Requirements", content: job.requirements }, { title: "Benefits", content: job.benefits }].filter(s => s.content).map(section => (
            <div key={section.title} className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">{section.title}</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{section.content}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[{ label: "Department", value: job.department }, { label: "Experience", value: EXP_LABELS[job.experienceLevel] }, { label: "Created by", value: `${job.createdBy.firstName} ${job.createdBy.lastName}` }, { label: "Created", value: new Date(job.createdAt).toLocaleDateString("en-IN") }].map(({ label, value }) => (
              <div key={label} className="flex flex-col mb-4 last:mb-0"><p className="text-xs text-gray-400">{label}</p><p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p></div>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="w-full" leftIcon={<Copy className="w-3.5 h-3.5" />} onClick={() => jobsApi.clone(id!).then(j => navigate(`/jobs/${j.id}`))}>Clone as Draft</Button>
        </div>
      </div>

      {/* Publish Modal */}
      {showPublish && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Publish Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select platforms to post <strong>{job.title}</strong></p>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {PLATFORMS.map(p => (
                <label key={p} className={cn("flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors", selectedPlatforms.includes(p) ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-gray-300")}>
                  <input type="checkbox" className="accent-primary-600" checked={selectedPlatforms.includes(p)} onChange={(e) => setSelectedPlatforms(prev => e.target.checked ? [...prev, p] : prev.filter(x => x !== p))} />
                  <span className="text-sm font-medium text-gray-700">{p}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <Button className="flex-1" loading={publishMutation.isPending} disabled={selectedPlatforms.length === 0} onClick={() => publishMutation.mutate()}>Publish Now</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowPublish(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 11. FRONTEND — Update Dashboard with live job stats
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\pages\dashboard\DashboardPage.tsx" @'
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS } from "@/types/auth";
import { jobsApi } from "@/lib/jobs.api";
import { Briefcase, Users, Clock, TrendingUp, Plus, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { data: jobStats } = useQuery({ queryKey: ["jobStats"], queryFn: jobsApi.getStats });
  const { data: recentJobs } = useQuery({ queryKey: ["recentJobs"], queryFn: () => jobsApi.getAll({ limit: 5 }) });

  const kpis = [
    { label: "Open Jobs",        value: jobStats?.open    ?? "—", icon: Briefcase,   color: "bg-blue-50   border-blue-200",   text: "text-blue-700",   sub: `${jobStats?.total ?? 0} total`     },
    { label: "Draft Jobs",       value: jobStats?.draft   ?? "—", icon: Clock,       color: "bg-yellow-50 border-yellow-200", text: "text-yellow-700", sub: "Pending publish"                   },
    { label: "Closed Jobs",      value: jobStats?.closed  ?? "—", icon: TrendingUp,  color: "bg-green-50  border-green-200",  text: "text-green-700",  sub: "Filled positions"                  },
    { label: "Total Candidates", value: "—",                      icon: Users,       color: "bg-purple-50 border-purple-200", text: "text-purple-700", sub: "Coming soon"                       },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome back, {user?.firstName}! 👋</h2>
          <p className="text-sm text-gray-500 mt-0.5">Role: <strong>{user ? ROLE_LABELS[user.role] : ""}</strong></p>
        </div>
        <button onClick={() => navigate("/jobs/new")} className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
          <Plus className="w-4 h-4" /> New Job
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`rounded-xl border p-5 ${kpi.color}`}>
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

      {/* Recent Jobs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700">Recent Jobs</h3>
          <button onClick={() => navigate("/jobs")} className="flex items-center gap-1 text-xs text-primary-600 hover:underline">View all <ArrowRight className="w-3 h-3" /></button>
        </div>
        {recentJobs?.data.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No jobs yet.</p>
            <button onClick={() => navigate("/jobs/new")} className="mt-3 text-sm text-primary-600 hover:underline">Create your first job →</button>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentJobs?.data.map(job => (
              <div key={job.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/jobs/${job.id}`)}>
                <div>
                  <p className="text-sm font-medium text-gray-800">{job.title}</p>
                  <p className="text-xs text-gray-400">{job.department} · {job.location}</p>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${job.status === "OPEN" ? "bg-green-100 text-green-700" : job.status === "DRAFT" ? "bg-gray-100 text-gray-600" : "bg-yellow-100 text-yellow-700"}`}>{job.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
'@

# ══════════════════════════════════════════════════════════════════════════════
# 12. UPDATE APP ROUTER — add job routes
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "frontend\src\App.tsx" @'
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";

const DashboardPage  = lazy(() => import("@/pages/dashboard/DashboardPage"));
const JobsPage       = lazy(() => import("@/pages/jobs/JobsPage"));
const JobFormPage    = lazy(() => import("@/pages/jobs/JobFormPage"));
const JobDetailPage  = lazy(() => import("@/pages/jobs/JobDetailPage"));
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
            <Route path="/unauthorized"    element={<div className="min-h-screen flex items-center justify-center"><div className="text-center"><p className="text-6xl font-bold text-gray-200 mb-2">403</p><p className="text-gray-500">You do not have permission to view this page.</p></div></div>} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard"       element={<DashboardPage />} />
                <Route path="/jobs"            element={<JobsPage />} />
                <Route path="/jobs/new"        element={<JobFormPage />} />
                <Route path="/jobs/:id"        element={<JobDetailPage />} />
                <Route path="/jobs/:id/edit"   element={<JobFormPage />} />
                <Route path="/candidates"      element={<Placeholder name="Candidates" />} />
                <Route path="/vendors"         element={<Placeholder name="Vendors" />} />
                <Route path="/resume-checker"  element={<Placeholder name="Resume Checker" />} />
                <Route path="/analytics"       element={<Placeholder name="Analytics" />} />
                <Route path="/settings"        element={<Placeholder name="Settings" />} />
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

Write-Host "  Frontend Jobs pages created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# DONE
# ══════════════════════════════════════════════════════════════════════════════
Write-Host ""
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  Jobs Module created successfully!" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Now run these commands:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Step 1 - Migrate the database (adds jobs table):" -ForegroundColor White
Write-Host "  cd backend" -ForegroundColor Green
Write-Host "  npx prisma migrate dev --name add_jobs" -ForegroundColor Green
Write-Host ""
Write-Host "  Step 2 - Restart the backend:" -ForegroundColor White
Write-Host "  npm run start:dev" -ForegroundColor Green
Write-Host ""
Write-Host "  Step 3 - Frontend auto-refreshes, just go to:" -ForegroundColor White
Write-Host "  http://localhost:5174/jobs" -ForegroundColor Green
Write-Host ""
Write-Host "  You can now:" -ForegroundColor Yellow
Write-Host "  - Create jobs" -ForegroundColor White
Write-Host "  - Edit jobs" -ForegroundColor White
Write-Host "  - Publish to LinkedIn, Naukri, Indeed" -ForegroundColor White
Write-Host "  - Clone jobs" -ForegroundColor White
Write-Host "  - Close jobs" -ForegroundColor White
Write-Host "  - See live stats on Dashboard" -ForegroundColor White
Write-Host ""