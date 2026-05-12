import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { CandidatesModule } from "./modules/candidates/candidates.module";
import { VendorsModule } from "./modules/vendors/vendors.module";
import { ResumeCheckerModule } from "./modules/resume-checker/resume-checker.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AICandidatesModule } from "./modules/ai-candidates/ai-candidates.module";
import { AIMatchingModule } from "./modules/ai-matching/ai-matching.module";
import { SocialIntegrationsModule } from "./modules/social-integrations/social-integrations.module";
import { IntegrationsModule } from "./modules/integrations/integrations.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    JobsModule,
    CandidatesModule,
    VendorsModule,
    ResumeCheckerModule,
    IntegrationsModule,
    AICandidatesModule,
    AIMatchingModule,
    SocialIntegrationsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}