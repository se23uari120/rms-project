import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsService } from "./analytics.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("Analytics")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("analytics")
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get("dashboard") @ApiOperation({ summary: "Get full analytics dashboard data" })
  getDashboard() { return this.analyticsService.getDashboardStats(); }

  @Get("funnel") @ApiOperation({ summary: "Get hiring funnel data" })
  getFunnel() { return this.analyticsService.getHiringFunnel(); }

  @Get("top-jobs") @ApiOperation({ summary: "Get top open jobs by applications" })
  getTopJobs() { return this.analyticsService.getTopJobs(); }
}