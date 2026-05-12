import { Injectable, NotFoundException, ConflictException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateUserDto, UpdateUserDto, UsersQueryDto } from "./users.dto";
import { Role } from "@prisma/client";
import * as argon2 from "argon2";
import { randomBytes } from "crypto";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: UsersQueryDto) {
    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.search) where.OR = [
      { firstName: { contains: query.search, mode: "insensitive" } },
      { lastName:  { contains: query.search, mode: "insensitive" } },
      { email:     { contains: query.search, mode: "insensitive" } },
    ];
    if (query.role)   where.role   = query.role;
    if (query.status) where.status = query.status;
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        select: { id:true, email:true, firstName:true, lastName:true, role:true, status:true, department:true, avatarUrl:true, lastLoginAt:true, createdAt:true, mfaEnabled:true },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data: users, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id:true, email:true, firstName:true, lastName:true, role:true, status:true, department:true, avatarUrl:true, lastLoginAt:true, lastLoginIp:true, createdAt:true, mfaEnabled:true,
        activityLogs: { orderBy: { createdAt: "desc" }, take: 20, select: { id:true, action:true, entity:true, ipAddress:true, createdAt:true } },
      },
    });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  async create(dto: CreateUserDto, createdById: string) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Email already in use");
    const inviteToken = randomBytes(32).toString("hex");
    const inviteExpiry = new Date(Date.now() + 1000 * 60 * 60 * 48);
    const passwordHash = dto.password ? await argon2.hash(dto.password) : await argon2.hash(randomBytes(16).toString("hex"));
    const user = await this.prisma.user.create({
      data: { email: dto.email, firstName: dto.firstName, lastName: dto.lastName, role: dto.role || Role.RECRUITER, department: dto.department, passwordHash, inviteToken, inviteExpiry, status: "INVITED", createdById },
      select: { id:true, email:true, firstName:true, lastName:true, role:true, status:true, department:true, createdAt:true },
    });
    console.log(`[DEV] Invite link for ${dto.email}: /accept-invite?token=${inviteToken}`);
    return user;
  }

  async update(id: string, dto: UpdateUserDto, requesterId: string, requesterRole: Role) {
    const user = await this.findOne(id);
    if (id === requesterId && dto.role && dto.role !== user.role) throw new ForbiddenException("You cannot change your own role");
    return this.prisma.user.update({
      where: { id }, data: dto,
      select: { id:true, email:true, firstName:true, lastName:true, role:true, status:true, department:true },
    });
  }

  async deactivate(id: string, requesterId: string) {
    if (id === requesterId) throw new ForbiddenException("You cannot deactivate your own account");
    await this.findOne(id);
    return this.prisma.user.update({ where: { id }, data: { status: "INACTIVE", refreshToken: null }, select: { id:true, status:true } });
  }

  async activate(id: string) {
    await this.findOne(id);
    return this.prisma.user.update({ where: { id }, data: { status: "ACTIVE" }, select: { id:true, status:true } });
  }

  async remove(id: string, requesterId: string) {
    if (id === requesterId) throw new ForbiddenException("You cannot delete your own account");
    await this.findOne(id);
    return this.prisma.user.delete({ where: { id } });
  }

  async getStats() {
    const [total, active, inactive, invited, byRole] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: "ACTIVE" } }),
      this.prisma.user.count({ where: { status: "INACTIVE" } }),
      this.prisma.user.count({ where: { status: "INVITED" } }),
      this.prisma.user.groupBy({ by: ["role"], _count: { role: true } }),
    ]);
    return { total, active, inactive, invited, byRole };
  }
}