import { Injectable, InternalServerErrorException } from "@nestjs/common";
import axios from "axios";
import * as FormData from "form-data";

@Injectable()
export class ResumeCheckerService {
  private readonly aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";

  async analyzeResume(file: Express.Multer.File) {
    try {
      const formData = new FormData();
      formData.append('file', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });

      const response = await axios.post(`${this.aiServiceUrl}/analyze`, formData, {
        headers: {
          ...formData.getHeaders(),
        },
      });

      return response.data;
    } catch (error) {
      console.error("AI Service Error (Analyze):", error.message);
      throw new InternalServerErrorException("Failed to analyze resume via AI service");
    }
  }

  async matchWithJob(resumeText: string, jobDescription: string) {
    try {
      const formData = new FormData();
      formData.append('resume_text', resumeText);
      formData.append('job_description', jobDescription);

      const response = await axios.post(`${this.aiServiceUrl}/match`, formData, {
        headers: {
          ...formData.getHeaders(),
        },
      });

      return response.data;
    } catch (error) {
      console.error("AI Service Error (Match):", error.message);
      throw new InternalServerErrorException("Failed to match resume via AI service");
    }
  }
}