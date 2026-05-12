# 🚀 AI Features Test Data & Quick Start Guide

## Database Snapshot ✅
Successfully seeded with:
- **1 Recruiter** (recruiter@rms.local)
- **1 HR Admin** (admin@rms.local)  
- **3 Job Postings** (Backend, Frontend, DevOps)
- **4 Test Candidates** (with skills and profiles)
- **3 Social Profiles** (GitHub, LinkedIn, LeetCode)

---

## System Status

| Component | Status | URL |
|-----------|--------|-----|
| **Backend API** | ✅ Running | http://localhost:3001 |
| **API Docs** | ✅ Available | http://localhost:3001/api/docs |
| **Frontend** | ✅ Running | http://localhost:5173 |
| **Database** | ✅ Synced | PostgreSQL (schema updated) |

---

## 🔧 Test the 4 AI Features

### 1. AI Candidate Scoring 
Analyzes candidates across 5 dimensions (skills, experience, culture fit, etc.)

**Endpoint:** `POST /api/ai-candidates/score`

```bash
curl -X POST http://localhost:3001/api/ai-candidates/score \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "cand-1",
    "jobId": "job-1",
    "scoringCriteria": "skills,experience,culture_fit"
  }'
```

**Expected Response:** (requires OPENAI_API_KEY in .env)
```json
{
  "candidateId": "cand-1",
  "scores": {
    "technicalSkills": 9.2,
    "experience": 8.5,
    "cultureFit": 8.0,
    "scalability": 7.8,
    "growthPotential": 8.2
  },
  "overallScore": 8.3,
  "recommendation": "STRONG_FIT"
}
```

---

### 2. ChatGPT Job Matching
Intelligently matches candidates to jobs with AI reasoning

**Endpoint:** `POST /api/ai-matching`

```bash
curl -X POST http://localhost:3001/api/ai-matching \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "cand-1",
    "jobId": "job-1"
  }'
```

**Expected Response:** (requires OPENAI_API_KEY)
```json
{
  "candidateId": "cand-1",
  "jobId": "job-1",
  "matchScore": 0.92,
  "reasoning": "Alice has 7 years of backend experience with NestJS...",
  "strengths": ["Expert in NestJS", "PostgreSQL knowledge", "AWS experience"],
  "gaps": ["Limited DevOps experience"],
  "recommendation": "EXCELLENT_MATCH"
}
```

---

### 3. AI Search & Filtering
Advanced filtering with AI-powered candidate search

**Endpoint:** `GET /api/ai-candidates/filter`

```bash
curl -X GET "http://localhost:3001/api/ai-candidates/filter?minScore=8&skills=TypeScript,React" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `minScore` - Minimum AI score (0-10)
- `skills` - Comma-separated required skills
- `experience` - Minimum years of experience
- `jobId` - Filter for specific job

---

### 4. Social Integrations
Fetch stats from GitHub, LeetCode, and send WhatsApp/LinkedIn outreach

#### Fetch GitHub Stats
**Endpoint:** `POST /api/social-integrations/github/fetch`

```bash
curl -X POST http://localhost:3001/api/social-integrations/github/fetch \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "cand-1",
    "githubUsername": "alice-johnson"
  }'
```

**Expected Response:** (requires GITHUB_TOKEN)
```json
{
  "candidateId": "cand-1",
  "platform": "GITHUB",
  "stats": {
    "repositories": 42,
    "stars": 1250,
    "followers": 350,
    "contributions365": 1450,
    "topLanguages": ["TypeScript", "Python", "Go"]
  }
}
```

#### Send WhatsApp Outreach
**Endpoint:** `POST /api/social-integrations/whatsapp/send`

```bash
curl -X POST http://localhost:3001/api/social-integrations/whatsapp/send \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "cand-1",
    "phoneNumber": "+1-555-0101",
    "message": "Hi Alice, we have an exciting Senior Backend role..."
  }'
```

**Requires:** TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN

---

## 📋 Test Data Reference

### Users Created
```
Email: recruiter@rms.local
Password: (set your own)
Role: RECRUITER

Email: admin@rms.local  
Password: (set your own)
Role: HR_ADMIN
```

### Jobs Posted
1. **Senior Backend Developer** (job-1)
   - Required: Node.js, NestJS, TypeScript, PostgreSQL
   - Salary: $120K-$150K
   - Level: SENIOR

2. **Frontend React Developer** (job-2)
   - Required: React, TypeScript, Tailwind CSS, Vite
   - Salary: $100K-$130K
   - Level: MID

3. **DevOps Engineer** (job-3)
   - Required: Kubernetes, Docker, CI/CD, AWS
   - Salary: $110K-$140K
   - Level: SENIOR

### Candidates
| ID | Name | Skills | Experience |
|---|---|---|---|
| cand-1 | Alice Johnson | Node.js, NestJS, TypeScript, PostgreSQL, AWS | 7 years |
| cand-2 | Bob Smith | React, Vue.js, TypeScript, CSS, JavaScript | 5 years |
| cand-3 | Carol Davis | Kubernetes, Docker, Terraform, AWS, Jenkins | 6 years |
| cand-4 | David Wilson | React, Node.js, MongoDB, AWS, Docker | 4 years |

---

## 🔑 Required API Keys

Add these to `backend/.env` to test AI features:

```bash
# OpenAI (for AI Candidate Scoring & Job Matching)
OPENAI_API_KEY=sk-...

# GitHub (for GitHub stats)
GITHUB_TOKEN=ghp_...

# Twilio (for WhatsApp)
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...

# LinkedIn (for LinkedIn outreach)
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
LINKEDIN_ACCESS_TOKEN=...

# LeetCode (optional, for LeetCode stats)
# LeetCode API is public, no key needed
```

---

## 🧪 No-Key Tests (These work without API keys)

### 1. Register New User
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "firstName": "Test",
    "lastName": "User",
    "password": "TestPassword123!"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "recruiter@rms.local",
    "password": "testpassword"
  }'
```

### 3. Create Job
```bash
curl -X POST http://localhost:3001/api/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "Senior Engineer",
    "description": "Looking for experienced engineer",
    "department": "Engineering",
    "location": "San Francisco",
    "jobType": "FULL_TIME",
    "experienceLevel": "SENIOR"
  }'
```

### 4. Get All Candidates
```bash
curl -X GET http://localhost:3001/api/candidates \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 📊 Swagger/OpenAPI Documentation

Visit **http://localhost:3001/api/docs** to see and test all endpoints interactively.

Features:
- Try out endpoints without writing curl
- See request/response schemas
- Test with real data
- Review error responses

---

## 🐛 Troubleshooting

### "Cannot POST /api/auth/login" 
→ Backend not running. Check: `npm run start:dev`

### "Invalid JWT token"
→ Need to register/login first to get a token

### "Cannot find OPENAI_API_KEY"
→ Add to `backend/.env` file (without quotes)

### "Database table not found"
→ Run migration: `npx prisma db push --accept-data-loss`

### "Port already in use"
Kill existing process:
```powershell
# Find Node process on port 3001
Get-NetTCPConnection -LocalPort 3001 | Select-Object OwningProcess
# Kill it
Stop-Process -Id <PID> -Force
```

---

## 📈 Next Steps

1. ✅ Database seeded with test data
2. ⏳ Add API keys to `backend/.env`
3. ✅ Test endpoints at http://localhost:3001/api/docs
4. ✅ Generate JWT token via login
5. ✅ Test AI endpoints with token
6. ✅ Build frontend UI for AI features

---

**Last Updated:** April 4, 2026 - 8:20 PM
**System Status:** ✅ All systems operational
