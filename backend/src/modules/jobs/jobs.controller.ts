import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JobsService } from "./jobs.service";
import { CreateJobDto, UpdateJobDto, PublishJobDto, JobQueryDto } from "./jobs.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles, GetUser } from "../../common/decorators/index";
import { Role } from "@prisma/client";

@ApiTags("Jobs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("jobs")
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Get("stats")
  @ApiOperation({ summary: "Get job statistics for dashboard" })
  getStats() { return this.jobsService.getStats(); }

  @Get()
  @ApiOperation({ summary: "Get all jobs with filters and pagination" })
  findAll(@Query() query: JobQueryDto) { return this.jobsService.findAll(query); }

  @Get(":id")
  @ApiOperation({ summary: "Get a single job by ID" })
  findOne(@Param("id") id: string) { return this.jobsService.findOne(id); }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Create a new job requisition" })
  create(@Body() dto: CreateJobDto, @GetUser("id") userId: string) { return this.jobsService.create(dto, userId); }

  @Put(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Update a job" })
  update(@Param("id") id: string, @Body() dto: UpdateJobDto, @GetUser("id") userId: string, @GetUser("role") role: Role) { return this.jobsService.update(id, dto, userId, role); }

  @Post(":id/publish")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Publish job to selected platforms" })
  publish(@Param("id") id: string, @Body() dto: PublishJobDto) { return this.jobsService.publish(id, dto); }

  @Patch(":id/close")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Close a job" })
  close(@Param("id") id: string) { return this.jobsService.close(id); }

  @Post(":id/clone")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN, Role.RECRUITER)
  @ApiOperation({ summary: "Clone a job as draft" })
  clone(@Param("id") id: string, @GetUser("id") userId: string) { return this.jobsService.clone(id, userId); }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.HR_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a job" })
  remove(@Param("id") id: string, @GetUser("id") userId: string, @GetUser("role") role: Role) { return this.jobsService.remove(id, userId, role); }
}
