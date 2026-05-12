# 🎯 Free API Testing Guide

## Free Credentials to Get (No Credit Card Required)

### 1. GitHub Token ⭐ (HIGHEST PRIORITY - Easiest)

**Steps:**
1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Give it a name: `RMS-Test`
4. Check boxes:
   - ✅ `read:user`
   - ✅ `public_repo`
5. Click "Generate token"
6. Copy the token (starts with `ghp_`)

**Add to backend/.env:**
```
GITHUB_TOKEN=ghp_your_copied_token_here
```

**Test this endpoint (once you have token):**
```bash
# Fetch candidate's GitHub stats
POST /api/social-integrations/github/fetch
```

---

### 2. LinkedIn Credentials (Free Tier Available)

**Steps:**
1. Go to https://www.linkedin.com/developers/apps
2. Click "Create app"
3. Fill in app details:
   - App name: RMS Test
   - LinkedIn Page: (your company page or create one)
   - Legal agreement: Accept
4. Once created, go to "Auth" tab
5. Copy:
   - Client ID
   - Client Secret

**Add to backend/.env:**
```
LINKEDIN_CLIENT_ID=your_client_id_here
LINKEDIN_CLIENT_SECRET=your_client_secret_here
```

**Test this endpoint (once you have credentials):**
```bash
# Send LinkedIn invitation to candidate
POST /api/social-integrations/linkedin/invite
```

---

## ✅ What You Can Test WITHOUT Any Paid APIs

### Basic Operations (No API Keys Needed)
```bash
# 1. Register a new user
POST /api/auth/register
Body: {
  "email": "test@example.com",
  "firstName": "Test",
  "lastName": "User",
  "password": "TestPassword123!"
}

# 2. Login (get JWT token)
POST /api/auth/login
Body: {
  "email": "recruiter@rms.local",
  "password": "your-password"
}

# 3. Create a new job
POST /api/jobs
Headers: Authorization: Bearer YOUR_JWT_TOKEN
Body: {
  "title": "Senior Engineer",
  "department": "Engineering",
  "location": "Remote",
  "jobType": "FULL_TIME",
  "experienceLevel": "SENIOR"
}

# 4. Get all candidates
GET /api/candidates
Headers: Authorization: Bearer YOUR_JWT_TOKEN

# 5. Create a new candidate
POST /api/candidates
Headers: Authorization: Bearer YOUR_JWT_TOKEN
Body: {
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "skills": ["JavaScript", "React"],
  "totalExperience": 5
}
```

---

## With FREE Credentials Only

### You CAN Test:
- ✅ **GitHub Stats Fetching** - Fetch real GitHub data from any public profile
- ✅ **LinkedIn Invitations** - Send LinkedIn connection requests (free tier)
- ✅ **API Response Structure** - See how data is formatted
- ✅ **Error Handling** - Test what happens if something goes wrong

### You CANNOT Test:
- ❌ **AI Candidate Scoring** - Requires OpenAI ($)
- ❌ **ChatGPT Job Matching** - Requires OpenAI ($)
- ❌ **WhatsApp Messaging** - Requires Twilio ($)

---

## Step-by-Step: Testing with Free Credentials

### Step 1: Get GitHub Token (5 minutes)
Go to https://github.com/settings/tokens → Create token → Copy

### Step 2: Get LinkedIn Credentials (10 minutes)
Go to https://www.linkedin.com/developers/apps → Create app → Copy credentials

### Step 3: Update Your .env File
```bash
# backend/.env
GITHUB_TOKEN=ghp_your_token_here
LINKEDIN_CLIENT_ID=your_id_here
LINKEDIN_CLIENT_SECRET=your_secret_here
```

### Step 4: Restart Backend
```bash
# Terminal - stop current backend (Ctrl+C)
cd backend
npm run start:dev

# You should see:
# RMS Backend running on http://localhost:3001
```

### Step 5: Test GitHub Endpoint
```bash
# 1. Get JWT token via login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "recruiter@rms.local",
    "password": "your-password"
  }'

# 2. Copy the "accessToken" from response

# 3. Test GitHub stats (replace TOKEN and username)
curl -X POST http://localhost:3001/api/social-integrations/github/fetch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "candidateId": "cand-1",
    "githubUsername": "alice-johnson"
  }'

# Expected response:
# {
#   "candidateId": "cand-1",
#   "platform": "GITHUB",
#   "stats": {
#     "repositories": 42,
#     "stars": 1250,
#     "followers": 350,
#     ...
#   }
# }
```

---

## 🎂 Free Yet Powerful

Even with free credentials, you can:
- ✅ Test your backend architecture
- ✅ Verify API endpoints work
- ✅ Fetch real GitHub data
- ✅ Send LinkedIn invitations
- ✅ Test database integration
- ✅ Verify JWT authentication
- ✅ Check CORS configuration

**The only thing you'll miss is AI features** (which require OpenAI).

---

## When You're Ready to Add OpenAI

If you want to test the AI features later:
1. Sign up at https://platform.openai.com
2. Add credit card (you get $5 free to start)
3. Get API key
4. Add to .env: `OPENAI_API_KEY=sk_...`
5. Restart backend
6. Test AI endpoints:
   - POST /api/ai-candidates/score
   - POST /api/ai-matching

---

## Testing Checklist

### Free Testing (Today)
- [ ] Get GitHub token
- [ ] Get LinkedIn credentials  
- [ ] Add to .env
- [ ] Restart backend
- [ ] Test GitHub endpoint
- [ ] Test LinkedIn endpoint
- [ ] Test basic auth/user endpoints

### Paid Testing (Optional Later)
- [ ] Sign up for OpenAI
- [ ] Add API key to .env
- [ ] Test AI scoring endpoint
- [ ] Test AI matching endpoint
- [ ] Sign up for Twilio
- [ ] Test WhatsApp endpoint

---

**Ready to get your free credentials? Start with GitHub—it takes 5 minutes!**
