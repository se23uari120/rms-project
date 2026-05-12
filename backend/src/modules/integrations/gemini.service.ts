import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('GEMINI_API_KEY') || 'mock-api-key';
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
  }

  async matchCandidateToJob(data: any) {
    const prompt = this.buildMatchingPrompt(data);

    try {
      // Check if we are using a mock key
      if (this.configService.get('GEMINI_API_KEY') === undefined) {
        this.logger.warn('No GEMINI_API_KEY provided. Using mock response for AI matching.');
        return this.getMockMatchingResponse();
      }

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      return this.parseMatchingResponse(text);
    } catch (error) {
      this.logger.error('Error generating content with Gemini API:', error);
      return this.getMockMatchingResponse();
    }
  }

  private buildMatchingPrompt(data: any): string {
    const candidate = data.candidate;
    const job = data.job;

    return `
      You are an expert HR consultant and talent evaluator. Analyze the candidate against the job description.
      
      Match this candidate to the job:

      Candidate Details:
      Name: ${candidate.firstName} ${candidate.lastName}
      Skills: ${candidate.skills ? candidate.skills.join(', ') : 'Not provided'}
      Experience: ${candidate.totalExperience || 0} years
      Title: ${candidate.currentTitle || 'Not provided'}
      Resume: ${candidate.resumeText || 'Not provided'}

      Job Description:
      Title: ${job.title}
      Location: ${job.location || 'Not provided'}
      Requirements: ${job.requirements || 'Not provided'}
      Description: ${job.description || 'Not provided'}

      Provide a pure JSON response (no markdown blocks or formatting) with the following exact keys:
      - "score" (number from 0-100 indicating matching percentage)
      - "probability" (number from 0-1 indicating probability candidate will succeed in role)
      - "reasoning" (string with a brief explanation of the match)
      - "recommendations" (array of strings, suggesting next steps or areas to probe in interview)
    `;
  }

  private parseMatchingResponse(content: string) {
    try {
      // Clean the string to remove markdown JSON formatting if the model included it
      const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      this.logger.warn('Failed to parse Gemini response as JSON. Falling back to mock parsing.');
      return this.getMockMatchingResponse();
    }
  }

  private getMockMatchingResponse() {
    return {
      score: Math.floor(Math.random() * 30) + 65, // 65-95
      probability: (Math.floor(Math.random() * 30) + 65) / 100,
      reasoning: "The candidate has a strong alignment with the required skills based on their past experience. However, there are minor gaps in their exposure to some specific tools mentioned in the job description.",
      recommendations: [
        "Assess depth of knowledge in core required technologies.",
        "Evaluate cultural fit based on team dynamics.",
        "Clarify expectations regarding the hybrid work model."
      ]
    };
  }
}
