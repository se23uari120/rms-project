import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { CandidatesService } from "./candidates.service";
import { CreateCandidateDto, UpdateCandidateDto, AddNoteDto, ApplyToJobDto, UpdateStageDto, CandidateQueryDto } from "./candidates.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { GetUser } from "../../common/decorators/index";

@ApiTags("Candidates")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("candidates")
export class CandidatesController {
  constructor(private candidatesService: CandidatesService) {}

  @Get("stats")
  @ApiOperation({ summary: "Get candidate statistics" })
  getStats() { return this.candidatesService.getStats(); }

  @Get()
  @ApiOperation({ summary: "Get all candidates" })
  findAll(@Query() query: CandidateQueryDto) { return this.candidatesService.findAll(query); }

  @Get("semantic-search")
  @ApiOperation({ summary: "Semantic AI search for candidates" })
  semanticSearch(@Query("q") query: string, @Query("limit") limit?: string) {
    if (!query) return { data: [], total: 0, page: 1, limit: parseInt(limit || "20"), totalPages: 1 };
    return this.candidatesService.semanticSearch(query, parseInt(limit || "20"));
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single candidate" })
  findOne(@Param("id") id: string) { return this.candidatesService.findOne(id); }

  @Post()
  @ApiOperation({ summary: "Create a new candidate" })
  create(@Body() dto: CreateCandidateDto, @GetUser("id") userId: string) { return this.candidatesService.create(dto, userId); }

  @Put(":id")
  @ApiOperation({ summary: "Update a candidate" })
  update(@Param("id") id: string, @Body() dto: UpdateCandidateDto) { return this.candidatesService.update(id, dto); }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a candidate" })
  remove(@Param("id") id: string) { return this.candidatesService.remove(id); }

  @Post(":id/notes")
  @ApiOperation({ summary: "Add a note to a candidate" })
  addNote(@Param("id") id: string, @Body() dto: AddNoteDto, @GetUser("id") userId: string) { return this.candidatesService.addNote(id, dto, userId); }

  @Post(":id/apply")
  @ApiOperation({ summary: "Apply candidate to a job" })
  applyToJob(@Param("id") id: string, @Body() dto: ApplyToJobDto) { return this.candidatesService.applyToJob(id, dto); }

  @Put(":id/jobs/:jobId/stage")
  @ApiOperation({ summary: "Update candidate stage for a job" })
  updateStage(@Param("id") id: string, @Param("jobId") jobId: string, @Body() dto: UpdateStageDto) { return this.candidatesService.updateStage(id, jobId, dto); }
}
