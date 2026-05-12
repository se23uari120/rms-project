# RMS Project Setup Script
# Run this from C:\Users\srinivasan\rms-project
# Command: powershell -ExecutionPolicy Bypass -File setup.ps1

Write-Host "Creating RMS project structure..." -ForegroundColor Cyan

# ── Create all directories ────────────────────────────────────────────────────
$dirs = @(
    "backend\src\modules\auth\dto",
    "backend\src\modules\auth\strategies",
    "backend\src\modules\users",
    "backend\src\modules\jobs",
    "backend\src\modules\candidates",
    "backend\src\modules\vendors",
    "backend\src\modules\analytics",
    "backend\src\common\guards",
    "backend\src\common\decorators",
    "backend\src\prisma",
    "backend\prisma",
    "frontend\src\pages\auth",
    "frontend\src\pages\dashboard",
    "frontend\src\components\ui",
    "frontend\src\components\layout",
    "frontend\src\store",
    "frontend\src\lib",
    "frontend\src\types"
)
foreach ($d in $dirs) {
    New-Item -ItemType Directory -Force -Path $d | Out-Null
}
Write-Host "  Directories created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# ROOT FILES
# ══════════════════════════════════════════════════════════════════════════════
Set-Content "package.json" @'
{
  "name": "rms-monorepo",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\"",
    "dev:backend": "cd backend && npm run start:dev",
    "dev:frontend": "cd frontend && npm run dev",
    "install:all": "npm install && cd backend && npm install && cd ../frontend && npm install",
    "db:migrate": "cd backend && npx prisma migrate dev",
    "db:seed": "cd backend && npx prisma db seed",
    "db:studio": "cd backend && npx prisma studio"
  },
  "devDependencies": {
    "concurrently": "^8.2.0"
  }
}
'@

Set-Content "docker-compose.yml" @'
version: '3.9'
services:
  postgres:
    image: postgres:16-alpine
    container_name: rms_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: rms_db
      POSTGRES_USER: rms_user
      POSTGRES_PASSWORD: rms_password
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    container_name: rms_redis
    restart: unless-stopped
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data
volumes:
  postgres_data:
  redis_data:
'@

Write-Host "  Root files created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# BACKEND FILES
# ══════════════════════════════════════════════════════════════════════════════

Set-Content "backend\package.json" @'
{
  "name": "rms-backend",
  "version": "1.0.0",
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "db:migrate": "prisma migrate dev",
    "db:generate": "prisma generate",
    "db:seed": "ts-node prisma/seed.ts",
    "db:studio": "prisma studio"
  },
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "@nestjs/platform-express": "^10.3.0",
    "@nestjs/config": "^3.1.1",
    "@nestjs/swagger": "^7.3.0",
    "@nestjs/throttler": "^5.1.1",
    "@prisma/client": "^5.9.0",
    "argon2": "^0.31.2",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "cookie-parser": "^1.4.6",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "passport-local": "^1.0.0",
    "reflect-metadata": "^0.1.13",
    "rxjs": "^7.8.1",
    "ioredis": "^5.3.2"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/schematics": "^10.1.0",
    "@types/cookie-parser": "^1.4.7",
    "@types/express": "^4.17.21",
    "@types/node": "^20.11.5",
    "@types/passport-jwt": "^4.0.1",
    "@types/passport-local": "^1.0.38",
    "prisma": "^5.9.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.3.3"
  }
}
'@

Set-Content "backend\tsconfig.json" @'
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": false,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "forceConsistentCasingInFileNames": false,
    "noFallthroughCasesInSwitch": false
  }
}
'@

Set-Content "backend\.env" @'
DATABASE_URL="postgresql://rms_user:rms_password@localhost:5432/rms_db"
REDIS_URL="redis://localhost:6379"
JWT_ACCESS_SECRET="rms-access-secret-change-in-production"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="rms-refresh-secret-change-in-production"
JWT_REFRESH_EXPIRES_IN="7d"
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:5173"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
EMAIL_FROM="RMS System <noreply@rms.com>"
'@

Write-Host "  Backend config files created" -ForegroundColor Green

# ── Prisma schema ─────────────────────────────────────────────────────────────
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
model User {
  id                  String      @id @default(cuid())
  email               String      @unique
  passwordHash        String?
  firstName           String
  lastName            String
  role                Role        @default(RECRUITER)
  status              UserStatus  @default(INVITED)
  department          String?
  avatarUrl           String?
  mfaEnabled          Boolean     @default(false)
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
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt
  createdById         String?
  createdBy           User?       @relation("CreatedByUser", fields: [createdById], references: [id])
  createdUsers        User[]      @relation("CreatedByUser")
  activityLogs        ActivityLog[]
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
'@

# ── Prisma seed ───────────────────────────────────────────────────────────────
Set-Content "backend\prisma\seed.ts" @'
import { PrismaClient, Role, UserStatus } from "@prisma/client";
import * as argon2 from "argon2";
const prisma = new PrismaClient();
async function main() {
  console.log("Seeding database...");
  const passwordHash = await argon2.hash("Admin@1234");
  await prisma.user.upsert({
    where: { email: "admin@rms.com" },
    update: {},
    create: { email: "admin@rms.com", passwordHash, firstName: "Super", lastName: "Admin", role: Role.SUPER_ADMIN, status: UserStatus.ACTIVE },
  });
  await prisma.user.upsert({
    where: { email: "recruiter@rms.com" },
    update: {},
    create: { email: "recruiter@rms.com", passwordHash, firstName: "Jane", lastName: "Recruiter", role: Role.RECRUITER, status: UserStatus.ACTIVE, department: "Talent Acquisition" },
  });
  await prisma.user.upsert({
    where: { email: "manager@rms.com" },
    update: {},
    create: { email: "manager@rms.com", passwordHash, firstName: "John", lastName: "Manager", role: Role.HIRING_MANAGER, status: UserStatus.ACTIVE, department: "Engineering" },
  });
  console.log("Done! Users: admin@rms.com | recruiter@rms.com | manager@rms.com");
  console.log("Password for all: Admin@1234");
}
main().catch(console.error).finally(() => prisma.$disconnect());
'@

Write-Host "  Prisma files created" -ForegroundColor Green

# ── Backend src files ─────────────────────────────────────────────────────────
Set-Content "backend\src\main.ts" @'
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import * as cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.enableCors({ origin: process.env.FRONTEND_URL || "http://localhost:5173", credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  const config = new DocumentBuilder().setTitle("RMS API").setDescription("Recruitment Management System REST API").setVersion("1.0").addBearerAuth().build();
  SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, config));
  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`RMS Backend running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}
bootstrap();
'@

Set-Content "backend\src\app.module.ts" @'
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { PrismaModule } from "./prisma/prisma.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
  ],
})
export class AppModule {}
'@

Set-Content "backend\src\prisma\prisma.service.ts" @'
import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
'@

Set-Content "backend\src\prisma\prisma.module.ts" @'
import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";
@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
'@

Set-Content "backend\src\common\guards\jwt-auth.guard.ts" @'
import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
@Injectable()
export class JwtRefreshGuard extends AuthGuard("jwt-refresh") {}
'@

Set-Content "backend\src\common\guards\roles.guard.ts" @'
import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Role } from "@prisma/client";
import { ROLES_KEY } from "../decorators/index";
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.role);
  }
}
'@

Set-Content "backend\src\common\decorators\index.ts" @'
import { SetMetadata, createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Role } from "@prisma/client";
export const ROLES_KEY = "roles";
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const GetUser = createParamDecorator((data: string | undefined, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return data ? request.user?.[data] : request.user;
});
export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
'@

Set-Content "backend\src\modules\auth\dto\auth.dto.ts" @'
import { IsEmail, IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
export class LoginDto {
  @ApiProperty({ example: "admin@rms.com" }) @IsEmail() email: string;
  @ApiProperty({ example: "Admin@1234" }) @IsString() @MinLength(6) password: string;
}
export class RegisterDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) password: string;
}
export class RefreshTokenDto {
  @IsString() refreshToken: string;
}
export class ForgotPasswordDto {
  @ApiProperty() @IsEmail() email: string;
}
export class ResetPasswordDto {
  @ApiProperty() @IsString() token: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) newPassword: string;
}
export class ChangePasswordDto {
  @ApiProperty() @IsString() currentPassword: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) newPassword: string;
}
'@

Set-Content "backend\src\modules\auth\strategies\jwt.strategy.ts" @'
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../../prisma/prisma.service";
export interface JwtPayload { sub: string; email: string; role: string; }
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({ jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), ignoreExpiration: false, secretOrKey: config.get<string>("JWT_ACCESS_SECRET") });
  }
  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, role: true, status: true, firstName: true, lastName: true } });
    if (!user || user.status !== "ACTIVE") throw new UnauthorizedException("Access denied");
    return user;
  }
}
'@

Set-Content "backend\src\modules\auth\strategies\jwt-refresh.strategy.ts" @'
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { PrismaService } from "../../../prisma/prisma.service";
import * as argon2 from "argon2";
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, "jwt-refresh") {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({ jwtFromRequest: ExtractJwt.fromBodyField("refreshToken"), ignoreExpiration: false, secretOrKey: config.get<string>("JWT_REFRESH_SECRET"), passReqToCallback: true });
  }
  async validate(req: Request, payload: { sub: string; email: string }) {
    const { refreshToken } = req.body;
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.refreshToken) throw new UnauthorizedException();
    const matches = await argon2.verify(user.refreshToken, refreshToken);
    if (!matches) throw new UnauthorizedException("Invalid refresh token");
    return user;
  }
}
'@

Set-Content "backend\src\modules\auth\auth.service.ts" @'
import { Injectable, UnauthorizedException, ForbiddenException, NotFoundException, BadRequestException, ConflictException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import * as argon2 from "argon2";
import { randomBytes } from "crypto";
import { LoginDto, RegisterDto, ForgotPasswordDto, ResetPasswordDto, ChangePasswordDto } from "./dto/auth.dto";
@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwtService: JwtService, private config: ConfigService) {}
  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Email already in use");
    const passwordHash = await argon2.hash(dto.password);
    return this.prisma.user.create({ data: { email: dto.email, passwordHash, firstName: dto.firstName, lastName: dto.lastName, status: "ACTIVE" }, select: { id: true, email: true, firstName: true, lastName: true, role: true } });
  }
  async login(dto: LoginDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException("Invalid credentials");
    if (user.status === "INACTIVE" || user.status === "SUSPENDED") throw new ForbiddenException("Account is not active. Contact your administrator.");
    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) throw new UnauthorizedException("Invalid credentials");
    const tokens = await this._generateTokens(user.id, user.email, user.role);
    await this.prisma.user.update({ where: { id: user.id }, data: { refreshToken: await argon2.hash(tokens.refreshToken), lastLoginAt: new Date(), lastLoginIp: ipAddress } });
    await this.prisma.activityLog.create({ data: { userId: user.id, action: "LOGIN", ipAddress } });
    return { user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, status: user.status, avatarUrl: user.avatarUrl }, ...tokens };
  }
  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.refreshToken) throw new ForbiddenException("Access denied");
    const matches = await argon2.verify(user.refreshToken, refreshToken);
    if (!matches) throw new ForbiddenException("Access denied");
    const tokens = await this._generateTokens(user.id, user.email, user.role);
    await this.prisma.user.update({ where: { id: user.id }, data: { refreshToken: await argon2.hash(tokens.refreshToken) } });
    return tokens;
  }
  async logout(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { refreshToken: null } });
    await this.prisma.activityLog.create({ data: { userId, action: "LOGOUT" } });
    return { message: "Logged out successfully" };
  }
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) return { message: "If that email exists, a reset link has been sent." };
    const token = randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 1000 * 60 * 60);
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordResetToken: token, passwordResetExpiry: expiry } });
    console.log(`[DEV] Password reset token for ${user.email}: ${token}`);
    return { message: "If that email exists, a reset link has been sent." };
  }
  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({ where: { passwordResetToken: dto.token, passwordResetExpiry: { gt: new Date() } } });
    if (!user) throw new BadRequestException("Invalid or expired reset token");
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash, passwordResetToken: null, passwordResetExpiry: null, refreshToken: null, status: "ACTIVE" } });
    return { message: "Password reset successfully. Please log in." };
  }
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.passwordHash) throw new NotFoundException("User not found");
    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) throw new BadRequestException("Current password is incorrect");
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash, refreshToken: null } });
    return { message: "Password changed successfully. Please log in again." };
  }
  async getProfile(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true, department: true, avatarUrl: true, mfaEnabled: true, lastLoginAt: true, createdAt: true } });
  }
  private async _generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, { secret: this.config.get("JWT_ACCESS_SECRET"), expiresIn: this.config.get("JWT_ACCESS_EXPIRES_IN", "15m") }),
      this.jwtService.signAsync(payload, { secret: this.config.get("JWT_REFRESH_SECRET"), expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN", "7d") }),
    ]);
    return { accessToken, refreshToken };
  }
}
'@

Set-Content "backend\src\modules\auth\auth.controller.ts" @'
import { Controller, Post, Get, Body, UseGuards, Req, HttpCode, HttpStatus, Ip } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { GetUser } from "../../common/decorators/index";
import { LoginDto, RegisterDto, ForgotPasswordDto, ResetPasswordDto, ChangePasswordDto, RefreshTokenDto } from "./dto/auth.dto";
@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}
  @Post("register") register(@Body() dto: RegisterDto) { return this.authService.register(dto); }
  @Post("login") @UseGuards(ThrottlerGuard) @HttpCode(HttpStatus.OK) login(@Body() dto: LoginDto, @Ip() ip: string) { return this.authService.login(dto, ip); }
  @Post("refresh") @HttpCode(HttpStatus.OK) refresh(@Body() dto: RefreshTokenDto, @Req() req: any) { return this.authService.refreshTokens(req.user?.id, dto.refreshToken); }
  @Post("logout") @UseGuards(JwtAuthGuard) @ApiBearerAuth() @HttpCode(HttpStatus.OK) logout(@GetUser("id") userId: string) { return this.authService.logout(userId); }
  @Get("me") @UseGuards(JwtAuthGuard) @ApiBearerAuth() getProfile(@GetUser("id") userId: string) { return this.authService.getProfile(userId); }
  @Post("forgot-password") @UseGuards(ThrottlerGuard) @HttpCode(HttpStatus.OK) forgotPassword(@Body() dto: ForgotPasswordDto) { return this.authService.forgotPassword(dto); }
  @Post("reset-password") @HttpCode(HttpStatus.OK) resetPassword(@Body() dto: ResetPasswordDto) { return this.authService.resetPassword(dto); }
  @Post("change-password") @UseGuards(JwtAuthGuard) @ApiBearerAuth() @HttpCode(HttpStatus.OK) changePassword(@GetUser("id") userId: string, @Body() dto: ChangePasswordDto) { return this.authService.changePassword(userId, dto); }
}
'@

Set-Content "backend\src\modules\auth\auth.module.ts" @'
import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { JwtRefreshStrategy } from "./strategies/jwt-refresh.strategy";
@Module({
  imports: [PassportModule.register({ defaultStrategy: "jwt" }), JwtModule.register({})],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
'@

Set-Content "backend\src\modules\users\users.module.ts" @'
import { Module } from "@nestjs/common";
@Module({})
export class UsersModule {}
'@

Write-Host "  Backend src files created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# FRONTEND FILES
# ══════════════════════════════════════════════════════════════════════════════

Set-Content "frontend\package.json" @'
{
  "name": "rms-frontend",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0",
    "axios": "^1.6.7",
    "@tanstack/react-query": "^5.18.0",
    "react-hook-form": "^7.50.1",
    "@hookform/resolvers": "^3.3.4",
    "zod": "^3.22.4",
    "zustand": "^4.5.0",
    "lucide-react": "^0.316.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.1"
  },
  "devDependencies": {
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.11"
  }
}
'@

Set-Content "frontend\tsconfig.json" @'
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
'@

Set-Content "frontend\vite.config.ts" @'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: { port: 5173, proxy: { "/api": { target: "http://localhost:3001", changeOrigin: true } } },
});
'@

Set-Content "frontend\tailwind.config.js" @'
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { 50: "#eff6ff", 100: "#dbeafe", 500: "#2563eb", 600: "#1d4ed8", 700: "#1e40af", 900: "#1e3a8a" }
      }
    }
  },
  plugins: []
};
'@

Set-Content "frontend\postcss.config.js" @'
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} }
};
'@

Set-Content "frontend\index.html" @'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>RMS — Recruitment Management System</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
'@

Set-Content "frontend\src\index.css" @'
@tailwind base;
@tailwind components;
@tailwind utilities;
@layer base { body { @apply text-gray-900 antialiased; } }
'@

Set-Content "frontend\src\main.tsx" @'
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
'@

Set-Content "frontend\src\types\auth.ts" @'
export type Role = "SUPER_ADMIN" | "HR_ADMIN" | "RECRUITER" | "HIRING_MANAGER" | "INTERVIEWER" | "VENDOR" | "READ_ONLY";
export type UserStatus = "ACTIVE" | "INACTIVE" | "INVITED" | "SUSPENDED";
export interface User { id: string; email: string; firstName: string; lastName: string; role: Role; status: UserStatus; department?: string; avatarUrl?: string; mfaEnabled?: boolean; lastLoginAt?: string; }
export interface AuthTokens { accessToken: string; refreshToken: string; }
export interface LoginResponse extends AuthTokens { user: User; }
export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload { email: string; firstName: string; lastName: string; password: string; }
export interface ForgotPasswordPayload { email: string; }
export interface ResetPasswordPayload { token: string; newPassword: string; }
export interface ChangePasswordPayload { currentPassword: string; newPassword: string; }
export const ROLE_LABELS: Record<Role, string> = { SUPER_ADMIN: "Super Admin", HR_ADMIN: "HR Admin", RECRUITER: "Recruiter", HIRING_MANAGER: "Hiring Manager", INTERVIEWER: "Interviewer", VENDOR: "Vendor", READ_ONLY: "Read Only" };
export const ROLE_COLORS: Record<Role, string> = { SUPER_ADMIN: "bg-red-100 text-red-700", HR_ADMIN: "bg-purple-100 text-purple-700", RECRUITER: "bg-blue-100 text-blue-700", HIRING_MANAGER: "bg-green-100 text-green-700", INTERVIEWER: "bg-yellow-100 text-yellow-700", VENDOR: "bg-orange-100 text-orange-700", READ_ONLY: "bg-gray-100 text-gray-600" };
'@

Set-Content "frontend\src\lib\utils.ts" @'
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
'@

Set-Content "frontend\src\lib\api.ts" @'
import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const api: AxiosInstance = axios.create({ baseURL: BASE_URL, headers: { "Content-Type": "application/json" }, withCredentials: true });
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
let isRefreshing = false;
let failedQueue: { resolve: (v: string) => void; reject: (e: unknown) => void }[] = [];
const processQueue = (error: unknown, token: string | null = null) => { failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!))); failedQueue = []; };
api.interceptors.response.use((res) => res, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && !original._retry) {
    if (isRefreshing) return new Promise((resolve, reject) => { failedQueue.push({ resolve, reject }); }).then((token) => { original.headers.Authorization = `Bearer ${token}`; return api(original); }).catch(Promise.reject.bind(Promise));
    original._retry = true; isRefreshing = true;
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) { isRefreshing = false; window.location.href = "/login"; return Promise.reject(error); }
    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      localStorage.setItem("accessToken", data.accessToken); localStorage.setItem("refreshToken", data.refreshToken);
      processQueue(null, data.accessToken); original.headers.Authorization = `Bearer ${data.accessToken}`; return api(original);
    } catch (refreshError) { processQueue(refreshError, null); localStorage.clear(); window.location.href = "/login"; return Promise.reject(refreshError); }
    finally { isRefreshing = false; }
  }
  return Promise.reject(error);
});
export default api;
'@

Set-Content "frontend\src\lib\auth.api.ts" @'
import api from "./api";
import type { LoginPayload, LoginResponse, RegisterPayload, ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, User } from "@/types/auth";
export const authApi = {
  login: (payload: LoginPayload) => api.post<LoginResponse>("/auth/login", payload).then((r) => r.data),
  register: (payload: RegisterPayload) => api.post<User>("/auth/register", payload).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
  forgotPassword: (payload: ForgotPasswordPayload) => api.post<{ message: string }>("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload: ResetPasswordPayload) => api.post<{ message: string }>("/auth/reset-password", payload).then((r) => r.data),
  changePassword: (payload: ChangePasswordPayload) => api.post<{ message: string }>("/auth/change-password", payload).then((r) => r.data),
};
'@

Set-Content "frontend\src\store\auth.store.ts" @'
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types/auth";
import { authApi } from "@/lib/auth.api";
interface AuthState {
  user: User | null; accessToken: string | null; refreshToken: string | null; isAuthenticated: boolean; isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  setTokens: (access: string, refresh: string) => void;
  clearAuth: () => void;
}
export const useAuthStore = create<AuthState>()(persist((set, get) => ({
  user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false,
  setTokens: (accessToken, refreshToken) => { localStorage.setItem("accessToken", accessToken); localStorage.setItem("refreshToken", refreshToken); set({ accessToken, refreshToken }); },
  clearAuth: () => { localStorage.removeItem("accessToken"); localStorage.removeItem("refreshToken"); set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false }); },
  login: async (email, password) => { set({ isLoading: true }); try { const data = await authApi.login({ email, password }); get().setTokens(data.accessToken, data.refreshToken); set({ user: data.user, isAuthenticated: true }); } finally { set({ isLoading: false }); } },
  logout: async () => { try { await authApi.logout(); } catch (_) {} get().clearAuth(); },
  fetchMe: async () => { try { const user = await authApi.me(); set({ user, isAuthenticated: true }); } catch (_) { get().clearAuth(); } },
}), { name: "rms-auth", partialize: (s) => ({ accessToken: s.accessToken, refreshToken: s.refreshToken, user: s.user, isAuthenticated: s.isAuthenticated }) }));
'@

Set-Content "frontend\src\components\ui\Button.tsx" @'
import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: "primary"|"secondary"|"ghost"|"danger"; size?: "sm"|"md"|"lg"; loading?: boolean; leftIcon?: ReactNode; }
const variants = { primary: "bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500 shadow-sm", secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-400", ghost: "bg-transparent text-primary-600 hover:bg-primary-50 focus:ring-primary-500", danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-sm" };
const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3 text-base" };
export function Button({ variant="primary", size="md", loading, leftIcon, children, className, disabled, ...props }: ButtonProps) {
  return <button disabled={disabled||loading} className={cn("inline-flex items-center justify-center gap-2 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed", variants[variant], sizes[size], className)} {...props}>{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : leftIcon}{children}</button>;
}
'@

Set-Content "frontend\src\components\ui\Input.tsx" @'
import { forwardRef, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label?: string; error?: string; hint?: string; }
export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, hint, className, ...props }, ref) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-sm font-medium text-gray-700">{label}{props.required && <span className="text-red-500 ml-1">*</span>}</label>}
    <input ref={ref} className={cn("w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150", error ? "border-red-400 bg-red-50" : "border-gray-300 bg-white hover:border-gray-400", props.disabled && "opacity-50 cursor-not-allowed", className)} {...props} />
    {error && <p className="text-xs text-red-600">⚠ {error}</p>}
    {hint && !error && <p className="text-xs text-gray-500">{hint}</p>}
  </div>
));
Input.displayName = "Input";
'@

Set-Content "frontend\src\components\ui\Alert.tsx" @'
import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, AlertTriangle, Info } from "lucide-react";
type AlertVariant = "success"|"error"|"warning"|"info";
const config: Record<AlertVariant, { icon: ReactNode; classes: string }> = {
  success: { icon: <CheckCircle2 className="w-4 h-4" />, classes: "bg-green-50 text-green-800 border-green-200" },
  error:   { icon: <XCircle className="w-4 h-4" />,      classes: "bg-red-50 text-red-800 border-red-200" },
  warning: { icon: <AlertTriangle className="w-4 h-4" />, classes: "bg-yellow-50 text-yellow-800 border-yellow-200" },
  info:    { icon: <Info className="w-4 h-4" />,          classes: "bg-blue-50 text-blue-800 border-blue-200" },
};
export function Alert({ variant="info", children }: { variant?: AlertVariant; children: ReactNode }) {
  const { icon, classes } = config[variant];
  return <div className={cn("flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm", classes)}><span className="mt-0.5 shrink-0">{icon}</span><span>{children}</span></div>;
}
'@

Set-Content "frontend\src\components\layout\ProtectedRoute.tsx" @'
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import type { Role } from "@/types/auth";
interface ProtectedRouteProps { allowedRoles?: Role[]; }
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated || !user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}
'@

Set-Content "frontend\src\components\layout\AppShell.tsx" @'
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS, ROLE_COLORS } from "@/types/auth";
import { LayoutDashboard, Briefcase, Users, Building2, FileSearch, BarChart3, Settings, LogOut, ChevronLeft, ChevronRight, BriefcaseBusiness, Bell, User } from "lucide-react";
const NAV = [
  { to: "/dashboard",      label: "Dashboard",      icon: LayoutDashboard },
  { to: "/jobs",           label: "Jobs",           icon: Briefcase },
  { to: "/candidates",     label: "Candidates",     icon: Users },
  { to: "/vendors",        label: "Vendors",        icon: Building2 },
  { to: "/resume-checker", label: "Resume Checker", icon: FileSearch },
  { to: "/analytics",      label: "Analytics",      icon: BarChart3 },
  { to: "/users",          label: "Users",          icon: User },
  { to: "/settings",       label: "Settings",       icon: Settings },
];
export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate("/login"); };
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <aside className={cn("flex flex-col bg-primary-900 text-white transition-all duration-300 shrink-0", collapsed ? "w-16" : "w-60")}>
        <div className="flex items-center gap-3 px-4 py-5 border-b border-primary-700">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0"><BriefcaseBusiness className="w-4 h-4 text-white" /></div>
          {!collapsed && <span className="text-sm font-bold tracking-tight whitespace-nowrap">RMS Platform</span>}
        </div>
        <nav className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors", isActive ? "bg-white/15 text-white" : "text-primary-200 hover:bg-white/10 hover:text-white")}>
              <Icon className="w-4 h-4 shrink-0" />{!collapsed && <span className="whitespace-nowrap">{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-primary-700 p-2">
          {!collapsed && user && <div className="px-2 py-2 mb-1"><p className="text-sm font-medium text-white truncate">{user.firstName} {user.lastName}</p><span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ROLE_COLORS[user.role])}>{ROLE_LABELS[user.role]}</span></div>}
          <button onClick={handleLogout} className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-primary-200 hover:bg-white/10 hover:text-white transition-colors"><LogOut className="w-4 h-4 shrink-0" />{!collapsed && "Logout"}</button>
          <button onClick={() => setCollapsed((v) => !v)} className="flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm text-primary-200 hover:bg-white/10 hover:text-white transition-colors mt-1">{collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}{!collapsed && "Collapse"}</button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
          <h1 className="text-base font-semibold text-gray-800">{NAV.find((n) => location.pathname.startsWith(n.to))?.label ?? "RMS"}</h1>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Bell className="w-4 h-4" /><span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" /></button>
            <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
'@

Set-Content "frontend\src\pages\auth\LoginPage.tsx" @'
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, BriefcaseBusiness } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
const schema = z.object({ email: z.string().email("Enter a valid email"), password: z.string().min(6, "Password must be at least 6 characters") });
type FormData = z.infer<typeof schema>;
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "/dashboard";
  const { login, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });
  const onSubmit = async (data: FormData) => { setServerError(""); try { await login(data.email, data.password); navigate(from, { replace: true }); } catch (err: any) { setServerError(err?.response?.data?.message || "Invalid email or password. Please try again."); } };
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center shadow"><BriefcaseBusiness className="w-5 h-5 text-white" /></div>
          <div><p className="text-xs text-white/70">Recruitment Management System</p><h1 className="text-lg font-bold text-white">RMS Platform</h1></div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-6">Sign in to your account to continue</p>
          {serverError && <div className="mb-5"><Alert variant="error">{serverError}</Alert></div>}
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input label="Email address" type="email" placeholder="you@company.com" autoComplete="email" required error={errors.email?.message} {...register("email")} />
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between"><label className="text-sm font-medium text-gray-700">Password <span className="text-red-500">*</span></label><Link to="/forgot-password" className="text-xs text-primary-600 hover:underline">Forgot password?</Link></div>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder="••••••••" autoComplete="current-password" className={`w-full rounded-lg border px-3.5 py-2.5 text-sm pr-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors ${errors.password ? "border-red-400 bg-red-50" : "border-gray-300 hover:border-gray-400"}`} {...register("password")} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </div>
              {errors.password && <p className="text-xs text-red-600">⚠ {errors.password.message}</p>}
            </div>
            <Button type="submit" loading={isLoading} className="w-full mt-2" size="lg">Sign in</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
'@

Set-Content "frontend\src\pages\auth\ForgotPasswordPage.tsx" @'
import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, BriefcaseBusiness, MailCheck } from "lucide-react";
import { authApi } from "@/lib/auth.api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
const schema = z.object({ email: z.string().email("Enter a valid email") });
type FormData = z.infer<typeof schema>;
export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });
  const onSubmit = async (data: FormData) => { setLoading(true); setError(""); try { await authApi.forgotPassword(data); setSubmitted(true); } catch { setError("Something went wrong. Please try again."); } finally { setLoading(false); } };
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-8"><div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center shadow"><BriefcaseBusiness className="w-5 h-5 text-white" /></div><h1 className="text-lg font-bold text-white">RMS Platform</h1></div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {submitted ? (
            <div className="text-center py-4"><div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4"><MailCheck className="w-7 h-7 text-green-600" /></div><h2 className="text-xl font-bold text-gray-900 mb-2">Check your inbox</h2><p className="text-sm text-gray-500 mb-6">If an account exists for that email, we sent a reset link.</p><Link to="/login"><Button variant="secondary" className="w-full">Back to login</Button></Link></div>
          ) : (
            <><Link to="/login" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"><ArrowLeft className="w-4 h-4" /> Back to login</Link><h2 className="text-2xl font-bold text-gray-900 mb-1">Forgot password?</h2><p className="text-sm text-gray-500 mb-6">Enter your email and we will send you a reset link.</p>{error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4"><Input label="Email address" type="email" placeholder="you@company.com" required error={errors.email?.message} {...register("email")} /><Button type="submit" loading={loading} className="w-full" size="lg">Send reset link</Button></form></>
          )}
        </div>
      </div>
    </div>
  );
}
'@

Set-Content "frontend\src\pages\dashboard\DashboardPage.tsx" @'
import { useAuthStore } from "@/store/auth.store";
import { ROLE_LABELS } from "@/types/auth";
export default function DashboardPage() {
  const { user } = useAuthStore();
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome back, {user?.firstName}!</h2>
      <p className="text-sm text-gray-500 mb-6">Logged in as <strong>{user?.email}</strong> · Role: <strong>{user ? ROLE_LABELS[user.role] : ""}</strong></p>
      <div className="grid grid-cols-4 gap-4">
        {[{ label: "Active Jobs", color: "bg-blue-50 border-blue-200 text-blue-700" }, { label: "Total Candidates", color: "bg-green-50 border-green-200 text-green-700" }, { label: "Pending Offers", color: "bg-yellow-50 border-yellow-200 text-yellow-700" }, { label: "Avg. Hire Time", color: "bg-purple-50 border-purple-200 text-purple-700" }].map((kpi) => (
          <div key={kpi.label} className={`rounded-xl border p-5 ${kpi.color}`}><p className="text-sm font-medium opacity-75">{kpi.label}</p><p className="text-3xl font-bold mt-1">—</p></div>
        ))}
      </div>
    </div>
  );
}
'@

Set-Content "frontend\src\App.tsx" @'
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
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
            <Route path="/unauthorized" element={<div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-center"><p className="text-6xl font-bold text-gray-200 mb-2">403</p><p className="text-gray-500">You do not have permission to view this page.</p></div></div>} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard"      element={<DashboardPage />} />
                <Route path="/jobs"           element={<Placeholder name="Jobs" />} />
                <Route path="/candidates"     element={<Placeholder name="Candidates" />} />
                <Route path="/vendors"        element={<Placeholder name="Vendors" />} />
                <Route path="/resume-checker" element={<Placeholder name="Resume Checker" />} />
                <Route path="/analytics"      element={<Placeholder name="Analytics" />} />
                <Route path="/settings"       element={<Placeholder name="Settings" />} />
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

Write-Host "  Frontend files created" -ForegroundColor Green

# ══════════════════════════════════════════════════════════════════════════════
# DONE
# ══════════════════════════════════════════════════════════════════════════════
Write-Host ""
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  RMS project files created successfully!" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. cd backend  &&  npm install" -ForegroundColor White
Write-Host "  2. cd ../frontend  &&  npm install" -ForegroundColor White
Write-Host "  3. Start Docker Desktop" -ForegroundColor White
Write-Host "  4. docker compose up postgres redis -d" -ForegroundColor White
Write-Host "  5. cd backend  &&  npx prisma migrate dev --name init" -ForegroundColor White
Write-Host "  6. npx prisma db seed" -ForegroundColor White
Write-Host "  7. npm run start:dev" -ForegroundColor White
Write-Host "  8. cd ../frontend  &&  npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "  Open http://localhost:5173 and login with:" -ForegroundColor Yellow
Write-Host "  Email:    admin@rms.com" -ForegroundColor White
Write-Host "  Password: Admin@1234" -ForegroundColor White
Write-Host ""