import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from pypdf import PdfReader
import docx
import io
import json
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="RMS AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if os.getenv("GEMINI_API_KEY") and os.getenv("GEMINI_API_KEY") != "sk_your_openai_key_here":
    genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

class AnalysisResult(BaseModel):
    candidateName: str
    email: str
    phone: str
    location: str
    experience: str
    skills: List[str]
    education: str
    score: int
    strengths: List[str]
    improvements: List[str]

def extract_text_from_pdf(file_content):
    reader = PdfReader(io.BytesIO(file_content))
    text = ""
    for page in reader.pages:
        text += page.extract_text()
    return text

def extract_text_from_docx(file_content):
    doc = docx.Document(io.BytesIO(file_content))
    return "\n".join([para.text for para in doc.paragraphs])

@app.post("/analyze")
async def analyze_resume(file: UploadFile = File(...)):
    try:
        content = await file.read()
        if file.filename.endswith('.pdf'):
            text = extract_text_from_pdf(content)
        elif file.filename.endswith('.docx'):
            text = extract_text_from_docx(content)
        else:
            text = content.decode('utf-8')

        if not os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY") == "sk_your_openai_key_here":
            return {
                "candidateName": "Demo User (No API Key)",
                "email": "demo@example.com",
                "phone": "N/A",
                "location": "N/A",
                "experience": "N/A",
                "skills": ["Please add GEMINI_API_KEY to backend/.env"],
                "education": "N/A",
                "score": 0,
                "strengths": ["System ready for Gemini integration"],
                "improvements": ["Add API Key to see real results"],
                "resumeText": text
            }

        model = genai.GenerativeModel('gemini-2.5-flash', generation_config={"response_mime_type": "application/json"})
        prompt = f"""You are a professional HR recruiter. Extract candidate information from the resume text and return it in valid JSON format.
Analyze this resume and return JSON with keys: candidateName, email, phone, location, experience (years), skills (list), education, score (0-100), strengths (list), improvements (list).

Resume Text:
{text[:4000]}"""
        
        response = model.generate_content(prompt)
        
        result = json.loads(response.text)
        result["resumeText"] = text
        return result

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/match")
async def match_resume(resume_text: str = Form(...), job_description: str = Form(...)):
    try:
        if not os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY") == "sk_your_openai_key_here":
            return {"overallMatch": 50, "recommendations": ["Add API Key for AI matching"]}

        model = genai.GenerativeModel('gemini-2.5-flash', generation_config={"response_mime_type": "application/json"})
        prompt = f"""You are an AI hiring assistant. Compare the resume against the job description and provide a match score and recommendations in JSON format.
Resume:
{resume_text[:2000]}

Job Description:
{job_description[:2000]}

Return JSON: {{"overallMatch": int, "skillsMatch": [{{"skill": str, "found": bool}}], "recommendations": [str]}}"""
        
        response = model.generate_content(prompt)
        
        return json.loads(response.text)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/embed")
async def generate_embedding(text: str = Form(...)):
    try:
        if not os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY") == "sk_your_openai_key_here":
            return {"embedding": [0.0] * 1536}

        result = genai.embed_content(
            model="models/text-embedding-004",
            content=text,
            task_type="retrieval_document"
        )
        
        embedding = result['embedding']
        if len(embedding) < 1536:
            embedding.extend([0.0] * (1536 - len(embedding)))
            
        return {"embedding": embedding}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
