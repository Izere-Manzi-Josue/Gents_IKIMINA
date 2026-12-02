import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "../lib/auth";

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error("DATABASE_URL is required for seeding.");
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({
    connectionString: url,
  }),
});

async function main() {
  // Clear existing data in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.withdrawal.deleteMany();
  await prisma.penalty.deleteMany();
  await prisma.contribution.deleteMany();
  await prisma.session.deleteMany();
  await prisma.member.deleteMany();
  await prisma.group.deleteMany();

  // Shared password for seeded accounts
  const pass = await hashPassword("ChangeMe123!");

  // Create group
  const g = await prisma.group.create({
    data: {
      name: "Gents IKIMINA for Investment",
      monthlyShare: 20000,
      penaltyAmount: 2000,
      penaltyPercent: 10,
      dueDay: 7,
      currency: "RWF",
      timezone: "Africa/Kigali",
    },
  });

  // Create the provided test accounts.
  const people = [
    ["Wilbrord Ibyimana", "wilbrord@ikimina.rw", "+250780505303", "ADMIN", 0],
    ["Mugisha PK", "mugisha@ikimina.rw", "+250788671361", "MEMBER", 1],
    ["Ismael", "ismael@ikimina.rw", "+250780388339", "MEMBER", 2],
    ["Prince.M", "prince@ikimina.rw", "+250788449823", "MEMBER", 3],
    ["Afrika patrick", "afrika@ikimina.rw", "+250787978682", "MEMBER", 4],
  ] as const;

  for (const [name, email, phone, role, memberNumber] of people) {
    await prisma.member.create({
      data: {
        groupId: g.id,
        name,
        email,
        phone,
        memberNumber,
        role: role as any,
        passwordHash: pass,
      },
    });
  }

  const mugisha = await prisma.member.findFirstOrThrow({
    where: { email: "mugisha@ikimina.rw", role: "MEMBER" },
  });

  // Seed approved contributions
  for (const month of ["2026-01", "2026-02", "2026-03", "2026-06"]) {
    const paymentDate = new Date(`${month}-05T10:00:00Z`);

    await prisma.contribution.create({
      data: {
        groupId: g.id,
        memberId: mugisha.id,
        submissionId: `seed-${month}`,
        month,
        amount: 20000,
        status: "APPROVED",
        method: "MOBILE_MONEY",
        paymentDate,

        // Correct Prisma fields
        submittedAt: paymentDate,
        reviewedAt: paymentDate,
      },
    });
  }

  console.log("");
  console.log("==========================================");
  console.log("Seed complete!");
  console.log("==========================================");
  console.log("");
  console.log("Admin:");
  console.log("Email: wilbrord@ikimina.rw");
  console.log("Password: ChangeMe123!");
  console.log("");
  console.log("Member:");
  console.log("Email: mugisha@ikimina.rw");
  console.log("Password: ChangeMe123!");
  console.log("");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
