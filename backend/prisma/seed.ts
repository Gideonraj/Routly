import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, UserRole, WorkMode } from "@prisma/client";
import { CAREER_CATALOGUE } from "../src/data/careerCatalogue.js";
import {
  CURATED_LEARNING_RESOURCES,
  validateResourceUrl,
} from "../src/data/learningResourceCatalogue.js";
import { CURATED_YOUTUBE_VIDEOS } from "../src/data/youtubeVideoCatalogue.js";

const prisma = new PrismaClient();

async function seedCareerCatalogue() {
  for (const career of CAREER_CATALOGUE) {
    await prisma.careerPath.upsert({
      where: { slug: career.slug },
      create: {
        slug: career.slug,
        title: career.title,
        domain: career.domain,
        description: career.description,
        responsibilities: career.responsibilities,
        requiredSkills: career.requiredSkills,
        preferredSkills: career.preferredSkills,
        typicalRoles: career.typicalRoles,
        learningFocus: career.learningFocus,
      },
      update: {
        title: career.title,
        domain: career.domain,
        description: career.description,
        responsibilities: career.responsibilities,
        requiredSkills: career.requiredSkills,
        preferredSkills: career.preferredSkills,
        typicalRoles: career.typicalRoles,
        learningFocus: career.learningFocus,
      },
    });
  }

  console.log(`Seeded ${CAREER_CATALOGUE.length} career paths (idempotent upsert).`);
}

async function seedLearningResources() {
  for (const res of CURATED_LEARNING_RESOURCES) {
    const check = validateResourceUrl(res.url);
    const verificationStatus = check.valid ? res.verificationStatus : "UNVERIFIED";

    await prisma.learningResource.upsert({
      where: { slug: res.slug },
      create: {
        slug: res.slug,
        title: res.title,
        source: res.source,
        category: res.category,
        url: res.url,
        description: res.description,
        skills: res.skills,
        careerSlugs: res.careerSlugs,
        learningStyles: res.learningStyles,
        verificationStatus,
      },
      update: {
        title: res.title,
        source: res.source,
        category: res.category,
        url: res.url,
        description: res.description,
        skills: res.skills,
        careerSlugs: res.careerSlugs,
        learningStyles: res.learningStyles,
        verificationStatus,
      },
    });
  }

  console.log(`Seeded ${CURATED_LEARNING_RESOURCES.length} learning resources (idempotent upsert).`);

  for (const vid of CURATED_YOUTUBE_VIDEOS) {
    await prisma.learningResource.upsert({
      where: { slug: vid.slug },
      create: {
        slug: vid.slug,
        title: vid.title,
        source: vid.source,
        category: vid.category,
        url: vid.url,
        description: vid.description,
        skills: vid.skills,
        careerSlugs: vid.careerSlugs,
        learningStyles: vid.learningStyles,
        difficulty: vid.difficulty,
        language: vid.language,
        youtubeVideoId: vid.youtubeVideoId,
        channelName: vid.channelName,
        thumbnailUrl: vid.thumbnailUrl,
        duration: vid.duration,
        embeddable: vid.embeddable,
        moduleKeywords: vid.moduleKeywords,
        verificationStatus: vid.verificationStatus,
        lastVerifiedAt: new Date(),
      },
      update: {
        title: vid.title,
        source: vid.source,
        category: vid.category,
        url: vid.url,
        description: vid.description,
        skills: vid.skills,
        careerSlugs: vid.careerSlugs,
        learningStyles: vid.learningStyles,
        difficulty: vid.difficulty,
        language: vid.language,
        youtubeVideoId: vid.youtubeVideoId,
        channelName: vid.channelName,
        thumbnailUrl: vid.thumbnailUrl,
        duration: vid.duration,
        embeddable: vid.embeddable,
        moduleKeywords: vid.moduleKeywords,
        verificationStatus: vid.verificationStatus,
        lastVerifiedAt: new Date(),
      },
    });
  }

  console.log(`Seeded ${CURATED_YOUTUBE_VIDEOS.length} verified YouTube tutorials (idempotent upsert).`);
}

async function seedDemoUser() {
  const demoEmail = "demo.student@routly.local";
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (existing) {
    console.log("Development seed user already exists. Skipping.");
    return;
  }

  const passwordHash = await bcrypt.hash("RoutlyDemo123!", 12);

  await prisma.user.create({
    data: {
      name: "Demo Student",
      email: demoEmail,
      passwordHash,
      role: UserRole.STUDENT,
      isActive: true,
      emailVerified: false,
      studentProfile: {
        create: {
          educationLevel: "Undergraduate",
          institution: "Demo University",
          degree: "B.Tech",
          branch: "Computer Science",
          graduationYear: 2027,
          currentYear: "3rd",
        },
      },
      careerPreference: {
        create: {
          preferredDomains: ["Software Development", "Data Science and AI"],
          preferredRoles: ["Full Stack Developer", "Backend Developer"],
          preferredWorkMode: WorkMode.HYBRID,
          preferredLocations: ["Remote", "Bengaluru"],
          weeklyStudyHours: 14,
        },
      },
    },
  });

  console.log("Development seed user created.");
}

async function main() {
  await seedCareerCatalogue();
  await seedLearningResources();
  await seedDemoUser();
  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err instanceof Error ? err.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
