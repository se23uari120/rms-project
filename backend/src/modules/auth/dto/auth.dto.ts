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
