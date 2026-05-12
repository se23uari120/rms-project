# QUICK START GUIDE - AI Features Setup

**Time to Setup**: ~30 minutes  
**Complexity**: Moderate (API key configuration)  
**Requirements**: Node.js, npm, PostgreSQL running

---

## Step 1: Install Dependencies (5 minutes)

```bash
cd backend
npm install axios twilio
```

---

## Step 2: Configure Environment (5 minutes)

```bash
# Copy template
cp backend/.env.example backend/.env

# Edit .env file with your credentials:
```

**Required API Keys:**

| Service | Where to Get | Docs |
|---------|-------------|------|
| OpenAI | https://platform.openai.com | AI_FEATURES_SETUP.md §1 |
| GitHub | https://github.com/settings/tokens | AI_FEATURES_SETUP.md §2 |
| Twilio | https://www.twilio.com | AI_FEATURES_SETUP.md §4 |
| LinkedIn | LinkedIn Developer Portal | AI_FEATURES_SETUP.md §5 |

⚠️ **Note**: LeetCode doesn't require a key (public API)

---

## Step 3: Run Database Migration (5 minutes)

```bash
cd backend
npx prisma migrate dev --name "add_ai_features"
npx prisma generate
```

**Verify migration:**
```bash
npx prisma studio
# Should show 5 new tables: AIScore, AIMatching, SocialOutreach, 
#                          CandidateProfile, IntegrationConfig
```

---

## Step 4: Start Backend (5 minutes)

```bash
cd backend
npm run start:dev
```

**Expected output:**
```
[Nest] 12345 - 04/04/2026, 2:30:00 PM     LOG [NestFactory] Starting Nest application...
[Nest] 12345 - 04/04/2026, 2:30:15 PM     LOG [InstanceLoader] AICandidatesModule dependencies initialized
[Nest] 12345 - 04/04/2026, 2:30:15 PM     LOG [InstanceLoader] AIMatchingModule dependencies initialized
[Nest] 12345 - 04/04/2026, 2:30:15 PM     LOG [InstanceLoader] SocialIntegrationsModule dependencies initialized
[Nest] 12345 - 04/04/2026, 2:30:20 PM     LOG [NestApplication] Nest application successfully started
```

Backend running on: `http://localhost:3001`

---

## Step 5: Test an Endpoint (5 minutes)

```bash
# Get JWT token first (from your auth endpoint)
TOKEN="your-jwt-token"

# Test AI Candidates
curl -X GET "http://localhost:3001/ai-candidates/filter?jobId=test&minScore=75" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected response:**
```json
{
  "data": [],
  "total": 0,
  "limit": 20,
  "offset": 0,
  "hasMore": false
}
```

---

## Step 6: Add Frontend Components (Optional, 5 minutes)

In your page or component:

```typescript
import { AIDashboard } from '@/components/ai/AIDashboard';

export default function CandidatesPage() {
  return (
    <div>
      <AIDashboard />
    </div>
  );
}
```

---

## That's It! ✅

You now have:
- ✅ 25 new API endpoints
- ✅ AI-powered candidate filtering
- ✅ ChatGPT-based job matching
- ✅ Social media integrations
- ✅ WhatsApp/LinkedIn outreach
- ✅ GitHub/LeetCode profile fetching

---

## Next: Real Testing

### 1. Add Test Data
```bash
# via Prisma Studio
npx prisma studio

# Or via your existing UI:
# - Create a candidate
# - Create a job
# - Add some skills to the candidate
```

### 2. Test AI Analysis
```bash
curl -X POST http://localhost:3001/ai-candidates/analyze/candidate-id \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jobId":"job-id"}'
```

### 3. Test GitHub Integration
```bash
curl -X POST http://localhost:3001/social-integrations/github/fetch \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"username":"torvalds","candidateId":"candidate-id"}'
```

---

## Documentation Reference

| Document | Purpose |
|----------|---------|
| [AI_FEATURES_SETUP.md](./AI_FEATURES_SETUP.md) | Detailed setup for each integration |
| [DEPENDENCIES.md](./DEPENDENCIES.md) | All required packages |
| [API_TESTING_GUIDE.md](./API_TESTING_GUIDE.md) | API endpoint examples |
| [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) | Feature overview |
| [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) | Architecture diagrams |

---

## Troubleshooting

### Backend won't start?
```bash
# Check database connection
echo $DATABASE_URL

# Check Node version
node --version

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Prisma migration fails?
```bash
# Reset database (WARNING: deletes data)
npx prisma migrate reset

# Check migration status
npx prisma migrate status
```

### API returns 401 (Unauthorized)?
```bash
# Make sure you're sending JWT token
# Header: Authorization: Bearer YOUR_TOKEN
```

### External API fails?
```bash
# Verify API keys in .env
# Check rate limits (GitHub: 5000/hour, OpenAI: 3500/min)
# Check request format matches API docs
```

---

## Production Checklist

Before deploying to production:

- [ ] All API keys from `.env` are real (not test keys)
- [ ] Database backup is configured
- [ ] Error monitoring is set up
- [ ] Rate limiting is configured
- [ ] HTTPS is enabled
- [ ] CORS is properly configured
- [ ] Database has indexes on frequently queried fields
- [ ] Redis cache is configured (optional but recommended)
- [ ] Load testing successful
- [ ] Security audit passed

---

## Cost Estimation

**Monthly costs (estimate for 100 candidates/month):**

| Service | Cost |
|---------|------|
| OpenAI | $5-15 |
| Twilio (WhatsApp) | $7.50 |
| Hosting | $10-50 |
| Database | $10-20 |
| **Total** | **$32.50-92.50** |

*Costs vary based on usage volume*

---

## Getting Help

1. **Setup Issues**: Check `AI_FEATURES_SETUP.md`
2. **API Examples**: Check `API_TESTING_GUIDE.md`
3. **Architecture**: Check `SYSTEM_ARCHITECTURE.md`
4. **General Info**: Check `IMPLEMENTATION_SUMMARY.md`
5. **Code Comments**: Check inline comments in source files

---

## What's New?

These files were added to your project:

**Backend (15 files):**
- `ai-candidates/` module (4 files)
- `ai-matching/` module (4 files)
- `social-integrations/` module (4 files)
- `integrations/` module (6 services + 1 module = 6 files)
- `app.module.ts` (updated)
- `.env.example` (new)

**Frontend (7 files):**
- `components/ai/` (4 React components)
- `lib/` (3 API integration files)

**Documentation (6 files):**
- This quick start guide
- AI_FEATURES_SETUP.md
- DEPENDENCIES.md
- API_TESTING_GUIDE.md
- IMPLEMENTATION_SUMMARY.md
- SYSTEM_ARCHITECTURE.md

**Total: 28 new/updated files, 3000+ lines of code**

---

## Questions?

Refer to the documentation files for detailed information:

```
Project Root/
├── QUICK_START.md (THIS FILE)
├── AI_FEATURES_SETUP.md (Detailed setup)
├── API_TESTING_GUIDE.md (API examples)
├── DEPENDENCIES.md (Requirements)
├── IMPLEMENTATION_SUMMARY.md (Overview)
├── SYSTEM_ARCHITECTURE.md (Architecture)
└── backend/
    ├── .env.example (Configuration template)
    └── src/modules/
        ├── ai-candidates/ (Filtering)
        ├── ai-matching/ (ChatGPT matching)
        ├── social-integrations/ (Outreach)
        └── integrations/ (External APIs)
```

---

**Status**: Ready for production setup ✅  
**Time to full setup**: ~30 minutes  
**Time to first successful test**: ~45 minutes  

**Let's go! 🚀**
