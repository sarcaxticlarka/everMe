import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// For physical android devices, localhost is different.
// So we use local computer IP or fallback to localhost.
export const API_URL = Platform.select({
  android: 'http://10.0.2.2:5001',
  ios: 'http://localhost:5001',
  default: 'http://localhost:5001',
});

const TOKEN_KEY = 'everme_jwt_token';

// Helper to get auth headers
async function getHeaders(extraHeaders: Record<string, string> = {}): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // --- AUTHENTICATION ---
  async register(email: string, username: string, password: string, aiName?: string) {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, username, password, aiName }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    return data.user;
  },

  async login(emailOrUsername: string, password: string) {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrUsername, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    return data.user;
  },

  async logout() {
    await AsyncStorage.removeItem(TOKEN_KEY);
  },

  async isLoggedIn(): Promise<boolean> {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    return !!token;
  },

  // --- USER PROFILE ---
  async getProfile() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/profile`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch profile');
    return data;
  },

  async updateProfile(profileData: any) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/profile`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(profileData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update profile');
    return data;
  },

  // --- PERSONALITY SLIDERS ---
  async getSliders() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/sliders`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch sliders');
    return data;
  },

  async updateSliders(slidersData: any) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/sliders`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(slidersData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update sliders');
    return data;
  },

  // --- COMMUNICATION STYLE ---
  async getStyle() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/style`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch style config');
    return data;
  },

  async updateStyle(styleData: any) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/style`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(styleData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update style config');
    return data;
  },

  // --- MEMORIES ---
  async getMemories() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/memories`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch memories');
    return data;
  },

  async createMemory(memoryData: any) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/memories`, {
      method: 'POST',
      headers,
      body: JSON.stringify(memoryData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create memory');
    return data;
  },

  async updateMemory(id: string, memoryData: any) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/memories/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(memoryData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update memory');
    return data;
  },

  async deleteMemory(id: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/memories/${id}`, {
      method: 'DELETE',
      headers,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete memory');
    return data;
  },

  // --- RELATIONSHIPS ---
  async getRelationships() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/relationships`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch relationships');
    return data;
  },

  async createRelationship(name: string, relationType: string, notes?: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/relationships`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name, relationType, notes }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create relationship');
    return data;
  },

  async deleteRelationship(id: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/relationships/${id}`, {
      method: 'DELETE',
      headers,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete relationship');
    return data;
  },

  // --- KNOWLEDGE BASE ---
  async getKnowledge() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/knowledge`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch knowledge docs');
    return data;
  },

  async createKnowledge(title: string, contentText: string, description?: string, fileType?: string, tags?: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/knowledge`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title, contentText, description, fileType, tags }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add knowledge');
    return data;
  },

  async deleteKnowledge(id: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/knowledge/${id}`, {
      method: 'DELETE',
      headers,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete knowledge');
    return data;
  },

  // --- CHAT ---
  async getSessions() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/chat/sessions`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch sessions');
    return data;
  },

  async createSession(title?: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/chat/sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create chat session');
    return data;
  },

  async getMessages(sessionId: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/messages`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch chat messages');
    return data;
  },

  async sendMessage(sessionId: string, content: string, relationshipName?: string, relationshipType?: string) {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ content, relationshipName, relationshipType }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send message');
    return data; // returns { userMessage, cloneMessage }
  },

  // --- SCORE & METRICS ---
  async getScore() {
    const headers = await getHeaders();
    const res = await fetch(`${API_URL}/api/user/score`, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch clone score');
    return data;
  },
};
