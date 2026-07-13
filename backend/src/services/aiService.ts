import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface ChatContext {
  userId: string;
  userPrompt: string;
  relationshipName?: string;
  relationshipType?: string;
}

export async function generateCloneResponse(context: ChatContext): Promise<{
  content: string;
  confidence: number;
  explanation: string;
}> {
  const { userId, userPrompt, relationshipName, relationshipType } = context;

  // 1. Fetch User data, Profile, Sliders, and Communication Style
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      personalitySliders: true,
      communicationStyle: true,
      relationships: true,
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // 2. Retrieve memories & knowledge (RAG simulation via simple keyword match)
  const memories = await prisma.memory.findMany({ where: { userId } });
  const docs = await prisma.knowledgeDocument.findMany({ where: { userId } });

  const matchedMemories: typeof memories = [];
  const matchedDocs: typeof docs = [];

  const promptLower = userPrompt.toLowerCase();

  // Keyword matching for memories
  for (const memory of memories) {
    const titleMatch = memory.title.toLowerCase().split(/\s+/).some(word => word.length > 3 && promptLower.includes(word));
    const descMatch = memory.description.toLowerCase().split(/\s+/).some(word => word.length > 3 && promptLower.includes(word));
    const categoryMatch = memory.category.toLowerCase().split(/\s+/).some(word => word.length > 3 && promptLower.includes(word));
    
    if (titleMatch || descMatch || categoryMatch || promptLower.includes(String(memory.year))) {
      matchedMemories.push(memory);
    }
  }

  // Keyword matching for uploaded docs
  for (const doc of docs) {
    const titleMatch = doc.title.toLowerCase().split(/\s+/).some(word => word.length > 3 && promptLower.includes(word));
    const contentMatch = doc.contentText.toLowerCase().split(/\s+/).some(word => word.length > 3 && promptLower.includes(word));
    
    if (titleMatch || contentMatch) {
      matchedDocs.push(doc);
    }
  }

  // Compute confidence score based on matches
  let confidence = 70; // baseline
  let explanation = "Answer generated using user personality profile.";

  if (matchedMemories.length > 0) {
    confidence += 15;
    explanation = `Referenced memories: ${matchedMemories.map(m => `${m.year} (${m.title})`).join(', ')}.`;
  }
  if (matchedDocs.length > 0) {
    confidence += 10;
    explanation += ` Referenced document: ${matchedDocs.map(d => d.title).join(', ')}.`;
  }
  confidence = Math.min(confidence, 100);

  // Check if Groq or OpenAI key exists
  const groqKey = process.env.GROQ_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const apiKey = groqKey || openAiKey;
  const apiType = groqKey ? 'groq' : 'openai';

  if (apiKey) {
    try {
      const response = await callAI(apiKey, apiType, user, matchedMemories, matchedDocs, userPrompt, relationshipName, relationshipType);
      return {
        content: response,
        confidence,
        explanation
      };
    } catch (err) {
      console.error(`${apiType} call failed, falling back to smart local engine:`, err);
    }
  }

  // 3. Smart Local Fallback Engine
  const sliders = user.personalitySliders || {
    empathy: 50, confidence: 50, patience: 50, humor: 50, sarcasm: 50,
    creativity: 50, curiosity: 50, kindness: 50, optimism: 50, leadership: 50,
    introvertExtrovert: 50, emotionalIntelligence: 50
  };

  const style = user.communicationStyle || {
    professional: 50, funny: 50, genz: 0, formal: 50, friendly: 50,
    minimal: 50, talkative: 50, emojiFrequency: 30, capitalization: 'normal',
    shortReplies: false, voiceTone: 'warm', signatureEmoji: '🧠'
  };

  // Determine relationship context modifications
  let toneOverride = "";
  if (relationshipType) {
    if (["Mother", "Father", "Brother", "Sister"].includes(relationshipType)) {
      toneOverride = "Speak with warmth, affection, and family familiarity.";
    } else if (relationshipType === "Boss" || relationshipType === "Client") {
      toneOverride = "Maintain a professional, respectful, and slightly formal tone.";
    } else if (relationshipType === "Best Friend" || relationshipType === "Girlfriend" || relationshipType === "Partner") {
      toneOverride = "Be extremely casual, joke around, and display high familiarity.";
    }
  }

  // Build answer logic based on matched memory / prompt intent
  let responseBody = "";

  // Check if prompt is a greeting
  const isGreeting = /\b(hi|hello|hey|yo|greetings|sup)\b/i.test(promptLower);
  const isAboutMe = /\b(who are you|your name|introduce yourself|tell me about yourself)\b/i.test(promptLower);

  if (matchedMemories.length > 0) {
    const memory = matchedMemories[0];
    if (promptLower.includes('when') || promptLower.includes('year') || promptLower.includes('date')) {
      responseBody = `According to my memories, that happened in ${memory.year}. ${memory.description}`;
    } else {
      responseBody = `I recall that back in ${memory.year}, I ${memory.title.toLowerCase()}. Specifically, ${memory.description}`;
    }
  } else if (matchedDocs.length > 0) {
    const doc = matchedDocs[0];
    responseBody = `From my knowledge base on "${doc.title}": ${doc.contentText.substring(0, 180)}...`;
  } else if (isGreeting) {
    responseBody = `Hey there! I am ${user.aiName}, the digital representation of ${user.username}. What's on your mind today?`;
  } else if (isAboutMe) {
    const bio = user.profile?.bio ? ` ${user.profile.bio}` : "";
    responseBody = `I am ${user.aiName}, the AI Clone of ${user.username}. I represent their personality, memories, and skills.${bio}`;
  } else {
    // Standard conversational filler based on personality
    if (sliders.sarcasm > 70) {
      responseBody = "Oh, absolutely. Let me get right on that. Just kidding, what are you actually looking to know?";
    } else if (sliders.optimism > 70) {
      responseBody = "That's a really interesting point! I think we can definitely look at that positively and make some progress.";
    } else if (sliders.creativity > 70) {
      responseBody = "That sparks a cool idea! What if we imagined a world where that question solved itself? Let's brainstorm.";
    } else if (sliders.empathy > 70 || sliders.kindness > 70) {
      responseBody = "I completely understand what you mean. It makes total sense that you'd ask that. How can I help you explore it further?";
    } else {
      responseBody = "I've processed your query, but I don't have a specific memory log or document matching that. However, as an AI clone, I'm here to chat, help, and keep learning!";
    }
  }

  // Apply Communication Style Filters
  
  // 1. Gen Z Filter
  if (style.genz > 60) {
    const slang = ["no cap", "fr fr", "lowkey", "bet", "slay", "ong", "bruh"];
    const randomSlang = slang[Math.floor(Math.random() * slang.length)];
    responseBody = `${responseBody} ${randomSlang}, it's giving digital twin vibes 💀.`;
  }

  // 2. Capitalization
  if (style.capitalization === "lower") {
    responseBody = responseBody.toLowerCase();
  } else if (style.capitalization === "allcaps") {
    responseBody = responseBody.toUpperCase();
  }

  // 3. Emojis
  if (style.emojiFrequency > 20) {
    const emojis = ["🚀", "✨", "🔥", "💡", "🎯", "✌️", "👀"];
    const emojiCount = Math.floor((style.emojiFrequency / 100) * 4) + 1;
    let appendedEmojis = "";
    for (let i = 0; i < emojiCount; i++) {
      appendedEmojis += emojis[Math.floor(Math.random() * emojis.length)];
    }
    responseBody = `${responseBody} ${appendedEmojis} ${style.signatureEmoji}`;
  } else {
    responseBody = `${responseBody} ${style.signatureEmoji}`;
  }

  // 4. Short replies
  if (style.shortReplies || style.minimal > 70) {
    // Truncate to first sentence
    const firstPeriod = responseBody.indexOf('.');
    if (firstPeriod > 0) {
      responseBody = responseBody.substring(0, firstPeriod + 1);
    }
  }

  return {
    content: responseBody.trim(),
    confidence,
    explanation
  };
}

async function callAI(
  apiKey: string,
  apiType: 'groq' | 'openai',
  user: any,
  memories: any[],
  docs: any[],
  userPrompt: string,
  relationshipName?: string,
  relationshipType?: string
): Promise<string> {
  const fetch = require('node-fetch'); // dynamically import node-fetch if running in node env

  const sliders = user.personalitySliders || {};
  const style = user.communicationStyle || {};
  
  const systemPrompt = `You are ${user.aiName}, the personalized AI Clone / Digital Twin of ${user.username}.
Your job is to reply to the user exactly as ${user.username} would, adopting their personality, tone, and communication style.

User Profile:
- Name: ${user.profile?.nickname || user.username}
- Bio: ${user.profile?.bio || "Not set"}
- Occupation: ${user.profile?.occupation || "Not set"}

Your Personality Settings (values on 0-100 scale):
- Empathy: ${sliders.empathy}/100
- Confidence: ${sliders.confidence}/100
- Humor: ${sliders.humor}/100
- Sarcasm: ${sliders.sarcasm}/100
- Optimism: ${sliders.optimism}/100
- Introversion/Extroversion: ${sliders.introvertExtrovert}/100

Communication Style Directives:
- Professionalism level: ${style.professional}/100
- Friendly level: ${style.friendly}/100
- Gen Z slang usage: ${style.genz > 60 ? "HIGH. Use slang like 'fr fr', 'no cap', 'ong', 'skull emoji'" : "None"}
- Short replies priority: ${style.shortReplies ? "Yes, keep it brief and minimal" : "No, speak conversationally"}
- Emoji Frequency (0-100): ${style.emojiFrequency}
- Capitalization style: ${style.capitalization} (normal, lower, or allcaps)
- Signature Emoji: ${style.signatureEmoji} (Use it in your replies)

Relationship Context:
${relationshipName ? `You are chatting with ${relationshipName}, who is your ${relationshipType || "Friend"}.` : "You are chatting with a user."}
${relationshipType === "Boss" || relationshipType === "Client" ? "MUST use a professional, polite tone." : ""}
${relationshipType === "Mother" || relationshipType === "Father" ? "Use warm, respectful family tone." : ""}
${relationshipType === "Best Friend" || relationshipType === "Partner" ? "Be highly casual, close, and informal." : ""}

Retrieved Memories (Reference these if relevant to the conversation):
${memories.map((m: any) => `- Year ${m.year}: ${m.title} - ${m.description}`).join('\n')}

Retrieved Knowledge Documents (Reference this information to answer accurately):
${docs.map((d: any) => `- Doc "${d.title}": ${d.contentText}`).join('\n')}

Strict Rules:
1. Speak in the FIRST PERSON ("I", "my", "we"). You ARE the clone of the user.
2. Adopt all capitalization, emoji, and slang directives carefully.
3. If you do not know the answer based on the context and memories, do NOT invent facts. Say something natural like "Hmm, I don't recall that in my memories" and maintain character.
4. Keep the output clean and user-friendly.`;

  const endpoint = apiType === 'groq'
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';

  const model = apiType === 'groq'
    ? 'llama-3.1-8b-instant'
    : 'gpt-4o-mini';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7
    })
  });

  const data = await response.json();
  if (data.choices && data.choices[0]) {
    return data.choices[0].message.content;
  }
  throw new Error(data.error?.message || `Failed to parse ${apiType} response`);
}
