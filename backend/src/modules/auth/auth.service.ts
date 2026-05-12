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
    let payload;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, { secret: this.config.get("JWT_REFRESH_SECRET") });
    } catch (e) {
      throw new ForbiddenException("Invalid refresh token");
    }
    const id = userId || payload.sub;
    const user = await this.prisma.user.findUnique({ where: { id } });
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
