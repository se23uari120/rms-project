const fs = require('fs');
const path = require('path');

// Create directories
['backend/src/modules/users', 'frontend/src/pages/users'].forEach(d => fs.mkdirSync(d, { recursive: true }));

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Users DTO
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/users/users.dto.ts', `
import { IsString, IsOptional, IsEnum, IsEmail } from "class-validator";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Role, UserStatus } from "@prisma/client";

export class CreateUserDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiPropertyOptional({ enum: Role }) @IsOptional() @IsEnum(Role) role?: Role;
  @ApiPropertyOptional() @IsOptional() @IsString() department?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() password?: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional() @IsOptional() @IsString() firstName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastName?: string;
  @ApiPropertyOptional({ enum: Role }) @IsOptional() @IsEnum(Role) role?: Role;
  @ApiPropertyOptional({ enum: UserStatus }) @IsOptional() @IsEnum(UserStatus) status?: UserStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() department?: string;
}

export class UsersQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsEnum(UserStatus) status?: UserStatus;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Users Service
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/users/users.service.ts', `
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
    console.log(\`[DEV] Invite link for \${dto.email}: /accept-invite?token=\${inviteToken}\`);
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
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Users Controller
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/users/users.controller.ts', `
import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { CreateUserDto, UpdateUserDto, UsersQueryDto } from "./users.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles, GetUser } from "../../common/decorators/index";
import { Role } from "@prisma/client";

@ApiTags("Users")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("users")
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get("stats")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  getStats() { return this.usersService.getStats(); }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  findAll(@Query() query: UsersQueryDto) { return this.usersService.findAll(query); }

  @Get(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  findOne(@Param("id") id: string) { return this.usersService.findOne(id); }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  create(@Body() dto: CreateUserDto, @GetUser("id") userId: string) { return this.usersService.create(dto, userId); }

  @Put(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  update(@Param("id") id: string, @Body() dto: UpdateUserDto, @GetUser("id") userId: string, @GetUser("role") role: Role) { return this.usersService.update(id, dto, userId, role); }

  @Patch(":id/deactivate")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  deactivate(@Param("id") id: string, @GetUser("id") userId: string) { return this.usersService.deactivate(id, userId); }

  @Patch(":id/activate")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  activate(@Param("id") id: string) { return this.usersService.activate(id); }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string, @GetUser("id") userId: string) { return this.usersService.remove(id, userId); }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Users Module (update existing)
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/users/users.module.ts', `
import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
@Module({ providers: [UsersService], controllers: [UsersController], exports: [UsersService] })
export class UsersModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Users API
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/lib/users.api.ts', `
import api from "./api";
import type { Role, User } from "@/types/auth";

export type UserStatus = "ACTIVE" | "INACTIVE" | "INVITED" | "SUSPENDED";
export interface UsersResponse { data: User[]; total: number; page: number; limit: number; totalPages: number; }
export interface UserStats { total: number; active: number; inactive: number; invited: number; byRole: { role: Role; _count: { role: number } }[]; }
export interface CreateUserPayload { email: string; firstName: string; lastName: string; role?: Role; department?: string; password?: string; }
export interface UpdateUserPayload { firstName?: string; lastName?: string; role?: Role; status?: UserStatus; department?: string; }

export const usersApi = {
  getAll:     (q: any = {}) => api.get<UsersResponse>("/users", { params: q }).then(r => r.data),
  getOne:     (id: string) => api.get<User>(\`/users/\${id}\`).then(r => r.data),
  getStats:   () => api.get<UserStats>("/users/stats").then(r => r.data),
  create:     (payload: CreateUserPayload) => api.post<User>("/users", payload).then(r => r.data),
  update:     (id: string, payload: UpdateUserPayload) => api.put<User>(\`/users/\${id}\`, payload).then(r => r.data),
  deactivate: (id: string) => api.patch(\`/users/\${id}/deactivate\`).then(r => r.data),
  activate:   (id: string) => api.patch(\`/users/\${id}/activate\`).then(r => r.data),
  delete:     (id: string) => api.delete(\`/users/\${id}\`).then(r => r.data),
};

export const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    "bg-green-100 text-green-700",
  INACTIVE:  "bg-red-100 text-red-600",
  INVITED:   "bg-yellow-100 text-yellow-700",
  SUSPENDED: "bg-gray-100 text-gray-500",
};
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Users Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/users/UsersPage.tsx', `
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, UserCheck, UserX, Trash2, Edit, Shield } from "lucide-react";
import { usersApi, STATUS_COLORS } from "@/lib/users.api";
import { ROLE_LABELS, ROLE_COLORS } from "@/types/auth";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import UserFormModal from "./UserFormModal";

export default function UsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["users", search, page],
    queryFn: () => usersApi.getAll({ search: search || undefined, page, limit: 15 }),
  });

  const { data: stats } = useQuery({ queryKey: ["userStats"], queryFn: usersApi.getStats });

  const deactivateMutation = useMutation({ mutationFn: (id: string) => usersApi.deactivate(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
  const activateMutation   = useMutation({ mutationFn: (id: string) => usersApi.activate(id),   onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
  const deleteMutation     = useMutation({ mutationFn: (id: string) => usersApi.delete(id),     onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });

  const avatarColors = ["bg-blue-500","bg-purple-500","bg-green-500","bg-orange-500","bg-pink-500","bg-teal-500"];
  const avatarBg = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">User Administration</h2>
          <p className="text-sm text-gray-500 mt-0.5">{stats?.total ?? 0} total users</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => { setEditUser(null); setShowModal(true); }}>Invite User</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Users",   value: stats?.total   ?? "—", color: "bg-blue-50   border-blue-200   text-blue-700"   },
          { label: "Active",        value: stats?.active  ?? "—", color: "bg-green-50  border-green-200  text-green-700"  },
          { label: "Invited",       value: stats?.invited ?? "—", color: "bg-yellow-50 border-yellow-200 text-yellow-700" },
          { label: "Inactive",      value: stats?.inactive?? "—", color: "bg-red-50    border-red-200    text-red-600"    },
        ].map(s => (
          <div key={s.label} className={\`rounded-xl border p-4 \${s.color}\`}>
            <p className="text-xs font-medium opacity-70">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search users..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {["User", "Role", "Department", "Status", "Last Login", "Actions"].map(h => (
                <th key={h} className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-5 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {[...Array(6)].map((_, j) => <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse w-24" /></td>)}
                </tr>
              ))
            ) : data?.data.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-16 text-center">
                <Shield className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">No users found.</p>
              </td></tr>
            ) : data?.data.map((user: any) => (
              <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0", avatarBg(user.firstName))}>
                      {user.firstName[0]}{user.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", ROLE_COLORS[user.role as keyof typeof ROLE_COLORS])}>
                    {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-gray-600">{user.department || "—"}</td>
                <td className="px-5 py-4">
                  <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", STATUS_COLORS[user.status])}>
                    {user.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs text-gray-400">
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString("en-IN") : "Never"}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditUser(user); setShowModal(true); }} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600" title="Edit">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {user.status === "ACTIVE" ? (
                      <button onClick={() => deactivateMutation.mutate(user.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Deactivate">
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button onClick={() => activateMutation.mutate(user.id)} className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600" title="Activate">
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={() => { if (confirm("Delete this user permanently?")) deleteMutation.mutate(user.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Page {page} of {data.totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Prev</button>
              <button disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {showModal && <UserFormModal user={editUser} onClose={() => setShowModal(false)} />}
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — User Form Modal
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/users/UserFormModal.tsx', `
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { usersApi } from "@/lib/users.api";
import { ROLE_LABELS } from "@/types/auth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const ALL_ROLES = ["SUPER_ADMIN","HR_ADMIN","RECRUITER","HIRING_MANAGER","INTERVIEWER","VENDOR","READ_ONLY"];

export default function UserFormModal({ user, onClose }: { user?: any; onClose: () => void }) {
  const isEdit = !!user;
  const qc = useQueryClient();

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      firstName:  user?.firstName  || "",
      lastName:   user?.lastName   || "",
      email:      user?.email      || "",
      role:       user?.role       || "RECRUITER",
      department: user?.department || "",
      password:   "",
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) => isEdit
      ? usersApi.update(user.id, { firstName: data.firstName, lastName: data.lastName, role: data.role, department: data.department })
      : usersApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); qc.invalidateQueries({ queryKey: ["userStats"] }); onClose(); },
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900">{isEdit ? "Edit User" : "Invite New User"}</h3>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
        </div>

        {mutation.isError && <div className="mb-4"><Alert variant="error">Something went wrong. Email may already be in use.</Alert></div>}

        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" required {...register("firstName")} placeholder="Jane" />
            <Input label="Last Name"  required {...register("lastName")}  placeholder="Smith" />
          </div>
          {!isEdit && <Input label="Email" type="email" required {...register("email")} placeholder="jane@company.com" />}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Role</label>
            <select {...register("role")} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
              {ALL_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r as keyof typeof ROLE_LABELS]}</option>)}
            </select>
          </div>
          <Input label="Department" {...register("department")} placeholder="Engineering" />
          {!isEdit && <Input label="Temporary Password" type="password" {...register("password")} placeholder="Leave blank to auto-generate" hint="User will be prompted to change on first login" />}

          <div className="flex gap-3 mt-2">
            <Button type="submit" loading={mutation.isPending} className="flex-1">{isEdit ? "Save Changes" : "Send Invite"}</Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Update App.tsx with users route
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
                <Route path="/dashboard"           element={<DashboardPage />} />
                <Route path="/jobs"                element={<JobsPage />} />
                <Route path="/jobs/new"            element={<JobFormPage />} />
                <Route path="/jobs/:id"            element={<JobDetailPage />} />
                <Route path="/jobs/:id/edit"       element={<JobFormPage />} />
                <Route path="/candidates"          element={<CandidatesPage />} />
                <Route path="/candidates/new"      element={<CandidateFormPage />} />
                <Route path="/candidates/:id"      element={<CandidateDetailPage />} />
                <Route path="/candidates/:id/edit" element={<CandidateFormPage />} />
                <Route path="/vendors"             element={<Placeholder name="Vendors" />} />
                <Route path="/resume-checker"      element={<Placeholder name="Resume Checker" />} />
                <Route path="/analytics"           element={<Placeholder name="Analytics" />} />
                <Route path="/settings"            element={<Placeholder name="Settings" />} />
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
console.log('✅ Users Module created successfully!');
console.log('');
console.log('Files created:');
console.log('   backend/src/modules/users/users.dto.ts');
console.log('   backend/src/modules/users/users.service.ts');
console.log('   backend/src/modules/users/users.controller.ts');
console.log('   backend/src/modules/users/users.module.ts');
console.log('   frontend/src/lib/users.api.ts');
console.log('   frontend/src/pages/users/UsersPage.tsx');
console.log('   frontend/src/pages/users/UserFormModal.tsx');
console.log('   frontend/src/App.tsx (updated)');
console.log('');
console.log('Now run:');
console.log('   1. Stop backend (Ctrl+C)');
console.log('   2. cd backend && npm run start:dev');
console.log('   3. Open http://localhost:5173/users');
console.log('');
console.log('Login as admin@rms.com to see Users page (Super Admin only)');
