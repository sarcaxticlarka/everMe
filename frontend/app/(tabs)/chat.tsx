import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Modal, SafeAreaView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import Colors, { EverMeColors } from '../../constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Ionicons } from '@expo/vector-icons';

interface Message {
  id: string;
  role: string;
  content: string;
  confidence: number;
  explanation?: string;
  createdAt: string;
}

export default function ChatScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme || 'dark'];

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  // Relationships context
  const [relations, setRelations] = useState<any[]>([]);
  const [selectedRelation, setSelectedRelation] = useState<any>(null);

  // Explainability modal states
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [selectedMessageInfo, setSelectedMessageInfo] = useState<Message | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  // Fetch sessions, active messages, and relations
  useFocusEffect(
    React.useCallback(() => {
      async function initChat() {
        try {
          const sessionsData = await api.getSessions();
          const relationsData = await api.getRelationships();
          setRelations(relationsData);

          let activeSession = null;
          if (sessionsData.length === 0) {
            // Create a default session if none exists
            activeSession = await api.createSession('Chat with Clone');
            setSessions([activeSession]);
          } else {
            activeSession = sessionsData[0];
            setSessions(sessionsData);
          }

          setCurrentSession(activeSession);

          // Fetch messages for active session
          const messagesData = await api.getMessages(activeSession.id);
          setMessages(messagesData);
          setLoading(false);
          
          // Scroll to bottom
          setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: false }), 200);
        } catch (err: any) {
          Alert.alert('Error', 'Failed to initialize chat interface');
        }
      }
      initChat();
    }, [])
  );

  const handleSendMessage = async () => {
    if (!inputText.trim() || sending || !currentSession) return;

    const userText = inputText.trim();
    setInputText('');
    setSending(true);

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: userText,
      confidence: 100,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const response = await api.sendMessage(
        currentSession.id,
        userText,
        selectedRelation ? selectedRelation.name : undefined,
        selectedRelation ? selectedRelation.relationType : undefined
      );

      // Replace optimistic messages with backend responses
      setMessages(prev => {
        // Remove optimistic message and replace with verified messages
        const filtered = prev.filter(m => m.id !== tempUserMsg.id);
        return [...filtered, response.userMessage, response.cloneMessage];
      });

    } catch (err: any) {
      Alert.alert('Error', 'Failed to send message: ' + err.message);
    } finally {
      setSending(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 150);
    }
  };

  const showExplainability = (message: Message) => {
    setSelectedMessageInfo(message);
    setInfoModalVisible(true);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={themeColors.tint} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
        style={{ flex: 1 }}
      >
        
        {/* Relationship Context Bar */}
        <View style={[styles.contextBar, { borderBottomColor: themeColors.border, backgroundColor: themeColors.card }]}>
          <Text style={[styles.contextLabel, { color: themeColors.textSecondary }]}>Chat Context:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contextScroll}>
            
            {/* Myself option */}
            <TouchableOpacity
              style={[
                styles.contextBadge,
                { borderColor: themeColors.border },
                selectedRelation === null && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
              ]}
              onPress={() => setSelectedRelation(null)}
            >
              <Text style={[styles.contextText, { color: selectedRelation === null ? '#fff' : themeColors.text }]}>
                Standard Tone (Self)
              </Text>
            </TouchableOpacity>

            {/* Relations list */}
            {relations.map((rel) => (
              <TouchableOpacity
                key={rel.id}
                style={[
                  styles.contextBadge,
                  { borderColor: themeColors.border },
                  selectedRelation?.id === rel.id && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                ]}
                onPress={() => setSelectedRelation(rel)}
              >
                <Text style={[styles.contextText, { color: selectedRelation?.id === rel.id ? '#fff' : themeColors.text }]}>
                  {rel.relationType}: {rel.name}
                </Text>
              </TouchableOpacity>
            ))}

          </ScrollView>
        </View>

        {/* Messages List Area */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messageScroll}
          contentContainerStyle={styles.messageContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 ? (
            <View style={styles.startConversationCard}>
              <View style={[styles.startLogo, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
                <Ionicons name="chatbubble-ellipses-outline" size={32} color="#6366F1" />
              </View>
              <Text style={[styles.startTitle, { color: themeColors.text }]}>Interactive Testing Room</Text>
              <Text style={[styles.startDesc, { color: themeColors.textSecondary }]}>
                Say hello to your twin! Try toggling relationship cards above to test how your twin shifts its vocabulary.
              </Text>
            </View>
          ) : (
            messages.map((message) => {
              const isUser = message.role === 'user';
              
              return (
                <View 
                  key={message.id} 
                  style={[
                    styles.messageRow, 
                    isUser ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }
                  ]}
                >
                  <View 
                    style={[
                      styles.bubble, 
                      isUser 
                        ? [styles.userBubble, { backgroundColor: themeColors.tint }]
                        : [styles.cloneBubble, { backgroundColor: themeColors.card, borderColor: themeColors.border }]
                    ]}
                  >
                    
                    {/* Bubble Text */}
                    <Text style={[styles.bubbleText, { color: isUser ? '#fff' : themeColors.text }]}>
                      {message.content}
                    </Text>

                    {/* Confidence Indicator (for Clone) */}
                    {!isUser && (
                      <View style={styles.confidenceRow}>
                        <View style={[styles.confidenceBadge, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F1F5F9' }]}>
                          <Text style={[styles.confidenceText, { color: themeColors.accent }]}>
                            {message.confidence}% match
                          </Text>
                        </View>
                        
                        {message.explanation && (
                          <TouchableOpacity style={styles.infoBtn} onPress={() => showExplainability(message)}>
                            <Ionicons name="information-circle-outline" size={14} color={themeColors.textSecondary} />
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                  </View>
                </View>
              );
            })
          )}

          {/* Typing / Loading state */}
          {sending && (
            <View style={[styles.messageRow, { justifyContent: 'flex-start' }]}>
              <View style={[styles.bubble, styles.cloneBubble, { backgroundColor: themeColors.card, borderColor: themeColors.border, flexDirection: 'row', alignItems: 'center' }]}>
                <ActivityIndicator size="small" color={themeColors.tint} style={{ marginRight: 8 }} />
                <Text style={{ color: themeColors.textSecondary, fontSize: 13, fontStyle: 'italic' }}>
                  Clone is formulating reply...
                </Text>
              </View>
            </View>
          )}

        </ScrollView>

        {/* Message Input Bottom Panel */}
        <View style={[styles.inputPanel, { backgroundColor: themeColors.card, borderTopColor: themeColors.border }]}>
          <TextInput
            style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F8FAFC', maxHeight: 100 }]}
            placeholder={selectedRelation ? `Reply to ${selectedRelation.name} as clone...` : "Say something to your clone..."}
            placeholderTextColor={themeColors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity 
            style={[styles.sendBtn, { backgroundColor: inputText.trim() ? themeColors.tint : themeColors.border }]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || sending}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>

      {/* EXPLAINABILITY INFO MODAL */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={infoModalVisible}
        onRequestClose={() => setInfoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.infoModalView, { backgroundColor: themeColors.card }]}>
            <View style={styles.infoModalHeader}>
              <Text style={[styles.infoModalTitle, { color: themeColors.text }]}>Explainability Audit</Text>
              <TouchableOpacity onPress={() => setInfoModalVisible(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>Clone Response:</Text>
            <Text style={[styles.infoQuote, { color: themeColors.text, backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F1F5F9' }]}>
              "{selectedMessageInfo?.content}"
            </Text>

            <Text style={[styles.infoLabel, { color: themeColors.textSecondary, marginTop: 16 }]}>Confidence Score:</Text>
            <Text style={[styles.infoDetailText, { color: themeColors.accent, fontWeight: '700' }]}>
              {selectedMessageInfo?.confidence}% Authenticity Match
            </Text>

            <Text style={[styles.infoLabel, { color: themeColors.textSecondary, marginTop: 16 }]}>Source Reference Vector:</Text>
            <Text style={[styles.infoDetailText, { color: themeColors.text, lineHeight: 20 }]}>
              {selectedMessageInfo?.explanation || "Synthesized purely from baseline user style choices."}
            </Text>

            <TouchableOpacity 
              style={[styles.infoCloseBtn, { backgroundColor: themeColors.tint }]} 
              onPress={() => setInfoModalVisible(false)}
            >
              <Text style={styles.infoCloseText}>Close Audit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  contextLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 8,
  },
  contextScroll: {
    flexDirection: 'row',
  },
  contextBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 6,
  },
  contextText: {
    fontSize: 11,
    fontWeight: '600',
  },
  messageScroll: {
    flex: 1,
  },
  messageContent: {
    padding: 16,
    paddingBottom: 24,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 14,
    width: '100%',
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  cloneBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 20,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(148, 163, 184, 0.2)',
    paddingTop: 6,
  },
  confidenceBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  confidenceText: {
    fontSize: 9,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  infoBtn: {
    marginLeft: 6,
    padding: 2,
  },
  // Bottom input styling
  inputPanel: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    marginRight: 10,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Start Conversation Card
  startConversationCard: {
    alignItems: 'center',
    padding: 24,
    marginTop: 40,
  },
  startLogo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  startTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  startDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  // Audit Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  infoModalView: {
    width: '100%',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 10,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(148, 163, 184, 0.3)',
    paddingBottom: 12,
    marginBottom: 16,
  },
  infoModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  infoQuote: {
    fontSize: 13,
    fontStyle: 'italic',
    padding: 10,
    borderRadius: 8,
    lineHeight: 18,
  },
  infoDetailText: {
    fontSize: 14,
  },
  infoCloseBtn: {
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  infoCloseText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
