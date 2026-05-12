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
