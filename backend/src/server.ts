import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { generateCloneResponse } from './services/aiService';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'everme-secret-token-key-change-it-later';

app.use(cors());
app.use(express.json());

// --- AUTH MIDDLEWARE ---
interface AuthRequest extends Request {
  userId?: string;
}

const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.userId = decoded.userId;
    next();
  });
};

// --- AUTH ROUTERS ---

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { email, password, username, aiName } = req.body;

  if (!email || !password || !username) {
    return res.status(400).json({ error: 'Email, password, and username are required' });
  }

  try {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email or username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        username,
        aiName: aiName || `${username}'s Clone`,
        profile: {
          create: {
            nickname: username,
            bio: "I am a new EverMe clone, ready to learn!"
          }
        },
        personalitySliders: {
          create: {
            empathy: 50,
            confidence: 60,
            patience: 50,
            humor: 50,
            sarcasm: 20,
            creativity: 60,
            curiosity: 70,
            kindness: 60,
            optimism: 60,
            leadership: 50,
            introvertExtrovert: 50,
            emotionalIntelligence: 60
          }
        },
        communicationStyle: {
          create: {
            professional: 40,
            funny: 50,
            genz: 0,
            formal: 30,
            friendly: 70,
            minimal: 30,
            talkative: 60,
            emojiFrequency: 40,
            capitalization: "normal",
            shortReplies: false,
            voiceTone: "warm",
            signatureEmoji: "🧠"
          }
        }
      }
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        aiName: user.aiName
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { emailOrUsername, password } = req.body;

  if (!emailOrUsername || !password) {
    return res.status(400).json({ error: 'Email/username and password are required' });
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrUsername },
          { username: emailOrUsername }
        ]
      }
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        aiName: user.aiName
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- PROFILE & SETTINGS ---

app.get('/api/user/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: req.userId }
    });
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { username: true, email: true, aiName: true, profilePhoto: true }
    });
    res.json({ ...user, ...profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/user/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { nickname, age, occupation, education, religion, gender, pronouns, location, timezone, birthday, relationshipStatus, bio, aiName, profilePhoto } = req.body;

  try {
    // Update User aiName / profilePhoto
    if (aiName || profilePhoto) {
      await prisma.user.update({
        where: { id: req.userId },
        data: {
          ...(aiName && { aiName }),
          ...(profilePhoto && { profilePhoto })
        }
      });
    }

    const profile = await prisma.profile.update({
      where: { userId: req.userId },
      data: {
        nickname,
        age: age ? parseInt(age) : undefined,
        occupation,
        education,
        religion,
        gender,
        pronouns,
        location,
        timezone,
        birthday,
        relationshipStatus,
        bio
      }
    });

    res.json({ message: 'Profile updated successfully', profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/user/sliders', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const sliders = await prisma.personalitySlider.findUnique({
      where: { userId: req.userId }
    });
    res.json(sliders);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/user/sliders', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { empathy, confidence, patience, humor, sarcasm, creativity, curiosity, kindness, optimism, leadership, introvertExtrovert, emotionalIntelligence } = req.body;

  try {
    const sliders = await prisma.personalitySlider.update({
      where: { userId: req.userId },
      data: {
        empathy,
        confidence,
        patience,
        humor,
        sarcasm,
        creativity,
        curiosity,
        kindness,
        optimism,
        leadership,
        introvertExtrovert,
        emotionalIntelligence
      }
    });
    res.json({ message: 'Sliders updated successfully', sliders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/user/style', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const style = await prisma.communicationStyle.findUnique({
      where: { userId: req.userId }
    });
    res.json(style);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/user/style', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { professional, funny, genz, formal, friendly, minimal, talkative, emojiFrequency, capitalization, shortReplies, voiceTone, signatureEmoji } = req.body;

  try {
    const style = await prisma.communicationStyle.update({
      where: { userId: req.userId },
      data: {
        professional,
        funny,
        genz,
        formal,
        friendly,
        minimal,
        talkative,
        emojiFrequency,
        capitalization,
        shortReplies,
        voiceTone,
        signatureEmoji
      }
    });
    res.json({ message: 'Style updated successfully', style });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- MEMORIES ENDPOINTS ---

app.get('/api/memories', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const memories = await prisma.memory.findMany({
      where: { userId: req.userId },
      orderBy: { year: 'asc' }
    });
    res.json(memories);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/memories', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { title, description, year, category, importance, confidence, emotion, date, location, privacy, isLocked, isPinned } = req.body;

  if (!title || !description || !year) {
    return res.status(400).json({ error: 'Title, description, and year are required' });
  }

  try {
    const memory = await prisma.memory.create({
      data: {
        userId: req.userId!,
        title,
        description,
        year: parseInt(year),
        category: category || 'Life Event',
        importance: importance ? parseInt(importance) : 50,
        confidence: confidence ? parseInt(confidence) : 90,
        emotion: emotion || 'neutral',
        date,
        location,
        privacy: privacy || 'Private',
        isLocked: !!isLocked,
        isPinned: !!isPinned
      }
    });
    res.status(201).json(memory);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/memories/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { title, description, year, category, importance, confidence, emotion, date, location, privacy, isLocked, isPinned } = req.body;
  const { id } = req.params;

  try {
    const memory = await prisma.memory.update({
      where: { id, userId: req.userId },
      data: {
        title,
        description,
        year: year ? parseInt(year) : undefined,
        category,
        importance: importance ? parseInt(importance) : undefined,
        confidence: confidence ? parseInt(confidence) : undefined,
        emotion,
        date,
        location,
        privacy,
        isLocked,
        isPinned
      }
    });
    res.json(memory);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/memories/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await prisma.memory.delete({
      where: { id, userId: req.userId }
    });
    res.json({ message: 'Memory deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- RELATIONSHIPS ENDPOINTS ---

app.get('/api/relationships', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const relationships = await prisma.relationship.findMany({
      where: { userId: req.userId }
    });
    res.json(relationships);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/relationships', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { name, relationType, notes } = req.body;

  if (!name || !relationType) {
    return res.status(400).json({ error: 'Name and relationType are required' });
  }

  try {
    const relationship = await prisma.relationship.create({
      data: {
        userId: req.userId!,
        name,
        relationType,
        notes: notes || ""
      }
    });
    res.status(201).json(relationship);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/relationships/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await prisma.relationship.delete({
      where: { id, userId: req.userId }
    });
    res.json({ message: 'Relationship deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- KNOWLEDGE ENDPOINTS ---

app.get('/api/knowledge', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const docs = await prisma.knowledgeDocument.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(docs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/knowledge', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { title, description, fileType, contentText, tags } = req.body;

  if (!title || !contentText) {
    return res.status(400).json({ error: 'Title and contentText are required' });
  }

  try {
    const doc = await prisma.knowledgeDocument.create({
      data: {
        userId: req.userId!,
        title,
        description,
        fileType: fileType || 'text',
        contentText,
        tags: tags || ''
      }
    });
    res.status(201).json(doc);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/knowledge/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await prisma.knowledgeDocument.delete({
      where: { id, userId: req.userId }
    });
    res.json({ message: 'Document deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- CHAT ENDPOINTS ---

app.get('/api/chat/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await prisma.chatSession.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(sessions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { title } = req.body;
  try {
    const session = await prisma.chatSession.create({
      data: {
        userId: req.userId!,
        title: title || 'Chat with Clone'
      }
    });
    res.status(201).json(session);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/chat/sessions/:sessionId/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { sessionId } = req.params;
  try {
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId, userId: req.userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!session) {
      return res.status(404).json({ error: 'Chat session not found' });
    }

    res.json(session.messages);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat/sessions/:sessionId/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { sessionId } = req.params;
  const { content, relationshipName, relationshipType } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Message content is required' });
  }

  try {
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId, userId: req.userId }
    });

    if (!session) {
      return res.status(404).json({ error: 'Chat session not found' });
    }

    // 1. Save user's message
    const userMessage = await prisma.chatMessage.create({
      data: {
        chatSessionId: sessionId,
        role: 'user',
        content,
        confidence: 100
      }
    });

    // 2. Generate clone's response
    const cloneResult = await generateCloneResponse({
      userId: req.userId!,
      userPrompt: content,
      relationshipName,
      relationshipType
    });

    // 3. Save clone's response
    const cloneMessage = await prisma.chatMessage.create({
      data: {
        chatSessionId: sessionId,
        role: 'clone',
        content: cloneResult.content,
        confidence: cloneResult.confidence,
        explanation: cloneResult.explanation
      }
    });

    res.status(201).json({
      userMessage,
      cloneMessage
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- CLONE QUALITY SCORE & STATS ---

app.get('/api/user/score', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    
    // Fetch stats
    const memoriesCount = await prisma.memory.count({ where: { userId } });
    const docsCount = await prisma.knowledgeDocument.count({ where: { userId } });
    const relationsCount = await prisma.relationship.count({ where: { userId } });

    const sliders = await prisma.personalitySlider.findUnique({ where: { userId } });
    const style = await prisma.communicationStyle.findUnique({ where: { userId } });
    const profile = await prisma.profile.findUnique({ where: { userId } });

    // Calculate score modules (percentage complete)
    const profileScore = profile && profile.bio && profile.occupation ? 100 : 60;
    
    // personality score based on adjusting sliders away from default 50
    let personalityModCount = 0;
    if (sliders) {
      const keys = ['empathy', 'confidence', 'patience', 'humor', 'sarcasm', 'creativity', 'curiosity', 'kindness', 'optimism', 'leadership'];
      for (const key of keys) {
        if ((sliders as any)[key] !== 50) {
          personalityModCount++;
        }
      }
    }
    const personalityScore = Math.min(60 + (personalityModCount * 5), 100);

    // Knowledge upload score
    const knowledgeScore = Math.min(20 + (docsCount * 20), 100);

    // Voice & Avatar mocks (as described in PRD)
    const voiceScore = 20; // starter mock
    const avatarScore = 0; // starter mock

    const overallScore = Math.round((profileScore + personalityScore + knowledgeScore + voiceScore + avatarScore) / 5);

    res.json({
      overall: overallScore,
      profile: profileScore,
      personality: personalityScore,
      knowledge: knowledgeScore,
      voice: voiceScore,
      avatar: avatarScore,
      stats: {
        memoriesCount,
        docsCount,
        relationsCount
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- INIT SERVER ---
app.listen(PORT, () => {
  console.log(`EverMe local server running on port ${PORT}`);
});
