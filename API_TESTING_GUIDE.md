# API Testing Guide

This file contains example API calls for testing the AI features.

## Prerequisites
- Backend running on `http://localhost:3001`
- Valid JWT token in `Authorization` header
- Replace `YOUR_TOKEN` with actual JWT token
- Replace IDs (like `candidate-id`, `job-id`) with real IDs from your database

---

## AI Candidates API Tests

### 1. Analyze a Candidate
```bash
curl -X POST http://localhost:3001/ai-candidates/analyze/candidate-123 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jobId":"job-456"}'
```

**Expected Response:**
```json
{
  "id": "score-id",
  "candidateId": "candidate-123",
  "jobId": "job-456",
  "overallScore": 82.5,
  "technicalScore": 85,
  "experienceScore": 80,
  "skillsMatch": 90,
  "cultureFit": 75,
  "analysis": "Strong technical background with excellent skills match..."
}
```

### 2. Create AI Score Manually
```bash
curl -X POST http://localhost:3001/ai-candidates/score \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "candidate-123",
    "jobId": "job-456",
    "overallScore": 85,
    "technicalScore": 88,
    "experienceScore": 82,
    "skillsMatch": 90,
    "cultureFit": 80,
    "analysis": "Excellent candidate for the position"
  }'
```

### 3. Filter Candidates by AI Score
```bash
curl -X GET "http://localhost:3001/ai-candidates/filter?jobId=job-456&minScore=75&page=1&limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**
```json
{
  "data": [
    {
      "id": "score-id",
      "candidate": {
        "id": "candidate-123",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "overallScore": 85,
      "skillsMatch": 90
    }
  ],
  "total": 15,
  "limit": 20,
  "offset": 0,
  "hasMore": false
}
```

### 4. Get Top Candidates for a Job
```bash
curl -X GET "http://localhost:3001/ai-candidates/top/job-456?limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Get Score History for a Candidate
```bash
curl -X GET "http://localhost:3001/ai-candidates/history/candidate-123" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## AI Matching API Tests

### 1. Match Candidate to Job
```bash
curl -X POST http://localhost:3001/ai-matching/match/candidate-123/job-456 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "id": "matching-id",
  "candidateId": "candidate-123",
  "jobId": "job-456",
  "matchScore": 82.5,
  "matchProbability": 0.825,
  "reasoning": "Strong technical fit with relevant experience...",
  "recommendations": [
    "Schedule technical interview",
    "Verify current notice period",
    "Check salary expectations"
  ]
}
```

### 2. Bulk Match Candidates to a Job
```bash
curl -X POST http://localhost:3001/ai-matching/bulk \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "job-456",
    "limit": 50
  }'
```

**Expected Response:**
```json
{
  "jobId": "job-456",
  "totalMatched": 45,
  "matches": [
    {
      "candidateId": "candidate-123",
      "matchScore": 85,
      "matchProbability": 0.85
    }
  ]
}
```

### 3. Get Matches for a Job
```bash
curl -X GET "http://localhost:3001/ai-matching/job/job-456?limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Get Matches for a Candidate
```bash
curl -X GET "http://localhost:3001/ai-matching/candidate/candidate-123?limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Find Matches with Filters
```bash
curl -X GET "http://localhost:3001/ai-matching/find?jobId=job-456&minScore=80&page=1&limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Social Integrations API Tests

### 1. Create/Update Candidate Profile
```bash
curl -X POST http://localhost:3001/social-integrations/profile \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "candidate-123",
    "githubUsername": "torvalds",
    "githubUrl": "https://github.com/torvalds",
    "leetcodeUsername": "linus",
    "linkedinUrl": "https://linkedin.com/in/linus-torvalds",
    "whatsappNumber": "+1234567890"
  }'
```

### 2. Get Candidate Social Profile
```bash
curl -X GET "http://localhost:3001/social-integrations/profile/candidate-123" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3. Fetch GitHub Stats
```bash
curl -X POST http://localhost:3001/social-integrations/github/fetch \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "torvalds",
    "candidateId": "candidate-123"
  }'
```

**Expected Response:**
```json
{
  "synced": {
    "candidateId": "candidate-123",
    "githubUsername": "torvalds",
    "githubStats": {
      "profile": {
        "username": "torvalds",
        "followers": 12000,
        "publicRepos": 45
      },
      "stats": {
        "totalRepos": 45,
        "totalStars": 2500,
        "languages": {
          "C": 15,
          "Python": 8,
          "JavaScript": 5
        }
      }
    }
  }
}
```

### 4. Fetch LeetCode Stats
```bash
curl -X POST http://localhost:3001/social-integrations/leetcode/fetch \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "linus",
    "candidateId": "candidate-123"
  }'
```

**Expected Response:**
```json
{
  "synced": {
    "candidateId": "candidate-123",
    "leetcodeUsername": "linus",
    "leetcodeStats": {
      "username": "linus",
      "totalProblems": 450,
      "submissions": {
        "easy": {"count": 200},
        "medium": {"count": 180},
        "hard": {"count": 70}
      }
    }
  }
}
```

### 5. Send WhatsApp Message
```bash
curl -X POST http://localhost:3001/social-integrations/whatsapp/send \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "message": "Hi! We have an exciting opportunity for you. Are you interested?"
  }'
```

**Expected Response:**
```json
{
  "messageId": "SM123456789abcdef",
  "status": "sent",
  "sentAt": "2026-04-04T10:30:00Z"
}
```

### 6. Send Outreach via Social Platform
```bash
curl -X POST http://localhost:3001/social-integrations/outreach \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "candidate-123",
    "jobId": "job-456",
    "platform": "WHATSAPP",
    "messageType": "JOB_ALERT",
    "metadata": {
      "jobTitle": "Senior Developer"
    }
  }'
```

### 7. Send LinkedIn Invitation
```bash
curl -X POST http://localhost:3001/social-integrations/linkedin/invite \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "candidate-123",
    "linkedinUrl": "https://linkedin.com/in/john-doe",
    "messageType": "CONNECTION_REQUEST"
  }'
```

### 8. Get Outreach History
```bash
curl -X GET "http://localhost:3001/social-integrations/outreach/candidate-123" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Query Parameters:**
- `platform` (optional): Filter by WHATSAPP, GITHUB, LEETCODE, or LINKEDIN

```bash
# Filter by WhatsApp only
curl -X GET "http://localhost:3001/social-integrations/outreach/candidate-123?platform=WHATSAPP" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Testing with Postman

### Import Collection
1. Create a new Postman collection
2. Add these endpoints with the following configuration:

**Environment Variables:**
```json
{
  "base_url": "http://localhost:3001",
  "token": "your-jwt-token-here",
  "candidate_id": "candidate-123",
  "job_id": "job-456"
}
```

### Make Requests
Use `{{base_url}}`, `{{token}}`, etc. in your requests to reference environment variables.

---

## Common Response Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 500 | Server Error |

---

## Error Response Format

```json
{
  "statusCode": 400,
  "message": "Bad Request",
  "error": "Validation failed"
}
```

---

## Tips for Testing

1. **Get a JWT Token**: Login first to get a token
   ```bash
   curl -X POST http://localhost:3001/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"user@example.com","password":"password"}'
   ```

2. **Use Postman/Insomnia**: These tools make API testing easier
3. **Check Database**: Use Prisma Studio to verify data
   ```bash
   npx prisma studio
   ```

4. **Monitor Logs**: Check backend console for debug messages
5. **Test Incrementally**: Test one feature at a time

---

## Automation Scripts

### Python Script for Testing
```python
import requests
import json

BASE_URL = "http://localhost:3001"
TOKEN = "your-token-here"

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "Content-Type": "application/json"
}

# Test AI Candidate
response = requests.post(
    f"{BASE_URL}/ai-candidates/analyze/candidate-123",
    json={"jobId": "job-456"},
    headers=headers
)
print(response.json())
```

### Node.js Script for Testing
```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:3001',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'Content-Type': 'application/json'
  }
});

async function testAICandidates() {
  try {
    const response = await api.post('/ai-candidates/analyze/candidate-123', {
      jobId: 'job-456'
    });
    console.log(response.data);
  } catch (error) {
    console.error(error.response.data);
  }
}

testAICandidates();
```
