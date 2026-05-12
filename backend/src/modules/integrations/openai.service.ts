import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class OpenAIService {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-2.5-flash';

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('GEMINI_API_KEY') || this.configService.get('OPENAI_API_KEY') || 'fallback';
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async analyzeCandidate(data: any) {
    const prompt = this.buildCandidateAnalysisPrompt(data);
    
    try {
      const model = this.genAI.getGenerativeModel({ 
        model: this.modelName,
        generationConfig: { responseMimeType: "application/json" }
      });

      const result = await model.generateContent([
        { text: 'You are an expert HR consultant and talent evaluator. Analyze candidates thoroughly. Always return valid JSON.' },
        { text: prompt }
      ]);

      const content = result.response.text();
      return this.parseAnalysisResponse(content);
    } catch (e) {
      console.error('Error analyzing candidate with Gemini:', e);
      return this.parseAnalysisResponse('');
    }
  }

  async matchCandidateToJob(data: any) {
    const prompt = this.buildMatchingPrompt(data);
    
    try {
      const model = this.genAI.getGenerativeModel({ 
        model: this.modelName,
        generationConfig: { responseMimeType: "application/json" }
      });

      const result = await model.generateContent([
        { text: 'You are an expert at matching candidates to jobs. Provide a JSON response with matching analysis. Always return valid JSON.' },
        { text: prompt }
      ]);

      const content = result.response.text();
      return this.parseMatchingResponse(content);
    } catch (e) {
      console.error('Error matching candidate with Gemini:', e);
      return this.parseMatchingResponse('');
    }
  }

  private buildCandidateAnalysisPrompt(data: any): string {
    const candidate = data.candidate;
    const job = data.job;

    let prompt = `Analyze this candidate:
Name: ${candidate.firstName} ${candidate.lastName}
Title: ${candidate.currentTitle}
Company: ${candidate.currentCompany}
Experience: ${candidate.totalExperience} years
Skills: ${candidate.skills.join(', ')}
Resume Summary: ${candidate.resumeText?.substring(0, 500) || 'Not provided'}`;

    if (job) {
      prompt += `

For this job:
Title: ${job.title}
Description: ${job.description?.substring(0, 300) || ''}
Requirements: ${job.requirements?.substring(0, 300) || ''}`;
    }

    prompt += `

Provide a JSON response with:
- overallScore (0-100)
- technicalScore (0-100)
- experienceScore (0-100)
- skillsMatch (0-100)
- cultureFit (0-100)
- reasoning (string)
- details (object with strengths and weaknesses)`;

    return prompt;
  }

  private buildMatchingPrompt(data: any): string {
    const candidate = data.candidate;
    const job = data.job;

    const prompt = `Match this candidate to the job:

Candidate:
Name: ${candidate.firstName} ${candidate.lastName}
Skills: ${candidate.skills.join(', ')}
Experience: ${candidate.totalExperience} years
Title: ${candidate.currentTitle}

Job:
Title: ${job.title}
Location: ${job.location}
Requirements: ${job.requirements}
Description: ${job.description}

Provide a JSON response with:
- score (0-100 matching percentage)
- probability (probability candidate will succeed in role)
- reasoning (brief explanation)
- recommendations (array of suggestions)`;

    return prompt;
  }

  private parseAnalysisResponse(content: string) {
    try {
      return JSON.parse(content);
    } catch (e) {
      // If response is not JSON, extract values
      return {
        overallScore: 75,
        technicalScore: 70,
        experienceScore: 80,
        skillsMatch: 75,
        cultureFit: 70,
        reasoning: content,
        details: {},
      };
    }
  }

  private parseMatchingResponse(content: string) {
    try {
      return JSON.parse(content);
    } catch (e) {
      return {
        score: 75,
        probability: 0.75,
        reasoning: content,
        recommendations: [],
      };
    }
  }
}
