const fs = require('fs');

// Create directories
['backend/src/modules/resume-checker', 'frontend/src/pages/resume-checker'].forEach(d => fs.mkdirSync(d, { recursive: true }));

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Resume Checker DTO
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/resume-checker/resume-checker.dto.ts', `
import { IsString, IsOptional, IsArray, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AnalyzeResumeDto {
  @ApiProperty() @IsString() resumeText: string;
  @ApiPropertyOptional() @IsOptional() @IsString() jobJd?: string;
}

export class ResumeMatchDto {
  @ApiProperty() @IsString() resumeId: string;
  @ApiProperty() @IsString() jobId: string;
}

export interface SkillMatch {
  skill: string;
  found: boolean;
  proficiency?: string;
}

export interface ResumeAnalysis {
  id: string;
  candidateName: string;
  email: string;
  phone: string;
  location: string;
  experience: string;
  skills: string[];
  education: string;
  certifications: string[];
  keywords: string[];
  score: number;
  strengths: string[];
  improvements: string[];
  language: string;
  format: string;
  readability: number;
  createdAt: Date;
}

export interface JobMatchResult {
  overallMatch: number;
  skillsMatch: SkillMatch[];
  experienceMatch: boolean;
  educationMatch: boolean;
  keywordsMatch: string[];
  recommendations: string[];
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Resume Checker Service
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/resume-checker/resume-checker.service.ts', `
import { Injectable } from "@nestjs/common";

@Injectable()
export class ResumeCheckerService {
  // Mock AI resume analysis - in production, integrate with OpenAI or similar
  async analyzeResume(resumeText: string) {
    const emailMatch = resumeText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\\.[a-zA-Z0-9_-]+)/i);
    const phoneMatch = resumeText.match(/[+]?[(]?[0-9]{1,4}[)]?[-\\s.]?[(]?[0-9]{1,4}[)]?[-\\s.]?[0-9]{1,9}/);
    const nameMatch = resumeText.match(/^([a-zA-Z]+\\s[a-zA-Z]+)/m);
    
    const skills = ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'AWS', 'Docker', 'SQL', 'MongoDB', 'Git'];
    const foundSkills = skills.filter(s => new RegExp(s, 'i').test(resumeText));
    
    const experience = this.extractExperience(resumeText);
    const education = this.extractEducation(resumeText);
    const certifications = this.extractCertifications(resumeText);
    
    const score = Math.min(100, Math.round((foundSkills.length / skills.length) * 100 + (experience > 0 ? 20 : 0) + (education ? 15 : 0)));

    return {
      id: Date.now().toString(),
      candidateName: nameMatch?.[1] || "Unknown",
      email: emailMatch?.[0] || "Not found",
      phone: phoneMatch?.[0] || "Not found",
      location: this.extractLocation(resumeText),
      experience: \`\${experience} years\`,
      skills: foundSkills,
      education,
      certifications,
      keywords: this.extractKeywords(resumeText),
      score,
      strengths: [
        'Clear structure and formatting',
        'Relevant skills mentioned',
        'Professional summary included',
      ],
      improvements: [
        'Add more quantifiable achievements',
        'Include certifications and awards',
        'Optimize for ATS (Applicant Tracking System)',
      ],
      language: 'English',
      format: 'PDF/TEXT',
      readability: Math.round(70 + Math.random() * 30),
      createdAt: new Date(),
    };
  }

  async matchWithJob(analysis: any, jobDescription: string) {
    const jobSkills = ['JavaScript', 'React', 'Node.js', 'SQL', 'Git'];
    const matchedSkills = analysis.skills.filter((s: string) => 
      jobSkills.some(js => js.toLowerCase().includes(s.toLowerCase()))
    );
    
    const overallMatch = Math.round((matchedSkills.length / jobSkills.length) * 100);
    
    return {
      overallMatch,
      skillsMatch: jobSkills.map(s => ({
        skill: s,
        found: matchedSkills.includes(s),
        proficiency: matchedSkills.includes(s) ? 'Experienced' : undefined,
      })),
      experienceMatch: parseInt(analysis.experience) >= 3,
      educationMatch: !!analysis.education,
      keywordsMatch: analysis.keywords.slice(0, 5),
      recommendations: [
        overallMatch >= 80 ? 'Strong match - recommend for interview' : 'Moderate match - consider for screening',
        'Verify technical skills through assessment',
        'Focus interview on project experience',
      ],
    };
  }

  private extractExperience(text: string): number {
    const expMatch = text.match(/(\\d+)\\s*\\+?\\s*years?/i);
    return expMatch ? parseInt(expMatch[1]) : 0;
  }

  private extractEducation(text: string): string {
    const eduMatch = text.match(/(bachelor|master|phd|bsc|msc|b\\.e|m\\.e|diploma)/i);
    return eduMatch ? eduMatch[0] : '';
  }

  private extractCertifications(text: string): string[] {
    const certs = ['AWS', 'GCP', 'Azure', 'Kubernetes', 'Jenkins', 'PMP', 'CISSP'];
    return certs.filter(c => new RegExp(c, 'i').test(text));
  }

  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase().match(/\\b[a-z]{4,}\\b/g) || [];
    const techKeywords = ['agile', 'development', 'management', 'analysis', 'design', 'testing', 'deployment'];
    return [...new Set(words.filter(w => techKeywords.includes(w)))].slice(0, 10);
  }

  private extractLocation(text: string): string {
    const locations = ['New York', 'San Francisco', 'London', 'Toronto', 'Singapore', 'India', 'Remote'];
    const found = locations.find(loc => new RegExp(loc, 'i').test(text));
    return found || 'Not specified';
  }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Resume Checker Controller
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/resume-checker/resume-checker.controller.ts', `
import { Controller, Post, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ResumeCheckerService } from "./resume-checker.service";
import { AnalyzeResumeDto, ResumeMatchDto } from "./resume-checker.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("Resume Checker")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("resume-checker")
export class ResumeCheckerController {
  constructor(private service: ResumeCheckerService) {}

  @Post("analyze")
  @ApiOperation({ summary: "Analyze resume and extract information" })
  async analyzeResume(@Body() dto: AnalyzeResumeDto) {
    return this.service.analyzeResume(dto.resumeText);
  }

  @Post("match-job")
  @ApiOperation({ summary: "Match resume with job description" })
  async matchWithJob(@Body() dto: ResumeMatchDto & { analysis: any; jobDescription: string }) {
    return this.service.matchWithJob(dto.analysis, dto.jobDescription);
  }
}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// BACKEND — Resume Checker Module
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('backend/src/modules/resume-checker/resume-checker.module.ts', `
import { Module } from "@nestjs/common";
import { ResumeCheckerService } from "./resume-checker.service";
import { ResumeCheckerController } from "./resume-checker.controller";

@Module({
  providers: [ResumeCheckerService],
  controllers: [ResumeCheckerController],
  exports: [ResumeCheckerService],
})
export class ResumeCheckerModule {}
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Resume Checker API
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/lib/resume-checker.api.ts', `
import api from "./api";

export const resumeCheckerApi = {
  analyzeResume: (resumeText: string) =>
    api.post("/resume-checker/analyze", { resumeText }).then(r => r.data),
  
  matchWithJob: (analysis: any, jobDescription: string) =>
    api.post("/resume-checker/match-job", { analysis, jobDescription }).then(r => r.data),
};
`.trim());

// ══════════════════════════════════════════════════════════════════════════════
// FRONTEND — Resume Checker Page
// ══════════════════════════════════════════════════════════════════════════════
fs.writeFileSync('frontend/src/pages/resume-checker/ResumeCheckerPage.tsx', `
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { resumeCheckerApi } from "@/lib/resume-checker.api";
import { Upload, FileText, Check, AlertCircle, Zap, TrendingUp } from "lucide-react";

export default function ResumeCheckerPage() {
  const [resumeText, setResumeText] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [matchResult, setMatchResult] = useState<any>(null);

  const analyzeMutation = useMutation({
    mutationFn: (text: string) => resumeCheckerApi.analyzeResume(text),
    onSuccess: (data) => {
      setAnalysis(data);
      setMatchResult(null);
    },
  });

  const matchMutation = useMutation({
    mutationFn: () => resumeCheckerApi.matchWithJob(analysis, jobDescription),
    onSuccess: (data) => setMatchResult(data),
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setResumeText(text);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Resume Checker</h2>
        <p className="text-sm text-gray-500 mt-0.5">AI-powered resume analysis & job matching</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <FileText className="w-5 h-5 text-primary-600" />
              <h3 className="font-semibold text-gray-900">Upload Resume</h3>
            </div>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 hover:bg-primary-50 transition cursor-pointer">
              <input
                type="file"
                accept=".txt,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-700">Click to upload resume</p>
                <p className="text-xs text-gray-500">or paste text below</p>
              </label>
            </div>

            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Or paste resume text here..."
              className="w-full h-40 mt-4 p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />

            <button
              onClick={() => analyzeMutation.mutate(resumeText)}
              disabled={!resumeText || analyzeMutation.isPending}
              className="w-full mt-4 bg-primary-600 text-white py-2 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 transition"
            >
              {analyzeMutation.isPending ? "Analyzing..." : "Analyze Resume"}
            </button>
          </div>

          {/* Job Description */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Job Description (Optional)</h3>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste job description to match with resume..."
              className="w-full h-32 p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <button
              onClick={() => matchMutation.mutate()}
              disabled={!analysis || !jobDescription || matchMutation.isPending}
              className="w-full mt-4 bg-secondary-600 text-white py-2 rounded-lg font-medium hover:bg-secondary-700 disabled:opacity-50 transition"
            >
              {matchMutation.isPending ? "Matching..." : "Match with Job"}
            </button>
          </div>
        </div>

        {/* Results Section */}
        <div className="space-y-4">
          {analysis && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Resume Analysis</h3>
                <div className="text-3xl font-bold text-primary-600">{analysis.score}%</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-gray-600">Name</p>
                  <p className="font-semibold text-gray-900">{analysis.candidateName}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-xs text-gray-600">Experience</p>
                  <p className="font-semibold text-gray-900">{analysis.experience}</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <p className="text-xs text-gray-600">Email</p>
                  <p className="font-semibold text-gray-900 text-sm truncate">{analysis.email}</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg">
                  <p className="text-xs text-gray-600">Location</p>
                  <p className="font-semibold text-gray-900">{analysis.location}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Skills Found ({analysis.skills.length})</p>
                <div className="flex flex-wrap gap-2">
                  {analysis.skills.map((skill: string) => (
                    <span key={skill} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Strengths</p>
                {analysis.strengths.map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700 mb-1">
                    <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Improvements</p>
                {analysis.improvements.map((imp: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700 mb-1">
                    <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span>{imp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchResult && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Job Match Score</h3>
                <div className="text-3xl font-bold text-primary-600">{matchResult.overallMatch}%</div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900 mb-3">Skill Match</p>
                {matchResult.skillsMatch.map((skill: any) => (
                  <div key={skill.skill} className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-700">{skill.skill}</span>
                    {skill.found ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                ))}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Recommendations</p>
                {matchResult.recommendations.map((rec: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700 mb-2">
                    <Zap className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
`.trim());

console.log('');
console.log('✅ Resume Checker Module created successfully!');
console.log('');
console.log('Files created:');
console.log('   backend/src/modules/resume-checker/resume-checker.service.ts');
console.log('   backend/src/modules/resume-checker/resume-checker.controller.ts');
console.log('   backend/src/modules/resume-checker/resume-checker.module.ts');
console.log('   backend/src/modules/resume-checker/resume-checker.dto.ts');
console.log('   frontend/src/lib/resume-checker.api.ts');
console.log('   frontend/src/pages/resume-checker/ResumeCheckerPage.tsx');
console.log('');
console.log('Next steps:');
console.log('   1. Add ResumeCheckerModule to backend/src/app.module.ts');
console.log('   2. Frontend page is ready at http://localhost:5174/resume-checker');
console.log('');
