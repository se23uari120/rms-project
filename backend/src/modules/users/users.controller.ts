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