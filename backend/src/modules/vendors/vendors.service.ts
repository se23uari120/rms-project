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