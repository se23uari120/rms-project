import { Module } from "@nestjs/common";
import { ResumeCheckerService } from "./resume-checker.service";
import { ResumeCheckerController } from "./resume-checker.controller";

@Module({
  providers: [ResumeCheckerService],
  controllers: [ResumeCheckerController],
  exports: [ResumeCheckerService],
})
export class ResumeCheckerModule {}