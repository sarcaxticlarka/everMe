import { PrismaClient } from '@prisma/client';

const API_URL = 'http://localhost:5001';
const prisma = new PrismaClient();

async function runTests() {
  console.log("Beginning endpoint integration tests...");

  // 1. Register
  console.log("Testing registration...");
  const registerRes = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: "integration_test@everme.com",
      username: "int_test",
      password: "password123",
      aiName: "Integration Clone"
    })
  });
  
  let registerData = await registerRes.json() as any;
  if (!registerRes.ok) {
    if (registerData.error && registerData.error.includes("already exists")) {
      console.log("Test user already exists, proceeding to login...");
    } else {
      throw new Error("Registration failed: " + JSON.stringify(registerData));
    }
  } else {
    console.log("Registration PASSED! User ID:", registerData.user.id);
  }

  // 2. Login
  console.log("Testing login...");
  const loginRes = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrUsername: "int_test",
      password: "password123"
    })
  });
  
  const loginData = await loginRes.json() as any;
  if (!loginRes.ok) {
    throw new Error("Login failed: " + JSON.stringify(loginData));
  }
  const token = loginData.token;
  console.log("Login PASSED! JWT Token successfully retrieved.");

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 3. Update Sliders
  console.log("Testing personality sliders update...");
  const sliderRes = await fetch(`${API_URL}/api/user/sliders`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      empathy: 90,
      sarcasm: 80,
      humor: 40
    })
  });
  if (!sliderRes.ok) throw new Error("Slider update failed");
  console.log("Slider update PASSED!");

  // 4. Update Communication Style
  console.log("Testing communication style update...");
  const styleRes = await fetch(`${API_URL}/api/user/style`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      genz: 100,
      emojiFrequency: 80,
      signatureEmoji: "⚡"
    })
  });
  if (!styleRes.ok) throw new Error("Style update failed");
  console.log("Communication style update PASSED!");

  // 5. Create Memory
  console.log("Testing memory log creation...");
  const memoryRes = await fetch(`${API_URL}/api/memories`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: "Won cricket tournament",
      description: "Represented college and scored the winning run in 2018",
      year: 2018,
      category: "Achievement"
    })
  });
  if (!memoryRes.ok) throw new Error("Memory log creation failed");
  const memory = await memoryRes.json() as any;
  console.log("Memory creation PASSED! Memory ID:", memory.id);

  // 6. Create Knowledge Document
  console.log("Testing knowledge upload...");
  const knowledgeRes = await fetch(`${API_URL}/api/knowledge`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: "Favorite foods manual",
      contentText: "Ashu's favorite food is spicy paneer tikka and chocolate lava cake."
    })
  });
  if (!knowledgeRes.ok) throw new Error("Knowledge upload failed");
  console.log("Knowledge upload PASSED!");

  // 7. Create Chat Session
  console.log("Testing chat session creation...");
  const sessionRes = await fetch(`${API_URL}/api/chat/sessions`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ title: "Verification Chat" })
  });
  if (!sessionRes.ok) throw new Error("Session creation failed");
  const session = await sessionRes.json() as any;
  console.log("Chat session creation PASSED! Session ID:", session.id);

  // 8. Send Chat Message & Run AI Clone
  console.log("Testing sending message (triggers RAG memory search & mock AI style filters)...");
  const messageRes = await fetch(`${API_URL}/api/chat/sessions/${session.id}/messages`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      content: "hey do you remember anything about 2018?"
    })
  });
  if (!messageRes.ok) throw new Error("Sending chat message failed");
  const msgResult = await messageRes.json() as any;
  console.log("Message sending PASSED!");
  console.log("User sent: 'hey do you remember anything about 2018?'");
  console.log("Clone replied:", msgResult.cloneMessage.content);
  console.log("Confidence indicator:", msgResult.cloneMessage.confidence + "%");
  console.log("Explanation log:", msgResult.cloneMessage.explanation);

  // 9. Fetch Clone Authenticity Score
  console.log("Testing clone score computation...");
  const scoreRes = await fetch(`${API_URL}/api/user/score`, {
    headers: authHeaders
  });
  if (!scoreRes.ok) throw new Error("Clone score fetch failed");
  const score = await scoreRes.json() as any;
  console.log("Clone Score PASSED! Overall Authenticity score is:", score.overall + "%");

  console.log("All integration tests COMPLETED SUCCESSFULY!");
  process.exit(0);
}

runTests().catch(err => {
  console.error("Integration test FAILED:", err);
  process.exit(1);
});
