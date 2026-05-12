import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding test data for AI features...\n");

  // Create users
  console.log("📝 Creating users...");
  const recruiter = await prisma.user.upsert({
    where: { email: "recruiter@rms.local" },
    update: {},
    create: {
      email: "recruiter@rms.local",
      firstName: "John",
      lastName: "Recruiter",
      passwordHash: "hashed_password_123",
      role: "RECRUITER",
      status: "ACTIVE",
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@rms.local" },
    update: {},
    create: {
      email: "admin@rms.local",
      firstName: "Admin",
      lastName: "User",
      passwordHash: "hashed_password_123",
      role: "HR_ADMIN",
      status: "ACTIVE",
    },
  });

  console.log(`  ✓ Created recruiter: ${recruiter.email}`);
  console.log(`  ✓ Created admin: ${admin.email}\n`);

  // Create job postings
  console.log("💼 Creating job postings...");
  const job1 = await prisma.job.upsert({
    where: { id: "job-1" },
    update: {},
    create: {
      id: "job-1",
      title: "Senior Backend Developer",
      description: "Looking for experienced backend developer with Node.js and NestJS expertise",
      requirements: "Node.js, NestJS, TypeScript, PostgreSQL, REST APIs",
      department: "Engineering",
      location: "Remote",
      jobType: "FULL_TIME",
      experienceLevel: "SENIOR",
      minSalary: 120000,
      maxSalary: 150000,
      currency: "USD",
      status: "OPEN",
      approvalStatus: "APPROVED",
      createdById: recruiter.id,
    },
  });

  const job2 = await prisma.job.upsert({
    where: { id: "job-2" },
    update: {},
    create: {
      id: "job-2",
      title: "Frontend React Developer",
      description: "Expert React developer needed for modern web applications",
      requirements: "React, TypeScript, Tailwind CSS, Vite, REST APIs",
      department: "Engineering",
      location: "Remote",
      jobType: "FULL_TIME",
      experienceLevel: "MID",
      minSalary: 100000,
      maxSalary: 130000,
      currency: "USD",
      status: "OPEN",
      approvalStatus: "APPROVED",
      createdById: recruiter.id,
    },
  });

  const job3 = await prisma.job.upsert({
    where: { id: "job-3" },
    update: {},
    create: {
      id: "job-3",
      title: "DevOps Engineer",
      description: "DevOps specialist for cloud infrastructure and CI/CD pipelines",
      requirements: "Kubernetes, Docker, CI/CD, AWS, Linux",
      department: "Infrastructure",
      location: "Remote",
      jobType: "FULL_TIME",
      experienceLevel: "SENIOR",
      minSalary: 110000,
      maxSalary: 140000,
      currency: "USD",
      status: "OPEN",
      approvalStatus: "APPROVED",
      createdById: recruiter.id,
    },
  });

  console.log(`  ✓ Created 3 job postings\n`);

  // Create candidates
  console.log("👥 Creating candidates...");
  const candidate1 = await prisma.candidate.upsert({
    where: { id: "cand-1" },
    update: {},
    create: {
      id: "cand-1",
      firstName: "Alice",
      lastName: "Johnson",
      email: "alice.johnson@example.com",
      phone: "+1-555-0101",
      currentTitle: "Senior Backend Engineer",
      currentCompany: "Tech Corp",
      skills: ["Node.js", "NestJS", "TypeScript", "PostgreSQL", "AWS"],
      totalExperience: 7,
      expectedSalary: 150000,
      currency: "USD",
      linkedinUrl: "https://linkedin.com/in/alice-johnson",
      portfolioUrl: "https://alice-johnson.dev",
      resumeUrl: "https://example.com/alice-resume.pdf",
      source: "LINKEDIN",
      rating: 5,
      createdById: recruiter.id,
    },
  });

  const candidate2 = await prisma.candidate.upsert({
    where: { id: "cand-2" },
    update: {},
    create: {
      id: "cand-2",
      firstName: "Bob",
      lastName: "Smith",
      email: "bob.smith@example.com",
      phone: "+1-555-0102",
      currentTitle: "React Developer",
      currentCompany: "Web Solutions Inc",
      skills: ["React", "Vue.js", "TypeScript", "CSS", "JavaScript"],
      totalExperience: 5,
      expectedSalary: 120000,
      currency: "USD",
      linkedinUrl: "https://linkedin.com/in/bob-smith",
      portfolioUrl: "https://bobsmith.dev",
      resumeUrl: "https://example.com/bob-resume.pdf",
      source: "LINKEDIN",
      rating: 4,
      createdById: recruiter.id,
    },
  });

  const candidate3 = await prisma.candidate.upsert({
    where: { id: "cand-3" },
    update: {},
    create: {
      id: "cand-3",
      firstName: "Carol",
      lastName: "Davis",
      email: "carol.davis@example.com",
      phone: "+1-555-0103",
      currentTitle: "DevOps Engineer",
      currentCompany: "Cloud Systems",
      skills: ["Kubernetes", "Docker", "Terraform", "AWS", "Jenkins"],
      totalExperience: 6,
      expectedSalary: 140000,
      currency: "USD",
      linkedinUrl: "https://linkedin.com/in/carol-davis",
      portfolioUrl: "https://carol-devops.dev",
      resumeUrl: "https://example.com/carol-resume.pdf",
      source: "LINKEDIN",
      rating: 5,
      createdById: recruiter.id,
    },
  });

  const candidate4 = await prisma.candidate.upsert({
    where: { id: "cand-4" },
    update: {},
    create: {
      id: "cand-4",
      firstName: "David",
      lastName: "Wilson",
      email: "david.wilson@example.com",
      phone: "+1-555-0104",
      currentTitle: "Full Stack Developer",
      currentCompany: "StartUp XYZ",
      skills: ["React", "Node.js", "MongoDB", "AWS", "Docker"],
      totalExperience: 4,
      expectedSalary: 100000,
      currency: "USD",
      linkedinUrl: "https://linkedin.com/in/david-wilson",
      portfolioUrl: "https://davidwilson.dev",
      resumeUrl: "https://example.com/david-resume.pdf",
      source: "REFERRAL",
      rating: 4,
      createdById: recruiter.id,
    },
  });

  console.log(`  ✓ Created 4 test candidates\n`);

  // Create candidate profiles for social integrations
  console.log("🔗 Creating social profiles...");
  const profile1 = await prisma.candidateProfile.upsert({
    where: { candidateId: candidate1.id },
    update: {},
    create: {
      candidateId: candidate1.id,
      githubUsername: "alice-johnson",
      githubUrl: "https://github.com/alice-johnson",
      linkedinUrl: "https://linkedin.com/in/alice-johnson",
      leetcodeUsername: "alice_johnson",
      leetcodeUrl: "https://leetcode.com/alice_johnson",
    },
  });

  const profile2 = await prisma.candidateProfile.upsert({
    where: { candidateId: candidate2.id },
    update: {},
    create: {
      candidateId: candidate2.id,
      githubUsername: "bob-smith-dev",
      githubUrl: "https://github.com/bob-smith-dev",
      linkedinUrl: "https://linkedin.com/in/bob-smith",
      leetcodeUsername: "bob_smith",
      leetcodeUrl: "https://leetcode.com/bob_smith",
    },
  });

  const profile3 = await prisma.candidateProfile.upsert({
    where: { candidateId: candidate3.id },
    update: {},
    create: {
      candidateId: candidate3.id,
      githubUsername: "carol-devops",
      githubUrl: "https://github.com/carol-devops",
      linkedinUrl: "https://linkedin.com/in/carol-davis",
    },
  });

  console.log(`  ✓ Created social profiles\n`);

  console.log("✅ Test data seeded successfully!\n");
  console.log("📊 Summary:");
  console.log(`   • ${1} Recruiters`);
  console.log(`   • ${1} Admins`);
  console.log(`   • ${3} Jobs posted`);
  console.log(`   • ${4} Candidates added`);
  console.log(`   • ${3} Social profiles created\n`);

  console.log("🚀 Next steps:");
  console.log("   1. Add API keys to backend/.env (OPENAI_API_KEY, GITHUB_TOKEN, etc.)");
  console.log("   2. Test endpoints at http://localhost:3001/api/docs");
  console.log("   3. Access frontend at http://localhost:5173\n");

  console.log("🧪 Test the AI features:");
  console.log("   POST /api/ai-candidates/score    - Score candidates");
  console.log("   POST /api/ai-matching             - Match candidates to jobs");
  console.log("   GET  /api/ai-candidates/filter   - Filter with AI");
  console.log("   POST /api/social-integrations    - Fetch social profiles\n");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
