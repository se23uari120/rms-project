# System Architecture Diagram

## Overview
```
┌─────────────────────────────────────────────────────────────────────────┐
│                         RMS AI-POWERED RECRUITMENT SYSTEM               │
└─────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────┐                ┌──────────────────────────┐
│                               │                │                          │
│      Frontend (React)         │                │    External Services     │
│                               │                │                          │
│  ┌─────────────────────────┐  │                │  ┌──────────────────┐    │
│  │ AIDashboard             │  │                │  │ OpenAI (GPT-4)   │    │
│  ├─────────────────────────┤  │                │  │ -Analyze cand.   │    │
│  │ • AI Filters            │  │                │  │ -Match jobs      │    │
│  │ • Smart Matching View   │  │      HTTP      │  └──────────────────┘    │
│  │ • Social Outreach UI    │  │◄──────────────►│                          │
│  └─────────────────────────┘  │       /api     │  ┌──────────────────┐    │
│                               │                │  │ GitHub API       │    │
│  ┌─────────────────────────┐  │                │  │ -Repository stats│    │
│  │ API Integration Layer   │  │                │  │ -Languages       │    │
│  ├─────────────────────────┤  │                │  └──────────────────┘    │
│  │ • ai-candidates.api.ts  │  │                │                          │
│  │ • ai-matching.api.ts    │  │                │  ┌──────────────────┐    │
│  │ • social-integ.api.ts   │  │                │  │ LeetCode API     │    │
│  └─────────────────────────┘  │                │  │ -Problem counts  │    │
│                               │                │  │ -Skill levels    │    │
│   http://localhost:3000       │                │  └──────────────────┘    │
└───────────────────────────────┘                │                          │
                                                  │  ┌──────────────────┐    │
                                                  │  │ Twilio WhatsApp  │    │
                                                  │  │ -Send messages   │    │
                                                  │  │ -Track responses │    │
                          API Gateway             │  └──────────────────┘    │
                          (port 3001)             │                          │
                                                  │  ┌──────────────────┐    │
                          ┌───────────────────┐   │  │ LinkedIn OAuth   │    │
                          │  NestJS Backend   │   │  │ -Connections     │    │
                          └───────────────────┘   │  │ -Messages        │    │
                                                  │  └──────────────────┘    │
┌────────────────────────────────────────────────┴──────────────────────────┐
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                      NestJS Api Layer                               │ │
│  ├──────────────────────────────────────────────────────────────────────┤ │
│  │                                                                      │ │
│  │  ┌─────────────────┐   ┌─────────────────┐   ┌────────────────┐   │ │
│  │  │AICandidateCtrl  │   │AIMatchingCtrl   │   │SocialIntegCtrl │   │ │
│  │  └────────┬────────┘   └────────┬────────┘   └────────┬───────┘   │ │
│  │           │                     │                     │           │ │
│  │  ┌────────▼────────┐   ┌────────▼────────┐   ┌────────▼───────┐  │ │
│  │  │AICandidateSvc   │   │AIMatchingSvc    │   │SocialIntegSvc  │  │ │
│  │  └────────┬────────┘   └────────┬────────┘   └────────┬───────┘  │ │
│  │           │                     │                     │           │ │
│  │  ┌────────▼──────────────────────▼──────────────────┐ │           │ │
│  │  │        Integrations Module                       │ │           │ │
│  │  ├──────────────────────────────────────────────────┤ │           │ │
│  │  │ • OpenAIService      • GitHubService            │ │           │ │
│  │  │ • LeetCodeService    • WhatsAppService          │ │           │ │
│  │  │ • LinkedInService                               │ │           │ │
│  │  └────────┬────────────────────────────────────────┘ │           │ │
│  │           │                                          │           │ │
│  └───────────┼──────────────────────────────────────────┘           │ │
│              │                                                       │ │
│              │                                                       │ │
│  ┌───────────▼──────────────────────────────────────────────────┐  │ │
│  │              Prisma ORM Layer                               │  │ │
│  ├──────────────────────────────────────────────────────────────┤  │ │
│  │ DTOs & Data Transfer Objects                          │  │ │
│  │ Query Builders & Data Access                          │  │ │
│  └──────────────────────────────────────────────────────────────┘  │ │
│                                                                      │ │
└──────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘


┌────────────────────────────────────────────────────────────────────────┐
│                          Database Layer                               │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  PostgreSQL Database                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐   │
│  │ User             │  │ Candidate        │  │ Job              │   │
│  │ - id             │  │ - id             │  │ - id             │   │
│  │ - email          │  │ - firstName      │  │ - title          │   │
│  │ - role           │  │ - skills         │  │ - requirements   │   │
│  └──────────────────┘  └────────┬─────────┘  └──────────────────┘   │
│                                  │                                    │
│  ┌───────────────────────────────▼──────────────────┐                │
│  │ NEW: CandidateProfile                           │                │
│  │ - candidateId (FK)                              │                │
│  │ - githubUsername/Url + githubStats              │                │
│  │ - leetcodeUsername/Url + leetcodeStats          │                │
│  │ - linkedinUrl + linkedinId                      │                │
│  │ - whatsappNumber                                │                │
│  └────────────────────┬───────────────────────────┘                │
│                       │                                             │
│  ┌────────────────────▼──────┐  ┌──────────────────────────────┐  │
│  │ NEW: AIScore              │  │ NEW: AIMatching              │  │
│  │ - candidateId (FK)        │  │ - candidateId (FK)           │  │
│  │ - jobId (FK)              │  │ - jobId (FK)                 │  │
│  │ - overallScore (0-100)    │  │ - matchScore (0-100)         │  │
│  │ - technicalScore          │  │ - matchProbability          │  │
│  │ - experienceScore         │  │ - reasoning                  │  │
│  │ - skillsMatch             │  │ - recommendations            │  │
│  │ - cultureFit              │  └──────────────────────────────┘  │
│  │ - analysis                │                                     │
│  └──────────────────────────┘                                      │
│                                                                    │
│  ┌──────────────────────────┐   ┌──────────────────────────┐     │
│  │ NEW: SocialOutreach      │   │ NEW: IntegrationConfig   │     │
│  │ - candidateId (FK)       │   │ - integrationName        │     │
│  │ - jobId (FK)             │   │ - apiKey (encrypted)     │     │
│  │ - platform (enum)        │   │ - apiSecret              │     │
│  │ - messageType            │   │ - webhookUrl             │     │
│  │ - messageContent         │   │ - isActive               │     │
│  │ - status                 │   │ - config (JSON)          │     │
│  │ - sentAt                 │   │ - lastSyncedAt           │     │
│  │ - response               │   └──────────────────────────┘     │
│  └──────────────────────────┘                                    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Data Flow: AI Candidate Filtering

```
User selects Job
    │
    ▼
POST /ai-candidates/filter
    │
    ▼
AICandidateCotroller.filterCandidates()
    │
    ├─► AIScoreService.filterCandidates()
    │     │
    │     ├─► Query Prisma for AIScores by jobId
    │     │
    │     └─► Return sorted by score
    │
    └─► Filter View Renders Results

```

## Data Flow: ChatGPT Smart Matching

```
User clicks "Bulk Match"
    │
    ▼
POST /ai-matching/bulk
    │
    ▼
AIMatchingController.bulkMatch()
    │
    ├─► Load top 50 candidates
    │
    ├─► For each candidate:
    │   ├─► OpenAIService.matchCandidateToJob()
    │   │   ├─► Build matching prompt
    │   │   ├─► Call OpenAI API
    │   │   └─► Parse response
    │   │
    │   └─► AIMatchingService.createMatching()
    │       └─► Save to database
    │
    └─► Return matching results

```

## Data Flow: WhatsApp Outreach

```
User sends WhatsApp message
    │
    ▼
POST /social-integrations/outreach
    │
    ▼
SocialIntegrationsController.sendOutreach()
    │
    ├─► Get candidate & profile data
    │
    ├─► WhatsAppService.sendMessage()
    │   ├─► Initialize Twilio client
    │   ├─► Send to WhatsApp number
    │   └─► Return messageId + status
    │
    ├─► SocialOutreachService.trackOutreach()
    │   └─► Save to database
    │
    └─► Return outreach record

```

## Component Interaction: Frontend

```
AIDashboard (Main)
    │
    ├─► Tab 1: Filtering
    │   └─► AICandidateFilter
    │       ├─► Calls aiCandidatesApi.filterCandidates()
    │       └─► Displays scored candidates
    │
    ├─► Tab 2: Matching
    │   └─► AIMatchingResults
    │       ├─► Calls aiMatchingApi.bulkMatch()
    │       ├─► Calls aiMatchingApi.getJobMatches()
    │       └─► Displays matched candidates
    │
    └─► Tab 3: Outreach
        └─► SocialOutreach
            ├─► Fetches GitHub stats
            ├─► Fetches LeetCode stats
            ├─► Sends WhatsApp messages
            └─► Sends LinkedIn invites

```

## Integration Points with External APIs

```
┌───────────────┐
│ OpenAI API    │ ◄── gpt-4-turbo model
│ /v1/chat/completions
└───────┬───────┘
        │ Uses: Bearer token
        │ Rate: 3,500 RPM
        │ Cost: Pay-per-use
        │
        ▼
OpenAIService (NestJS)
        │
        ├─► analyzeCandidate() ─► AIScore model
        │
        └─► matchCandidateToJob() ─► AIMatching model

┌──────────────┐
│ GitHub API   │ ◄── api.github.com
│ /users/{user}
└──────┬──────┘
       │ Uses: Personal Access Token
       │ Rate: 5,000/hour
       │ Cost: Free
       │
       ▼
GitHubService (Nestjs)
       │
       └─► fetchUserStats() ─► CandidateProfile.githubStats

┌──────────────────────┐
│ LeetCode GraphQL      │ ◄── leetcode.com/graphql
│ matchedUser query     │
└──────┬───────────────┘
       │ Uses: None (public)
       │ Rate: Reasonable limits
       │ Cost: Free
       │
       ▼
LeetCodeService (NestJS)
       │
       └─► fetchUserStats() ─► CandidateProfile.leetcodeStats

┌──────────────┐
│ Twilio API   │ ◄── api.twilio.com
│ /Messages    │
└──────┬──────┘
       │ Uses: Account SID + Auth Token
       │ Rate: Depends on plan
       │ Cost: ~$0.0075/message
       │
       ▼
WhatsAppService (NestJS)
       │
       └─► sendMessage() ─► SocialOutreach model

┌────────────────┐
│ LinkedIn OAuth │ ◄── linkedin.com/oauth/v2
│                │
└────────┬───────┘
         │ Uses: Client ID + Secret
         │ Rate: Standard rate limits
         │ Cost: Free (basic)
         │
         ▼
LinkedInService (NestJS)
         │
         └─► sendInvitation() ─► SocialOutreach model
```

## Scalability Architecture

```
Load Balancer
    │
    ├─► Backend Instance 1 (3001)
    │   └─► Process API Requests
    │
    ├─► Backend Instance 2 (3002)
    │   └─► Process API Requests
    │
    └─► Backend Instance N (300N)
        └─► Process API Requests
            │
            ├─► All instances connect to:
            │   ├─► PostgreSQL (Shared database)
            │   ├─► Redis (Optional cache layer)
            │   └─► External APIs
            │
            └─► Bulk operations queue in Background Jobs
```

## Deployment Architecture (Future)

```
┌──────────────────────────────────────────────────────┐
│                Docker Container                       │
├──────────────────────────────────────────────────────┤
│                                                      │
│  ┌─────────────────────────────────────────────┐   │
│  │ NestJS Backend (3001)                       │   │
│  │ • AI Candidates Module                      │   │
│  │ • AI Matching Module                        │   │
│  │ • Social Integrations Module                │   │
│  │ • Integrations Module                       │   │
│  └─────────────────────────────────────────────┘   │
│                                                      │
└──────────────────────────────────────────────────────┘
        │
        ├─► Connected to PostgreSQL Database
        ├─► Connected to Redis Cache
        ├─► Connected to External APIs
        └─► Exposed via API Gateway / Load Balancer

┌──────────────────────────────────────────────────────┐
│                Docker Container                       │
├──────────────────────────────────────────────────────┤
│                                                      │
│  ┌─────────────────────────────────────────────┐   │
│  │ React Frontend (3000)                       │   │
│  │ • AI Dashboard                              │   │
│  │ • Candidate Filter Component                │   │
│  │ • Matching Results Component                │   │
│  │ • Social Outreach Component                 │   │
│  └─────────────────────────────────────────────┘   │
│                                                      │
└──────────────────────────────────────────────────────┘
        │
        └─► Deployed to CDN / Web Server
```
