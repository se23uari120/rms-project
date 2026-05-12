# AI Features - Dependencies & Requirements

## Backend Dependencies

### Required NPM Packages
```bash
# Add to backend/package.json
npm install axios twilio
```

**Descriptions:**
- **axios** - HTTP client for making API requests to OpenAI, GitHub, LeetCode
- **twilio** - SDK for sending WhatsApp messages via Twilio

### Already Installed (via main project)
- `@nestjs/common` - NestJS framework
- `@nestjs/config` - Configuration management
- `@nestjs/jwt` - JWT authentication
- `@prisma/client` - Prisma ORM client
- `class-validator` - DTO validation
- `class-transformer` - DTO transformation

---

## Frontend Dependencies

All required UI packages should already be in `frontend/package.json`:
- `react` - UI framework
- `typescript` - Type safety
- Tailwind CSS - For styling components

No additional dependencies needed for core features.

---

## External API Requirements

### OpenAI / ChatGPT
- **API**: https://api.openai.com/v1/chat/completions
- **Authentication**: Bearer token
- **Model**: gpt-4-turbo (or latest available)
- **Rate Limit**: 3,500 RPM for GPT-4
- **Cost**: Pay-as-you-go (varies by usage)

### GitHub API
- **API**: https://api.github.com
- **Authentication**: Personal Access Token (PAT)
- **Scopes Needed**: `public_repo`, `user:email`
- **Rate Limit**: 5,000 requests per hour
- **Cost**: Free (with token)

### LeetCode GraphQL API
- **API**: https://leetcode.com/graphql
- **Authentication**: None required (public)
- **Rate Limit**: Reasonable limits for public queries
- **Cost**: Free

### Twilio (WhatsApp)
- **API**: https://api.twilio.com
- **Authentication**: Account SID + Auth Token
- **Service**: WhatsApp sandbox or production
- **Rate Limit**: Depends on plan
- **Cost**: ~$0.0075 per message (varies by region)

### LinkedIn OAuth
- **API**: https://www.linkedin.com/oauth/v2
- **Authentication**: OAuth 2.0
- **Scopes Needed**: `r_liteprofile`, `r_emailaddress`
- **Rate Limit**: Standard rate limits
- **Cost**: Free (for basic endpoints)

---

## Environment File Setup

### Create `backend/.env`
```bash
cp backend/.env.example backend/.env
```

Required variables:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/rms
OPENAI_API_KEY=sk-...
GITHUB_API_KEY=ghp_...
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=whatsapp:+...
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
LINKEDIN_REDIRECT_URI=http://localhost:3001/auth/linkedin/callback
JWT_SECRET=your-secret-key
NODE_ENV=development
```

---

## Database Schema

### New Models Added
- `CandidateProfile` - Stores social media profiles
- `AIScore` - Stores AI-generated candidate scores
- `AIMatching` - Stores ChatGPT matching results
- `SocialOutreach` - Tracks outreach attempts
- `IntegrationConfig` - Stores API configurations

### Prisma Migration
```bash
cd backend
npx prisma migrate dev --name "add_ai_features"
```

---

## System Requirements

### Minimum Hardware
- **CPU**: 2 cores
- **RAM**: 2GB (4GB recommended)
- **Disk**: 2GB free space

### Software
- **Node.js**: v16.x or higher
- **npm**: v8.x or higher
- **PostgreSQL**: v12 or higher (for main database)
- **Git**: For version control

### Optional
- **Redis**: For caching (recommended for production)
- **Docker**: For containerization

---

## Installation Steps

### 1. Install Backend Dependencies
```bash
cd backend
npm install axios twilio
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Run Database Migration
```bash
npx prisma migrate dev --name "add_ai_features"
npx prisma generate
```

### 4. Start Backend Server
```bash
npm run start:dev
```

### 5. Start Frontend Development Server
```bash
cd frontend
npm run dev
```

---

## Verification Checklist

- [ ] Backend dependencies installed (`npm list axios twilio`)
- [ ] `.env` file created and populated with API keys
- [ ] Database migration completed successfully
- [ ] `prisma/schema.prisma` updated with new models
- [ ] Backend modules created in `src/modules/`
- [ ] Frontend API integration files created
- [ ] Frontend components created
- [ ] Backend server running on `http://localhost:3001`
- [ ] Frontend app running on `http://localhost:3000`

---

## Troubleshooting

### Missing Dependencies
```bash
# Verify installation
npm list axios twilio

# Reinstall if needed
npm install axios twilio --save
```

### Migration Issues
```bash
# Reset database (caution: deletes all data)
npx prisma migrate reset

# Check migration status
npx prisma migrate status
```

### API Key Issues
- Verify all keys in `.env` are correct
- Check that API keys have required permissions
- Ensure rate limits haven't been exceeded

---

## Performance Tips

1. **Caching**: Implement Redis caching for:
   - GitHub profile stats (24-hour cache)
   - LeetCode stats (24-hour cache)
   - AI scores (7-day cache)

2. **Batch Processing**: Use bulk endpoints for:
   - Bulk candidate matching
   - Batch outreach campaigns

3. **Rate Limiting**: Implement per-user rate limits:
   - OpenAI: Max 5 API calls per minute per user
   - GitHub: Max 3 profiles per hour
   - Twilio: Max 10 messages per minute

---

## Cost Estimation (Monthly)

| Service | Features | Est. Cost |
|---------|----------|-----------|
| OpenAI | 1000 analyses/matches | $5-20 |
| Twilio | 1000 WhatsApp messages | $7.50 |
| GitHub | Unlimited (free tier) | $0 |
| LeetCode | Unlimited (free tier) | $0 |
| LinkedIn | Basic integration | $0 |
| **Total** | | **$12.50-27.50** |

*Costs vary based on usage volume and selected plans*
