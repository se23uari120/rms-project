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