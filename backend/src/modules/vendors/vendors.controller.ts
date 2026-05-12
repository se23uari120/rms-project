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