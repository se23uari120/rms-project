import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalJobs, openJobs, draftJobs, closedJobs,
      totalCandidates, totalVendors, activeVendors,
      totalUsers, activeUsers,
      jobsByType, jobsByDept,
      candidatesBySource, candidatesByStage,
      recentActivity,
    ] = await Promise.all([
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: "OPEN" } }),
      this.prisma.job.count({ where: { status: "DRAFT" } }),
      this.prisma.job.count({ where: { status: "CLOSED" } }),
      this.prisma.candidate.count(),
      this.prisma.vendor.count(),
      this.prisma.vendor.count({ where: { status: "ACTIVE" } }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: "ACTIVE" } }),
      this.prisma.job.groupBy({ by: ["jobType"], _count: { jobType: true } }),
      this.prisma.job.groupBy({ by: ["department"], _count: { department: true }, orderBy: { _count: { department: "desc" } }, take: 6 }),
      this.prisma.candidate.groupBy({ by: ["source"], _count: { source: true } }),
      this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } }),
      this.prisma.activityLog.findMany({ take: 10, orderBy: { createdAt: "desc" }, include: { user: { select: { firstName: true, lastName: true } } } }),
    ]);

    // Monthly jobs trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyJobs = await this.prisma.job.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, status: true },
    });

    const monthMap: Record<string, { month: string; jobs: number; open: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-IN", { month: "short", year: "2-digit" });
      monthMap[key] = { month: label, jobs: 0, open: 0 };
    }
    monthlyJobs.forEach(j => {
      const key = `${j.createdAt.getFullYear()}-${String(j.createdAt.getMonth() + 1).padStart(2, "0")}`;
      if (monthMap[key]) { monthMap[key].jobs++; if (j.status === "OPEN") monthMap[key].open++; }
    });

    return {
      overview: { totalJobs, openJobs, draftJobs, closedJobs, totalCandidates, totalVendors, activeVendors, totalUsers, activeUsers },
      jobsByType:   jobsByType.map(j => ({ name: j.jobType.replace("_", " "), value: j._count.jobType })),
      jobsByDept:   jobsByDept.map(j => ({ name: j.department, value: j._count.department })),
      candidatesBySource: candidatesBySource.map(c => ({ name: c.source, value: c._count.source })),
      candidatesByStage:  candidatesByStage.map(c => ({ name: c.stage.replace(/_/g, " "), value: c._count.stage })),
      monthlyTrend: Object.values(monthMap),
      recentActivity: recentActivity.map(a => ({ id: a.id, action: a.action, user: `${a.user.firstName} ${a.user.lastName}`, entity: a.entity, createdAt: a.createdAt })),
    };
  }

  async getHiringFunnel() {
    const stages = ["PROFILE_SCREENING","SHORTLISTED","PHONE_SCREEN","TECHNICAL_ROUND","HR_ROUND","FINAL_ROUND","OFFER_SENT","OFFER_ACCEPTED","JOINED"];
    const counts = await this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } });
    const stageMap: Record<string, number> = {};
    counts.forEach(c => { stageMap[c.stage] = c._count.stage; });
    return stages.map(s => ({ stage: s.replace(/_/g, " "), count: stageMap[s] || 0 }));
  }

  async getTopJobs() {
    const jobs = await this.prisma.job.findMany({
      take: 5, orderBy: { createdAt: "desc" },
      include: { _count: { select: { applications: true } } },
      where: { status: "OPEN" },
    });
    return jobs.map(j => ({ id: j.id, title: j.title, department: j.department, location: j.location, applications: j._count.applications, headcount: j.headcount }));
  }
}