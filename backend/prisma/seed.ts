import { PrismaClient, Role, UserStatus } from "@prisma/client";
import * as argon2 from "argon2";
const prisma = new PrismaClient();
async function main() {
  console.log("Seeding database...");
  const passwordHash = await argon2.hash("Admin@1234");
  await prisma.user.upsert({
    where: { email: "admin@rms.com" },
    update: {},
    create: { email: "admin@rms.com", passwordHash, firstName: "Super", lastName: "Admin", role: Role.SUPER_ADMIN, status: UserStatus.ACTIVE },
  });
  await prisma.user.upsert({
    where: { email: "recruiter@rms.com" },
    update: {},
    create: { email: "recruiter@rms.com", passwordHash, firstName: "Jane", lastName: "Recruiter", role: Role.RECRUITER, status: UserStatus.ACTIVE, department: "Talent Acquisition" },
  });
  await prisma.user.upsert({
    where: { email: "manager@rms.com" },
    update: {},
    create: { email: "manager@rms.com", passwordHash, firstName: "John", lastName: "Manager", role: Role.HIRING_MANAGER, status: UserStatus.ACTIVE, department: "Engineering" },
  });
  console.log("Done! Users: admin@rms.com | recruiter@rms.com | manager@rms.com");
  console.log("Password for all: Admin@1234");
}
main().catch(console.error).finally(() => prisma.$disconnect());
