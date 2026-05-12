const fs = require('fs');

// Create directories
['backend/src/modules/vendors', 'frontend/src/pages/vendors'].forEach(d => fs.mkdirSync(d, { recursive: true }));

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Update Prisma Schema with Vendor model
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/prisma/schema.prisma', `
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
enum VendorCategory {
  PREFERRED
  APPROVED
  BLACKLISTED
}
enum VendorStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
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
  vendorsCreated      Vendor[]     @relation("VendorCreatedBy")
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
  vendorJobs       VendorJob[]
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

model Vendor {
  id              String         @id @default(cuid())
  name            String
  email           String         @unique
  phone           String?
  website         String?
  contactPerson   String?
  category        VendorCategory @default(APPROVED)
  status          VendorStatus   @default(ACTIVE)
  specialization  String[]       @default([])
  rating          Int?
  commissionRate  Float?
  notes           String?
  address         String?
  gstin           String?
  createdById     String
  createdBy       User           @relation("VendorCreatedBy", fields: [createdById], references: [id])
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  vendorJobs      VendorJob[]
  @@map("vendors")
}

model VendorJob {
  id         String   @id @default(cuid())
  vendorId   String
  vendor     Vendor   @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  jobId      String
  job        Job      @relation(fields: [jobId], references: [id], onDelete: Cascade)
  assignedAt DateTime @default(now())
  @@unique([vendorId, jobId])
  @@map("vendor_jobs")
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Vendors DTO
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/vendors/vendors.dto.ts', `
import { IsString, IsOptional, IsEnum, IsEmail, IsNumber, IsArray, Min, Max } from "class-validator";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { VendorCategory, VendorStatus } from "@prisma/client";

export class CreateVendorDto {
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactPerson?: string;
  @ApiPropertyOptional({ enum: VendorCategory }) @IsOptional() @IsEnum(VendorCategory) category?: VendorCategory;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) specialization?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) @Max(5) rating?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() commissionRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() gstin?: string;
}

export class UpdateVendorDto extends PartialType(CreateVendorDto) {
  @ApiPropertyOptional({ enum: VendorStatus }) @IsOptional() @IsEnum(VendorStatus) status?: VendorStatus;
}

export class AssignJobDto {
  @ApiProperty() @IsString() jobId: string;
}

export class VendorQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(VendorCategory) category?: VendorCategory;
  @IsOptional() @IsEnum(VendorStatus) status?: VendorStatus;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Vendors Service
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/vendors/vendors.service.ts', `
import { Injectable, NotFoundException, ConflictException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateVendorDto, UpdateVendorDto, AssignJobDto, VendorQueryDto } from "./vendors.dto";

@Injectable()
export class VendorsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateVendorDto, userId: string) {
    const existing = await this.prisma.vendor.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Vendor with this email already exists");
    return this.prisma.vendor.create({
      data: { ...dto, createdById: userId },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } }, _count: { select: { vendorJobs: true } } },
    });
  }

  async findAll(query: VendorQueryDto) {
    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.search) where.OR = [
      { name:          { contains: query.search, mode: "insensitive" } },
      { email:         { contains: query.search, mode: "insensitive" } },
      { contactPerson: { contains: query.search, mode: "insensitive" } },
    ];
    if (query.category) where.category = query.category;
    if (query.status)   where.status   = query.status;
    const [vendors, total] = await Promise.all([
      this.prisma.vendor.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        include: { createdBy: { select: { id: true, firstName: true, lastName: true } }, _count: { select: { vendorJobs: true } } },
      }),
      this.prisma.vendor.count({ where }),
    ]);
    return { data: vendors, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        vendorJobs: { include: { job: { select: { id: true, title: true, code: true, status: true, department: true, location: true } } }, orderBy: { assignedAt: "desc" } },
        _count: { select: { vendorJobs: true } },
      },
    });
    if (!vendor) throw new NotFoundException("Vendor not found");
    return vendor;
  }

  async update(id: string, dto: UpdateVendorDto) {
    await this.findOne(id);
    return this.prisma.vendor.update({
      where: { id }, data: dto,
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } }, _count: { select: { vendorJobs: true } } },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.vendor.delete({ where: { id } });
  }

  async assignJob(vendorId: string, dto: AssignJobDto) {
    await this.findOne(vendorId);
    const job = await this.prisma.job.findUnique({ where: { id: dto.jobId } });
    if (!job) throw new NotFoundException("Job not found");
    const existing = await this.prisma.vendorJob.findUnique({ where: { vendorId_jobId: { vendorId, jobId: dto.jobId } } });
    if (existing) throw new ConflictException("Job already assigned to this vendor");
    return this.prisma.vendorJob.create({
      data: { vendorId, jobId: dto.jobId },
      include: { job: { select: { id: true, title: true, code: true } } },
    });
  }

  async removeJob(vendorId: string, jobId: string) {
    return this.prisma.vendorJob.delete({ where: { vendorId_jobId: { vendorId, jobId } } });
  }

  async getStats() {
    const [total, active, preferred, blacklisted] = await Promise.all([
      this.prisma.vendor.count(),
      this.prisma.vendor.count({ where: { status: "ACTIVE" } }),
      this.prisma.vendor.count({ where: { category: "PREFERRED" } }),
      this.prisma.vendor.count({ where: { category: "BLACKLISTED" } }),
    ]);
    return { total, active, preferred, blacklisted };
  }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Vendors Controller
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/vendors/vendors.controller.ts', `
import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { VendorsService } from "./vendors.service";
import { CreateVendorDto, UpdateVendorDto, AssignJobDto, VendorQueryDto } from "./vendors.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles, GetUser } from "../../common/decorators/index";
import { Role } from "@prisma/client";

@ApiTags("Vendors")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("vendors")
export class VendorsController {
  constructor(private vendorsService: VendorsService) {}

  @Get("stats") getStats() { return this.vendorsService.getStats(); }
  @Get() findAll(@Query() query: VendorQueryDto) { return this.vendorsService.findAll(query); }
  @Get(":id") findOne(@Param("id") id: string) { return this.vendorsService.findOne(id); }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  create(@Body() dto: CreateVendorDto, @GetUser("id") userId: string) { return this.vendorsService.create(dto, userId); }

  @Put(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  update(@Param("id") id: string, @Body() dto: UpdateVendorDto) { return this.vendorsService.update(id, dto); }

  @Post(":id/jobs")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  assignJob(@Param("id") id: string, @Body() dto: AssignJobDto) { return this.vendorsService.assignJob(id, dto); }

  @Delete(":id/jobs/:jobId")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeJob(@Param("id") id: string, @Param("jobId") jobId: string) { return this.vendorsService.removeJob(id, jobId); }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string) { return this.vendorsService.remove(id); }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Vendors Module
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/vendors/vendors.module.ts', `
import { Module } from "@nestjs/common";
import { VendorsService } from "./vendors.service";
import { VendorsController } from "./vendors.controller";
@Module({ providers: [VendorsService], controllers: [VendorsController], exports: [VendorsService] })
export class VendorsModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Update App Module
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/app.module.ts', `
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { CandidatesModule } from "./modules/candidates/candidates.module";
import { VendorsModule } from "./modules/vendors/vendors.module";
import { PrismaModule } from "./prisma/prisma.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule, AuthModule, UsersModule, JobsModule, CandidatesModule, VendorsModule,
  ],
})
export class AppModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Vendors API
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/lib/vendors.api.ts', `
import api from "./api";

export type VendorCategory = "PREFERRED" | "APPROVED" | "BLACKLISTED";
export type VendorStatus   = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface Vendor {
  id: string; name: string; email: string; phone?: string; website?: string;
  contactPerson?: string; category: VendorCategory; status: VendorStatus;
  specialization: string[]; rating?: number; commissionRate?: number;
  notes?: string; address?: string; gstin?: string; createdAt: string;
  createdBy: { id: string; firstName: string; lastName: string };
  vendorJobs?: { id: string; assignedAt: string; job: { id: string; title: string; code: string; status: string; department: string; location: string } }[];
  _count?: { vendorJobs: number };
}

export interface VendorsResponse { data: Vendor[]; total: number; page: number; limit: number; totalPages: number; }
export interface VendorStats { total: number; active: number; preferred: number; blacklisted: number; }

export const vendorsApi = {
  getAll:    (q: any = {}) => api.get<VendorsResponse>("/vendors", { params: q }).then(r => r.data),
  getOne:    (id: string) => api.get<Vendor>(\`/vendors/\${id}\`).then(r => r.data),
  getStats:  () => api.get<VendorStats>("/vendors/stats").then(r => r.data),
  create:    (payload: any) => api.post<Vendor>("/vendors", payload).then(r => r.data),
  update:    (id: string, payload: any) => api.put<Vendor>(\`/vendors/\${id}\`, payload).then(r => r.data),
  delete:    (id: string) => api.delete(\`/vendors/\${id}\`).then(r => r.data),
  assignJob: (id: string, jobId: string) => api.post(\`/vendors/\${id}/jobs\`, { jobId }).then(r => r.data),
  removeJob: (id: string, jobId: string) => api.delete(\`/vendors/\${id}/jobs/\${jobId}\`).then(r => r.data),
};

export const CATEGORY_LABELS: Record<VendorCategory, string> = { PREFERRED: "Preferred", APPROVED: "Approved", BLACKLISTED: "Blacklisted" };
export const CATEGORY_COLORS: Record<VendorCategory, string> = { PREFERRED: "bg-green-100 text-green-700", APPROVED: "bg-blue-100 text-blue-700", BLACKLISTED: "bg-red-100 text-red-600" };
export const STATUS_COLORS:   Record<VendorStatus, string>   = { ACTIVE: "bg-green-100 text-green-700", INACTIVE: "bg-gray-100 text-gray-500", SUSPENDED: "bg-red-100 text-red-600" };
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Vendors List Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/vendors/VendorsPage.tsx', `
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Building2, Star, X } from "lucide-react";
import { vendorsApi, CATEGORY_LABELS, CATEGORY_COLORS, STATUS_COLORS, type VendorCategory } from "@/lib/vendors.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function VendorsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<VendorCategory | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["vendors", search, category, page],
    queryFn: () => vendorsApi.getAll({ search: search || undefined, category: category || undefined, page, limit: 15 }),
  });

  const { data: stats } = useQuery({ queryKey: ["vendorStats"], queryFn: vendorsApi.getStats });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vendorsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });

  const avatarColors = ["bg-indigo-500","bg-teal-500","bg-orange-500","bg-pink-500","bg-cyan-500"];
  const avatarBg = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Vendor Management</h2>
          <p className="text-sm text-gray-500 mt-0.5">{stats?.total ?? 0} total vendors</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate("/vendors/new")}>Add Vendor</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Vendors", value: stats?.total       ?? "—", color: "bg-blue-50   border-blue-200   text-blue-700"   },
          { label: "Active",        value: stats?.active      ?? "—", color: "bg-green-50  border-green-200  text-green-700"  },
          { label: "Preferred",     value: stats?.preferred   ?? "—", color: "bg-purple-50 border-purple-200 text-purple-700" },
          { label: "Blacklisted",   value: stats?.blacklisted ?? "—", color: "bg-red-50    border-red-200    text-red-600"    },
        ].map(s => (
          <div key={s.label} className={\`rounded-xl border p-4 \${s.color}\`}>
            <p className="text-xs font-medium opacity-70">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendors..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={category} onChange={e => { setCategory(e.target.value as any); setPage(1); }}
          className="px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">All Categories</option>
          <option value="PREFERRED">Preferred</option>
          <option value="APPROVED">Approved</option>
          <option value="BLACKLISTED">Blacklisted</option>
        </select>
      </div>

      {/* Vendor Cards */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-52" />)}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-20 text-center">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No vendors yet. Add your first vendor!</p>
          <Button size="sm" className="mt-4" onClick={() => navigate("/vendors/new")} leftIcon={<Plus className="w-3 h-3" />}>Add Vendor</Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {data?.data.map((vendor) => (
            <div key={vendor.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm cursor-pointer transition-all relative group"
              onClick={() => navigate(\`/vendors/\${vendor.id}\`)}>
              <button onClick={e => { e.stopPropagation(); if (confirm("Delete this vendor?")) deleteMutation.mutate(vendor.id); }}
                className="absolute top-3 right-3 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-300 hover:text-red-400">
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarBg(vendor.name))}>
                  {vendor.name[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{vendor.name}</p>
                  <p className="text-xs text-gray-400 truncate">{vendor.contactPerson || vendor.email}</p>
                </div>
              </div>

              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-gray-500 truncate">{vendor.email}</p>
                {vendor.phone && <p className="text-xs text-gray-400">{vendor.phone}</p>}
                {vendor.commissionRate && <p className="text-xs text-gray-400">Commission: {vendor.commissionRate}%</p>}
              </div>

              {vendor.specialization?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {vendor.specialization.slice(0, 2).map(s => <span key={s} className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full">{s}</span>)}
                  {vendor.specialization.length > 2 && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{vendor.specialization.length - 2}</span>}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                <div className="flex gap-1.5">
                  <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", CATEGORY_COLORS[vendor.category])}>{CATEGORY_LABELS[vendor.category]}</span>
                  <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", STATUS_COLORS[vendor.status])}>{vendor.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  {vendor.rating && <div className="flex items-center gap-0.5">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-3 h-3", i < vendor.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
                  <span className="text-xs text-gray-400">{vendor._count?.vendorJobs ?? 0} jobs</span>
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
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Prev</button>
            <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Vendor Form Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/vendors/VendorFormPage.tsx', `
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { vendorsApi } from "@/lib/vendors.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function VendorFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [specialization, setSpecialization] = useState<string[]>([]);
  const [specInput, setSpecInput] = useState("");

  const { data: vendor } = useQuery({ queryKey: ["vendor", id], queryFn: () => vendorsApi.getOne(id!), enabled: isEdit });
  const { register, handleSubmit, reset } = useForm({ defaultValues: { name:"", email:"", phone:"", website:"", contactPerson:"", category:"APPROVED", rating:"", commissionRate:"", notes:"", address:"", gstin:"" } });

  useEffect(() => {
    if (vendor) {
      reset({ name: vendor.name, email: vendor.email, phone: vendor.phone??"", website: vendor.website??"", contactPerson: vendor.contactPerson??"", category: vendor.category, rating: vendor.rating?.toString()??"", commissionRate: vendor.commissionRate?.toString()??"", notes: vendor.notes??"", address: vendor.address??"", gstin: vendor.gstin??"" });
      setSpecialization(vendor.specialization || []);
    }
  }, [vendor]);

  const addSpec = () => { const s = specInput.trim(); if (s && !specialization.includes(s)) setSpecialization(p => [...p, s]); setSpecInput(""); };

  const mutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data, specialization, rating: data.rating ? parseInt(data.rating) : undefined, commissionRate: data.commissionRate ? parseFloat(data.commissionRate) : undefined };
      return isEdit ? vendorsApi.update(id!, payload) : vendorsApi.create(payload);
    },
    onSuccess: (result: any) => { qc.invalidateQueries({ queryKey: ["vendors"] }); navigate(\`/vendors/\${result.id}\`); },
  });

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/vendors")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Vendors</button>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">{isEdit ? "Edit Vendor" : "Add New Vendor"}</h2>
      {mutation.isError && <div className="mb-5"><Alert variant="error">Something went wrong. Email may already be in use.</Alert></div>}

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="flex flex-col gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Input label="Agency / Vendor Name" required {...register("name")} placeholder="ABC Staffing Solutions" /></div>
            <Input label="Email" type="email" required {...register("email")} placeholder="contact@vendor.com" />
            <Input label="Phone" {...register("phone")} placeholder="+91 98765 43210" />
            <Input label="Contact Person" {...register("contactPerson")} placeholder="John Doe" />
            <Input label="Website" {...register("website")} placeholder="https://vendor.com" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Category</label>
              <select {...register("category")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                <option value="APPROVED">Approved</option>
                <option value="PREFERRED">Preferred</option>
                <option value="BLACKLISTED">Blacklisted</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Rating (1-5)</label>
              <select {...register("rating")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
                <option value="">Not rated</option>
                {[1,2,3,4,5].map(r => <option key={r} value={r}>{"⭐".repeat(r)} ({r})</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Commercial Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Commission Rate (%)" type="number" {...register("commissionRate")} placeholder="8.5" />
            <Input label="GSTIN" {...register("gstin")} placeholder="22AAAAA0000A1Z5" />
            <div className="col-span-2"><Input label="Address" {...register("address")} placeholder="123, Business Park, Hyderabad" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Specialization</h3>
          <div className="flex gap-2 mb-3">
            <input value={specInput} onChange={e => setSpecInput(e.target.value)} onKeyDown={e => e.key==="Enter"&&(e.preventDefault(),addSpec())} placeholder="e.g. React, Java, Data Science..." className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            <Button type="button" variant="secondary" onClick={addSpec}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {specialization.map(s => <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full">{s}<button type="button" onClick={() => setSpecialization(p => p.filter(x => x!==s))}><X className="w-3 h-3"/></button></span>)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Notes</h3>
          <textarea rows={3} {...register("notes")} placeholder="Internal notes about this vendor..." className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={mutation.isPending} size="lg">{isEdit ? "Save Changes" : "Add Vendor"}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/vendors")}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Vendor Detail Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/vendors/VendorDetailPage.tsx', `
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, Mail, Phone, Globe, Star, Plus, X, Building2 } from "lucide-react";
import { vendorsApi, CATEGORY_LABELS, CATEGORY_COLORS, STATUS_COLORS } from "@/lib/vendors.api";
import { jobsApi } from "@/lib/jobs.api";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showAssign, setShowAssign] = useState(false);
  const [selectedJob, setSelectedJob] = useState("");

  const { data: vendor, isLoading } = useQuery({ queryKey: ["vendor", id], queryFn: () => vendorsApi.getOne(id!) });
  const { data: jobs } = useQuery({ queryKey: ["jobs-open"], queryFn: () => jobsApi.getAll({ status: "OPEN", limit: 50 }), enabled: showAssign });

  const assignMutation = useMutation({
    mutationFn: () => vendorsApi.assignJob(id!, selectedJob),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vendor", id] }); setShowAssign(false); setSelectedJob(""); },
  });

  const removeJobMutation = useMutation({
    mutationFn: (jobId: string) => vendorsApi.removeJob(id!, jobId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendor", id] }),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!vendor) return <div className="text-center py-16 text-gray-400">Vendor not found.</div>;

  const avatarColors = ["bg-indigo-500","bg-teal-500","bg-orange-500","bg-pink-500","bg-cyan-500"];
  const avatarBg = avatarColors[vendor.name.charCodeAt(0) % avatarColors.length];

  return (
    <div className="max-w-5xl">
      <button onClick={() => navigate("/vendors")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Vendors</button>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <div className="flex items-start gap-5">
          <div className={cn("w-16 h-16 rounded-xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0", avatarBg)}>
            {vendor.name[0].toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-gray-900">{vendor.name}</h2>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", CATEGORY_COLORS[vendor.category])}>{CATEGORY_LABELS[vendor.category]}</span>
              <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", STATUS_COLORS[vendor.status])}>{vendor.status}</span>
            </div>
            {vendor.rating && <div className="flex items-center gap-0.5 mb-2">{[...Array(5)].map((_,i) => <Star key={i} className={cn("w-4 h-4", i < vendor.rating! ? "text-yellow-400 fill-yellow-400" : "text-gray-200")} />)}</div>}
            <div className="flex flex-wrap gap-4">
              {vendor.email    && <a href={\`mailto:\${vendor.email}\`}    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600"><Mail  className="w-4 h-4"/>{vendor.email}</a>}
              {vendor.phone    && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Phone  className="w-4 h-4"/>{vendor.phone}</span>}
              {vendor.website  && <a href={vendor.website} target="_blank" className="flex items-center gap-1.5 text-sm text-primary-600 hover:underline"><Globe  className="w-4 h-4"/>{vendor.website}</a>}
            </div>
            {vendor.specialization?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {vendor.specialization.map(s => <span key={s} className="text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Edit className="w-3.5 h-3.5"/>} onClick={() => navigate(\`/vendors/\${id}/edit\`)}>Edit</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Assigned Jobs */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Assigned Jobs ({vendor._count?.vendorJobs ?? 0})</h3>
            <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5"/>} onClick={() => setShowAssign(true)}>Assign Job</Button>
          </div>
          {!vendor.vendorJobs?.length ? (
            <div className="py-12 text-center"><Building2 className="w-8 h-8 text-gray-300 mx-auto mb-2" /><p className="text-sm text-gray-400">No jobs assigned yet.</p></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {vendor.vendorJobs.map(vj => (
                <div key={vj.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                  <div className="cursor-pointer" onClick={() => navigate(\`/jobs/\${vj.job.id}\`)}>
                    <p className="text-sm font-medium text-gray-800 hover:text-primary-600">{vj.job.title}</p>
                    <p className="text-xs text-gray-400">{vj.job.code} · {vj.job.department} · {vj.job.location}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={\`text-xs px-2 py-0.5 rounded-full \${vj.job.status==="OPEN"?"bg-green-100 text-green-700":"bg-gray-100 text-gray-600"}\`}>{vj.job.status}</span>
                    <button onClick={() => { if(confirm("Remove this job?")) removeJobMutation.mutate(vj.job.id); }} className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400"><X className="w-3.5 h-3.5"/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details Sidebar */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Details</h3>
            {[
              { label: "Contact Person", value: vendor.contactPerson || "—" },
              { label: "Commission",     value: vendor.commissionRate ? \`\${vendor.commissionRate}%\` : "—" },
              { label: "GSTIN",          value: vendor.gstin || "—" },
              { label: "Address",        value: vendor.address || "—" },
              { label: "Added by",       value: \`\${vendor.createdBy.firstName} \${vendor.createdBy.lastName}\` },
              { label: "Added on",       value: new Date(vendor.createdAt).toLocaleDateString("en-IN") },
            ].map(({label, value}) => (
              <div key={label} className="flex flex-col mb-3 last:mb-0">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {vendor.notes && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Notes</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{vendor.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Assign Job Modal */}
      {showAssign && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Assign a Job</h3>
            <p className="text-sm text-gray-500 mb-5">Select an open job for <strong>{vendor.name}</strong></p>
            <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-5 bg-white">
              <option value="">Select a job...</option>
              {jobs?.data.map((j: any) => <option key={j.id} value={j.id}>{j.title} ({j.code})</option>)}
            </select>
            <div className="flex gap-3">
              <Button className="flex-1" disabled={!selectedJob} loading={assignMutation.isPending} onClick={() => assignMutation.mutate()}>Assign</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowAssign(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Update App.tsx with vendor routes
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/App.tsx', `
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import CandidatesPage from "@/pages/candidates/CandidatesPage";
import CandidateFormPage from "@/pages/candidates/CandidateFormPage";
import CandidateDetailPage from "@/pages/candidates/CandidateDetailPage";
import JobsPage from "@/pages/jobs/JobsPage";
import JobFormPage from "@/pages/jobs/JobFormPage";
import JobDetailPage from "@/pages/jobs/JobDetailPage";
import UsersPage from "@/pages/users/UsersPage";
import VendorsPage from "@/pages/vendors/VendorsPage";
import VendorFormPage from "@/pages/vendors/VendorFormPage";
import VendorDetailPage from "@/pages/vendors/VendorDetailPage";

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const Placeholder = ({ name }: { name: string }) => <div className="flex items-center justify-center h-64 rounded-xl bg-white border border-gray-200"><p className="text-gray-400 text-sm">{name} — coming soon</p></div>;
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });
const Loader = () => <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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
                <Route path="/vendors"               element={<VendorsPage />} />
                <Route path="/vendors/new"           element={<VendorFormPage />} />
                <Route path="/vendors/:id"           element={<VendorDetailPage />} />
                <Route path="/vendors/:id/edit"      element={<VendorFormPage />} />
                <Route path="/resume-checker"        element={<Placeholder name="Resume Checker" />} />
                <Route path="/analytics"             element={<Placeholder name="Analytics" />} />
                <Route path="/settings"              element={<Placeholder name="Settings" />} />
                <Route element={<ProtectedRoute allowedRoles={["SUPER_ADMIN", "HR_ADMIN"]} />}>
                  <Route path="/users" element={<UsersPage />} />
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
`.trim());

console.log('');
console.log('✅ Vendors Module created successfully!');
console.log('');
console.log('Files created:');
console.log('   backend/prisma/schema.prisma (updated with Vendor models)');
console.log('   backend/src/modules/vendors/vendors.dto.ts');
console.log('   backend/src/modules/vendors/vendors.service.ts');
console.log('   backend/src/modules/vendors/vendors.controller.ts');
console.log('   backend/src/modules/vendors/vendors.module.ts');
console.log('   backend/src/app.module.ts (updated)');
console.log('   frontend/src/lib/vendors.api.ts');
console.log('   frontend/src/pages/vendors/VendorsPage.tsx');
console.log('   frontend/src/pages/vendors/VendorFormPage.tsx');
console.log('   frontend/src/pages/vendors/VendorDetailPage.tsx');
console.log('   frontend/src/App.tsx (updated)');
console.log('');
console.log('Next steps:');
console.log('   1. Stop backend (Ctrl+C)');
console.log('   2. cd backend');
console.log('   3. npx prisma migrate dev --name add_vendors');
console.log('   4. npm run start:dev');
console.log('   5. Open http://localhost:5173/vendors');
