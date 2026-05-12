import { Controller, Post, Body, UseGuards, UseInterceptors, UploadedFile, BadRequestException } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from "@nestjs/swagger";
import { ResumeCheckerService } from "./resume-checker.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("Resume Checker")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("resume-checker")
export class ResumeCheckerController {
  constructor(private service: ResumeCheckerService) {}

  @Post("analyze")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Analyze resume file via Python AI" })
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: { type: "string", format: "binary" },
      },
    },
  })
  async analyzeResume(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file uploaded");
    return this.service.analyzeResume(file);
  }

  @Post("match-job")
  @ApiOperation({ summary: "Match resume text with job description via Python AI" })
  async matchWithJob(@Body() dto: { resumeText: string; jobDescription: string }) {
    return this.service.matchWithJob(dto.resumeText, dto.jobDescription);
  }
}