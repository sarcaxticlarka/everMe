import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import Colors, { EverMeColors } from '../../constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Ionicons } from '@expo/vector-icons';

interface Doc {
  id: string;
  title: string;
  description?: string;
  fileType: string;
  contentText: string;
  tags: string;
  createdAt: string;
  // UI helper for simulation
  status?: string;
  stepIndex?: number;
}

export default function KnowledgeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme || 'dark'];

  const [loading, setLoading] = useState(true);
  const [docs, setDocs] = useState<Doc[]>([]);

  // Note Modal States
  const [modalVisible, setModalVisible] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');
  const [adding, setAdding] = useState(false);

  // Pipeline simulation stages
  const pipelineSteps = [
    'Virus Scan',
    'Extract Text',
    'Chunking',
    'Embedding',
    'Vector Index',
    'Search Ready'
  ];

  useFocusEffect(
    React.useCallback(() => {
      async function fetchDocs() {
        try {
          const data = await api.getKnowledge();
          // Add default 'Search Ready' status to loaded docs
          const mapped = data.map((d: Doc) => ({ ...d, status: 'Search Ready', stepIndex: 5 }));
          setDocs(mapped);
          setLoading(false);
        } catch (err: any) {
          Alert.alert('Error', 'Failed to fetch knowledge base');
        }
      }
      fetchDocs();
    }, [])
  );

  const simulatePipeline = (docId: string) => {
    let currentStep = 0;
    
    const interval = setInterval(() => {
      setDocs(currentDocs => 
        currentDocs.map(d => {
          if (d.id === docId) {
            const nextStep = currentStep < pipelineSteps.length - 1 ? currentStep + 1 : currentStep;
            return {
              ...d,
              status: pipelineSteps[currentStep],
              stepIndex: currentStep
            };
          }
          return d;
        })
      );

      if (currentStep >= pipelineSteps.length) {
        clearInterval(interval);
      } else {
        currentStep++;
      }
    }, 1800); // 1.8 seconds per stage
  };

  const handleAddNote = async () => {
    if (!noteTitle || !noteContent) {
      Alert.alert('Error', 'Please fill in Title and Content');
      return;
    }

    setAdding(true);
    try {
      const newDoc = await api.createKnowledge(
        noteTitle,
        noteContent,
        undefined,
        'text',
        noteTags
      );

      // Add to list in processing state
      const processingDoc = {
        ...newDoc,
        status: 'Uploading',
        stepIndex: -1
      };

      setDocs([processingDoc, ...docs]);
      setModalVisible(false);
      setNoteTitle('');
      setNoteContent('');
      setNoteTags('');
      
      // Start pipeline visual progress simulation
      simulatePipeline(newDoc.id);

    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    Alert.alert('Delete Knowledge', 'Are you sure you want to delete this document? Your twin will forget this information.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteKnowledge(id);
            setDocs(docs.filter(d => d.id !== id));
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={themeColors.tint} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      
      {/* Header Row */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.titleText, { color: themeColors.text }]}>Knowledge Center</Text>
          <Text style={[styles.descText, { color: themeColors.textSecondary }]}>
            Vector source documents for search and QA.
          </Text>
        </View>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: themeColors.tint }]} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Docs List */}
      {docs.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyContainer}>
          <View style={[styles.emptyCard, { borderColor: themeColors.border }]}>
            <Ionicons name="cloud-upload-outline" size={48} color={themeColors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, { color: themeColors.text }]}>No Knowledge Uploaded</Text>
            <Text style={[styles.emptyDesc, { color: themeColors.textSecondary }]}>
              Add custom manuals, notes, policies, or code snippets. Your AI clone utilizes this vector database to answer questions about topics they have read.
            </Text>
            <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: themeColors.tint }]} onPress={() => setModalVisible(true)}>
              <Text style={styles.emptyBtnText}>Write a Manual Note</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          {docs.map((doc) => {
            const isProcessing = doc.status !== 'Search Ready';
            const progressPct = doc.stepIndex !== undefined ? Math.round(((doc.stepIndex + 1) / pipelineSteps.length) * 100) : 100;
            
            return (
              <View key={doc.id} style={[styles.docCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                
                {/* Card Title & Delete */}
                <View style={styles.cardHeader}>
                  <View style={styles.titleWrapper}>
                    <Ionicons 
                      name={doc.fileType === 'pdf' ? 'document-text-outline' : 'document-outline'} 
                      size={20} 
                      color={themeColors.tint} 
                      style={{ marginRight: 8 }} 
                    />
                    <Text style={[styles.docTitle, { color: themeColors.text }]}>{doc.title}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteDoc(doc.id)} style={styles.deleteBtn}>
                    <Ionicons name="trash-outline" size={16} color={themeColors.error} />
                  </TouchableOpacity>
                </View>

                {/* Content snippet */}
                <Text style={[styles.docText, { color: themeColors.textSecondary }]} numberOfLines={3}>
                  {doc.contentText}
                </Text>

                {/* Pipeline visualizer */}
                {isProcessing ? (
                  <View style={[styles.pipelineWrapper, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F1F5F9' }]}>
                    <View style={styles.pipelineHeader}>
                      <Text style={[styles.pipelineLabel, { color: themeColors.tint }]}>
                        Ingesting: {doc.status || 'Uploading'}...
                      </Text>
                      <Text style={[styles.pipelinePct, { color: themeColors.textSecondary }]}>{progressPct}%</Text>
                    </View>
                    <View style={[styles.pipelineBar, { backgroundColor: themeColors.border }]}>
                      <View style={[styles.pipelineFill, { width: `${progressPct}%`, backgroundColor: themeColors.tint }]} />
                    </View>
                    
                    {/* Tiny visual steps */}
                    <Text style={styles.stepInfoText}>
                      Pipeline: File Ingest → scan → chunk → embed → index
                    </Text>
                  </View>
                ) : (
                  <View style={styles.footerRow}>
                    <View style={styles.readyBadge}>
                      <View style={[styles.dot, { backgroundColor: themeColors.accent }]} />
                      <Text style={[styles.readyText, { color: themeColors.accent }]}>Vector Indexed</Text>
                    </View>
                    {doc.tags ? (
                      <View style={styles.tagRow}>
                        {doc.tags.split(',').map((tag, tIdx) => (
                          <View key={tIdx} style={[styles.tagBadge, { backgroundColor: themeColors.border }]}>
                            <Text style={[styles.tagText, { color: themeColors.textSecondary }]}>{tag.trim()}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )}

              </View>
            );
          })}
          
        </ScrollView>
      )}

      {/* ADD KNOWLEDGE MODAL */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalViewWrapper}
          >
            <View style={[styles.modalView, { backgroundColor: themeColors.card }]}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Add Knowledge Document</Text>
              
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Document Title</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="e.g. My Coding Style Guide"
                  placeholderTextColor={themeColors.textSecondary}
                  value={noteTitle}
                  onChangeText={setNoteTitle}
                />
              </View>

              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Content text (RAG Source)</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border, height: 110 }]}
                  placeholder="Write or paste the manual facts you want your twin to learn..."
                  placeholderTextColor={themeColors.textSecondary}
                  multiline
                  value={noteContent}
                  onChangeText={setNoteContent}
                />
              </View>

              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Tags (Comma Separated)</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="e.g. coding, habits, work"
                  placeholderTextColor={themeColors.textSecondary}
                  value={noteTags}
                  onChangeText={setNoteTags}
                />
              </View>

              <View style={styles.modalBtnRow}>
                <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: themeColors.border }]} onPress={() => setModalVisible(false)}>
                  <Text style={[styles.modalCancelText, { color: themeColors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: themeColors.tint }]} onPress={handleAddNote} disabled={adding}>
                  {adding ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.modalSaveText}>Start Ingestion</Text>
                  )}
                </TouchableOpacity>
              </View>

            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  titleText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  descText: {
    fontSize: 14,
    marginTop: 2,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  docCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  docTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteBtn: {
    padding: 4,
  },
  docText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  readyText: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  tagRow: {
    flexDirection: 'row',
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 6,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '700',
  },
  // Ingest simulation UI
  pipelineWrapper: {
    padding: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  pipelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  pipelineLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  pipelinePct: {
    fontSize: 11,
  },
  pipelineBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  pipelineFill: {
    height: '100%',
    borderRadius: 3,
  },
  stepInfoText: {
    fontSize: 9,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  // Empty State Styles
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 24,
    borderStyle: 'dashed',
    padding: 36,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  emptyBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalViewWrapper: {
    width: '100%',
  },
  modalView: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalFormGroup: {
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
