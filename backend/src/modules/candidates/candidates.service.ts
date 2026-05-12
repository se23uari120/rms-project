import { Injectable, NotFoundException, ConflictException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCandidateDto, UpdateCandidateDto, AddNoteDto, ApplyToJobDto, UpdateStageDto, CandidateQueryDto } from "./candidates.dto";
import axios from "axios";
import * as FormData from "form-data";
@Injectable()
export class CandidatesService {
  constructor(private prisma: PrismaService) {}

  private readonly aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";

  private async generateEmbedding(text: string): Promise<number[] | null> {
    try {
      const formData = new FormData();
      formData.append('text', text);
      const response = await axios.post(`${this.aiServiceUrl}/embed`, formData, {
        headers: { ...formData.getHeaders() },
      });
      return response.data.embedding;
    } catch (err) {
      console.error("Failed to generate embedding", err.message);
      return null;
    }
  }

  async create(dto: CreateCandidateDto, userId: string) {
    const existing = await this.prisma.candidate.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("A candidate with this email already exists");
    
    const candidate = await this.prisma.candidate.create({
      data: { ...dto, createdById: userId },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
    });

    // Generate embedding in background
    const textToEmbed = `${dto.firstName} ${dto.lastName} ${dto.currentTitle || ''} ${(dto.skills || []).join(' ')} ${dto.summary || ''} ${dto.resumeText || ''}`.trim();
    if (textToEmbed) {
      this.generateEmbedding(textToEmbed).then(async (embedding) => {
        if (embedding) {
          await this.prisma.$executeRaw`UPDATE candidates SET embedding = ${embedding}::vector WHERE id = ${candidate.id}`;
        }
      });
    }

    return candidate;
  }

  async findAll(query: CandidateQueryDto) {
    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.search) where.OR = [
      { firstName: { contains: query.search, mode: "insensitive" } },
      { lastName:  { contains: query.search, mode: "insensitive" } },
      { email:     { contains: query.search, mode: "insensitive" } },
      { currentTitle:   { contains: query.search, mode: "insensitive" } },
      { currentCompany: { contains: query.search, mode: "insensitive" } },
    ];
    if (query.source)   where.source   = query.source;
    if (query.location) where.location = { contains: query.location, mode: "insensitive" };
    if (query.skills)   where.skills   = { has: query.skills };

    const [candidates, total] = await Promise.all([
      this.prisma.candidate.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        include: {
          createdBy:    { select: { id: true, firstName: true, lastName: true } },
          applications: { include: { job: { select: { id: true, title: true, code: true } } }, orderBy: { createdAt: "desc" }, take: 3 },
          _count: { select: { applications: true, notes: true } },
        },
      }),
      this.prisma.candidate.count({ where }),
    ]);
    return { data: candidates, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async semanticSearch(query: string, limit: number = 20) {
    const embedding = await this.generateEmbedding(query);
    if (!embedding) return [];

    const candidates = await this.prisma.$queryRaw`
      SELECT id, "firstName", "lastName", email, "currentTitle", "currentCompany", location, source, "totalExperience",
             1 - (embedding <=> ${embedding}::vector) as similarity
      FROM candidates
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${embedding}::vector
      LIMIT ${limit}
    `;
    
    // Normalize response to match standard findAll
    return {
      data: candidates,
      total: Array.isArray(candidates) ? candidates.length : 0,
      page: 1, limit, totalPages: 1
    };
  }

  async findOne(id: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id },
      include: {
        createdBy:    { select: { id: true, firstName: true, lastName: true, email: true } },
        applications: { include: { job: { select: { id: true, title: true, code: true, department: true, location: true, status: true } } }, orderBy: { createdAt: "desc" } },
        notes:        { include: { author: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
    if (!candidate) throw new NotFoundException("Candidate not found");
    return candidate;
  }

  async update(id: string, dto: UpdateCandidateDto) {
    await this.findOne(id);
    const candidate = await this.prisma.candidate.update({
      where: { id }, data: dto,
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
    });

    if (dto.firstName || dto.lastName || dto.currentTitle || dto.skills || dto.summary || dto.resumeText) {
      const textToEmbed = `${candidate.firstName} ${candidate.lastName} ${candidate.currentTitle || ''} ${(candidate.skills || []).join(' ')} ${candidate.summary || ''} ${candidate.resumeText || ''}`.trim();
      this.generateEmbedding(textToEmbed).then(async (embedding) => {
        if (embedding) {
          await this.prisma.$executeRaw`UPDATE candidates SET embedding = ${embedding}::vector WHERE id = ${candidate.id}`;
        }
      });
    }

    return candidate;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.candidate.delete({ where: { id } });
  }

  async addNote(candidateId: string, dto: AddNoteDto, authorId: string) {
    await this.findOne(candidateId);
    return this.prisma.candidateNote.create({
      data: { candidateId, authorId, content: dto.content },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async applyToJob(candidateId: string, dto: ApplyToJobDto) {
    await this.findOne(candidateId);
    const job = await this.prisma.job.findUnique({ where: { id: dto.jobId } });
    if (!job) throw new NotFoundException("Job not found");
    const existing = await this.prisma.candidateJob.findUnique({ where: { candidateId_jobId: { candidateId, jobId: dto.jobId } } });
    if (existing) throw new ConflictException("Candidate already applied to this job");
    return this.prisma.candidateJob.create({
      data: { candidateId, jobId: dto.jobId },
      include: { job: { select: { id: true, title: true, code: true } } },
    });
  }

  async updateStage(candidateId: string, jobId: string, dto: UpdateStageDto) {
    const application = await this.prisma.candidateJob.findUnique({ where: { candidateId_jobId: { candidateId, jobId } } });
    if (!application) throw new NotFoundException("Application not found");
    const data: any = { stage: dto.stage };
    if (dto.stage === "REJECTED")       data.rejectedAt = new Date();
    if (dto.stage === "OFFER_ACCEPTED") data.offeredAt  = new Date();
    if (dto.stage === "JOINED")         data.joinedAt   = new Date();
    return this.prisma.candidateJob.update({ where: { candidateId_jobId: { candidateId, jobId } }, data, include: { job: { select: { id: true, title: true, code: true } } } });
  }

  async getStats() {
    const [total, byStage, bySource] = await Promise.all([
      this.prisma.candidate.count(),
      this.prisma.candidateJob.groupBy({ by: ["stage"], _count: { stage: true } }),
      this.prisma.candidate.groupBy({ by: ["source"], _count: { source: true } }),
    ]);
    return { total, byStage, bySource };
  }
}
