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
