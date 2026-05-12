# AI-Powered RMS Features Setup Guide

## Overview
This guide covers the setup for the following features added to your RMS:
1. **AI-based Candidate Filtering** - Analyze candidates using OpenAI
2. **ChatGPT Integration for Smarter Matching** - Intelligent job-candidate matching
3. **NextGen AI Search** - Fast talent discovery powered by AI
4. **Social Media Integrations** - WhatsApp, GitHub, LeetCode, and LinkedIn outreach

---

## Architecture Overview

### Backend Modules
- **ai-candidates**: Candidate filtering and AI scoring
- **ai-matching**: GPT-based job-candidate matching
- **social-integrations**: Social media outreach management
- **integrations**: External API service providers

### Frontend Components
- `AIDashboard.tsx` - Main dashboard with tabbed interface
- `AICandidateFilter.tsx` - Filter candidates by AI scores
- `AIMatchingResults.tsx` - View and manage AI-based matches
- `SocialOutreach.tsx` - Send outreach via multiple platforms

### Database Models (Prisma)
- `CandidateProfile` - Social media profiles (GitHub, LeetCode, LinkedIn, WhatsApp)
- `AIScore` - AI-generated candidate scores and analysis
- `AIMatching` - ChatGPT-based job-candidate matching results
- `SocialOutreach` - Track all outreach attempts and responses
- `IntegrationConfig` - Store API configurations

---

## 1. Setup OpenAI/ChatGPT Integration

### Prerequisites
- OpenAI account (https://platform.openai.com)
- API key with access to GPT-4 Turbo

### Steps
1. Create an API key:
   - Go to OpenAI Dashboard → API Keys
   - Create new secret key
   - Copy and save securely

2. Update `.env`:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```

3. The system will automatically use GPT-4 for:
   - Analyzing candidate profiles
   - Generating matching scores
   - Creating intelligent recommendations

---

## 2. Setup GitHub Integration

### Prerequisites
- GitHub account
- GitHub Personal Access Token

### Steps
1. Create GitHub Token:
   - Go to GitHub Settings → Developer Settings → Personal Access Tokens
   - Create new token with `public_repo` and `user:email` scopes
   - Copy token

2. Update `.env`:
   ```
   GITHUB_API_KEY=ghp_your-token-here
   ```

3. API Endpoint:
   ```bash
   POST /social-integrations/github/fetch
   {
     "username": "github-username",
     "candidateId": "candidate-id"
   }
   ```

4. Data Retrieved:
   - Repository statistics
   - Programming languages
   - Public contributions
   - Followers/Following

---

## 3. Setup LeetCode Integration

### Prerequisites
- LeetCode account (no token needed, uses GraphQL API)

### Steps
1. Configure in `.env`:
   ```
   # No special configuration needed - uses public LeetCode GraphQL API
   ```

2. API Endpoint:
   ```bash
   POST /social-integrations/leetcode/fetch
   {
     "username": "leetcode-username",
     "candidateId": "candidate-id"
   }
   ```

3. Data Retrieved:
   - Easy/Medium/Hard problem solutions
   - Total problems solved
   - Contest ratings
   - User profile info

---

## 4. Setup WhatsApp Integration (Twilio)

### Prerequisites
- Twilio account (https://www.twilio.com)
- Twilio WhatsApp sandbox enabled

### Steps
1. Create Twilio Account and Setup WhatsApp:
   - Sign up at Twilio.com
   - Navigate to Messaging → WhatsApp
   - Create WhatsApp sandbox
   - Get Account SID and Auth Token
   - Get WhatsApp number

2. Update `.env`:
   ```
   TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   TWILIO_AUTH_TOKEN=your-auth-token
   TWILIO_WHATSAPP_NUMBER=+your-twilio-number
   ```

3. Install Twilio SDK:
   ```bash
   npm install twilio
   ```

4. API Endpoints:
   ```bash
   # Send outreach via WhatsApp
   POST /social-integrations/outreach
   {
     "candidateId": "id",
     "platform": "WHATSAPP",
     "messageType": "JOB_ALERT"
   }

   # Direct message
   POST /social-integrations/whatsapp/send
   {
     "phoneNumber": "+1234567890",
     "message": "Your message here"
   }
   ```

5. Template Messages Available:
   - `JOB_ALERT` - New job opportunity notification
   - `INTERVIEW_INVITE` - Interview invitation
   - `OFFER_LETTER` - Job offer notification
   - `FOLLOW_UP` - Follow-up message
   - `STUDY_RESOURCES` - Interview preparation resources

---

## 5. Setup LinkedIn Integration

### Prerequisites
- LinkedIn App registration
- OAuth 2.0 credentials

### Steps
1. Register LinkedIn App:
   - Go to LinkedIn Developer Portal
   - Create new app
   - Get Client ID and Secret
   - Set redirect URI

2. Update `.env`:
   ```
   LINKEDIN_CLIENT_ID=your-client-id
   LINKEDIN_CLIENT_SECRET=your-client-secret
   LINKEDIN_REDIRECT_URI=http://localhost:3001/auth/linkedin/callback
   ```

3. API Endpoints:
   ```bash
   # Get authorization URL
   GET /social-integrations/linkedin/auth

   # Send connection invite
   POST /social-integrations/linkedin/invite
   {
     "candidateId": "id",
     "messageType": "CONNECTION_REQUEST"
   }

   # Sync LinkedIn profile
   POST /social-integrations/profile
   {
     "candidateId": "id",
     "linkedinUrl": "https://linkedin.com/in/username"
   }
   ```

4. Features:
   - Connection requests with personalized messages
   - Profile verification and syncing
   - Direct messaging (manual for now)

---

## 6. Database Migration

### Steps
1. Create migration:
   ```bash
   npx prisma migrate dev --name "add_ai_features"
   ```

2. Verify schema changes:
   ```bash
   npx prisma studio
   ```

---

## API Endpoints Reference

### AI Candidates
```
POST   /ai-candidates/score - Generate AI score
POST   /ai-candidates/analyze/:candidateId - Analyze candidate
GET    /ai-candidates/filter - Filter by AI score
GET    /ai-candidates/top/:jobId - Get top candidates
GET    /ai-candidates/history/:candidateId - View scoring history
```

### AI Matching
```
POST   /ai-matching - Create matching record
POST   /ai-matching/match/:candidateId/:jobId - Match to specific job
POST   /ai-matching/bulk - Bulk match candidates
GET    /ai-matching/find - Find matches with filters
GET    /ai-matching/job/:jobId - Get job matches
GET    /ai-matching/candidate/:candidateId - Get candidate matches
```

### Social Integrations
```
POST   /social-integrations/profile - Create/update social profile
GET    /social-integrations/profile/:candidateId - Get social profile
POST   /social-integrations/outreach - Send outreach
POST   /social-integrations/github/fetch - Fetch GitHub stats
POST   /social-integrations/leetcode/fetch - Fetch LeetCode stats
POST   /social-integrations/whatsapp/send - Send WhatsApp message
POST   /social-integrations/linkedin/invite - Send LinkedIn invite
GET    /social-integrations/outreach/:candidateId - Get outreach history
```

---

## Frontend Usage Examples

### Import Components
```typescript
import { AIDashboard } from '@/components/ai/AIDashboard';
import { AICandidateFilter } from '@/components/ai/AICandidateFilter';
import { AIMatchingResults } from '@/components/ai/AIMatchingResults';
import { SocialOutreach } from '@/components/ai/SocialOutreach';
```

### Use in Page
```tsx
export default function CandidatesPage() {
  return (
    <div>
      <AIDashboard />
    </div>
  );
}
```

---

## Testing the Features

### Test AI Candidate Filtering
```bash
curl -X POST http://localhost:3001/ai-candidates/analyze/candidate-id \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jobId":"job-id"}'
```

### Test GitHub Integration
```bash
curl -X POST http://localhost:3001/social-integrations/github/fetch \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"username":"torvalds","candidateId":"candidate-id"}'
```

### Test WhatsApp
```bash
curl -X POST http://localhost:3001/social-integrations/whatsapp/send \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+1234567890","message":"Hi there!"}'
```

---

## Troubleshooting

### OpenAI API Errors
- Verify API key is valid and has GPT-4 access
- Check rate limits (3,500 RPM for GPT-4)
- Ensure OPENAI_API_KEY is in .env

### GitHub API Rate Limits
- Authenticated requests: 5,000 per hour
- Add delay between requests if hitting limits
- Use pagination for large datasets

### Twilio WhatsApp Setup
- Ensure WhatsApp sandbox is active
- Verify phone number format (+country-code)
- Check that sender number is from Twilio account

### LinkedIn OAuth Issues
- Verify redirect URI matches exactly
- Check client ID and secret are correct
- Clear browser cookies if issues persist

---

## Performance Optimization

### Caching Strategy
- Cache GitHub/LeetCode stats for 24 hours
- Cache AI scores for 7 days (unless refreshed manually)
- Use Redis for frequently accessed data

### Batch Operations
- Use bulk matching for large job postings
- Process outreach in background jobs
- Implement rate limiting on external APIs

---

## Security Considerations

1. **API Keys**: Never commit .env files with real keys
2. **Rate Limiting**: Implement per-user and per-IP limits
3. **CORS**: Configure CORS properly for frontend access
4. **Validation**: Validate all input before API calls
5. **Encryption**: Store sensitive data encrypted

---

## Future Enhancements

1. Machine learning model fine-tuning for better matching
2. Real-time LinkedIn messaging integration
3. AI-powered interview scheduling
4. Candidate feedback analysis
5. Skill assessment automation
6. Career path recommendations
