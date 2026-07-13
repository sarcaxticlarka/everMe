import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log("Testing Prisma DB connectivity...");
  
  // Clear any existing test user
  await prisma.user.deleteMany({ where: { email: "test@everme.com" } });
  
  const hashedPassword = await bcrypt.hash("password123", 10);
  
  // Create user
  const user = await prisma.user.create({
    data: {
      email: "test@everme.com",
      username: "testuser",
      password: hashedPassword,
      aiName: "Testy Clone",
      profile: {
        create: {
          nickname: "Testy",
          bio: "Just a verification test clone"
        }
      },
      personalitySliders: {
        create: {
          empathy: 80,
          sarcasm: 90
        }
      },
      communicationStyle: {
        create: {
          signatureEmoji: "🧪"
        }
      }
    }
  });
  
  console.log("User created successfully:", user.id);
  
  // Create memory
  const memory = await prisma.memory.create({
    data: {
      userId: user.id,
      title: "Learned React",
      description: "Built first react app in the year 2021",
      year: 2021
    }
  });
  
  console.log("Memory created successfully:", memory.title);
  
  // Create chat session
  const session = await prisma.chatSession.create({
    data: {
      userId: user.id,
      title: "Test Chat"
    }
  });
  
  console.log("Session created successfully:", session.id);
  
  // Fetch everything back
  const userCount = await prisma.user.count();
  const memoriesCount = await prisma.memory.count();
  
  console.log(`Verification statistics: ${userCount} users, ${memoriesCount} memories.`);
  console.log("Database verification PASSED!");
}

main()
  .catch((e) => {
    console.error("Verification FAILED:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
