import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import Colors, { EverMeColors } from '../../constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Ionicons } from '@expo/vector-icons';

interface Memory {
  id: string;
  title: string;
  description: string;
  year: number;
  importance: number;
  confidence: number;
  emotion: string;
  category: string;
  date?: string;
  location?: string;
  privacy: string;
  isLocked: boolean;
  isPinned: boolean;
}

export default function TimelineScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme || 'dark'];

  const [loading, setLoading] = useState(true);
  const [memories, setMemories] = useState<Memory[]>([]);

  // Add Memory Modal States
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [year, setYear] = useState('');
  const [category, setCategory] = useState('Life Event');
  const [importance, setImportance] = useState(50);
  const [emotion, setEmotion] = useState('neutral');
  const [privacy, setPrivacy] = useState('Private');
  const [isLocked, setIsLocked] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const categories = ['Life Event', 'Achievement', 'Failure', 'Travel', 'Project', 'Idea'];
  const emotions = ['happy', 'sad', 'excited', 'neutral'];
  const privacies = ['Private', 'Public', 'Friends', 'Family'];

  // Fetch memories
  useFocusEffect(
    React.useCallback(() => {
      async function fetchMemories() {
        try {
          const data = await api.getMemories();
          setMemories(data);
          setLoading(false);
        } catch (err: any) {
          Alert.alert('Error', 'Failed to fetch memories');
        }
      }
      fetchMemories();
    }, [])
  );

  const handleAddMemory = async () => {
    if (!title || !description || !year) {
      Alert.alert('Error', 'Please fill in Title, Description, and Year');
      return;
    }

    try {
      const newMemory = await api.createMemory({
        title,
        description,
        year: parseInt(year),
        category,
        importance,
        emotion,
        privacy,
        isLocked,
        isPinned
      });
      setMemories(sortMemories([...memories, newMemory]));
      setModalVisible(false);
      resetForm();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    Alert.alert('Delete Memory', 'Are you sure you want to delete this memory from your AI Timeline?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteMemory(id);
            setMemories(memories.filter(m => m.id !== id));
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        }
      }
    ]);
  };

  const togglePinMemory = async (memory: Memory) => {
    try {
      const updated = await api.updateMemory(memory.id, { isPinned: !memory.isPinned });
      setMemories(memories.map(m => m.id === memory.id ? updated : m));
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const sortMemories = (list: Memory[]) => {
    return [...list].sort((a, b) => b.year - a.year); // Descending timeline (newest first)
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setYear('');
    setCategory('Life Event');
    setImportance(50);
    setEmotion('neutral');
    setPrivacy('Private');
    setIsLocked(false);
    setIsPinned(false);
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Achievement': return '#10B981'; // Emerald
      case 'Failure': return '#EF4444';     // Red
      case 'Travel': return '#3B82F6';      // Blue
      case 'Project': return '#818CF8';     // Indigo
      case 'Idea': return '#EC4899';        // Pink
      default: return '#64748B';            // Slate
    }
  };

  const getEmotionIcon = (emo: string) => {
    switch (emo) {
      case 'happy': return 'happy-outline';
      case 'sad': return 'sad-outline';
      case 'excited': return 'flash-outline';
      default: return 'ellipse-outline';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={themeColors.tint} />
      </View>
    );
  }

  const sortedMemories = sortMemories(memories);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      
      {/* Timeline Header Area */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.titleText, { color: themeColors.text }]}>Memory Timeline</Text>
          <Text style={[styles.descText, { color: themeColors.textSecondary }]}>
            {memories.length} historical vectors mapped.
          </Text>
        </View>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: themeColors.tint }]} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Timeline List */}
      {sortedMemories.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyContainer}>
          <View style={[styles.emptyCard, { borderColor: themeColors.border }]}>
            <Ionicons name="hourglass-outline" size={48} color={themeColors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, { color: themeColors.text }]}>Timeline is Empty</Text>
            <Text style={[styles.emptyDesc, { color: themeColors.textSecondary }]}>
              Log key milestones, failures, ideas, and accomplishments to train your twin's memory retrieval context.
            </Text>
            <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: themeColors.tint }]} onPress={() => setModalVisible(true)}>
              <Text style={styles.emptyBtnText}>Log First Memory</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.timelineContent}>
          {/* Vertical axis line */}
          <View style={[styles.verticalAxis, { backgroundColor: themeColors.border }]} />

          {sortedMemories.map((memory, index) => {
            const catColor = getCategoryColor(memory.category);
            
            return (
              <View key={memory.id} style={styles.timelineNode}>
                
                {/* Timeline dot / year */}
                <View style={styles.dotContainer}>
                  <View style={[styles.nodeDot, { backgroundColor: catColor }]} />
                  <Text style={[styles.nodeYear, { color: themeColors.text, backgroundColor: themeColors.background }]}>
                    {memory.year}
                  </Text>
                </View>

                {/* Memory details card */}
                <View style={[styles.memoryCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                  
                  {/* Badges Row */}
                  <View style={styles.cardHeader}>
                    <View style={styles.badgeRow}>
                      <View style={[styles.categoryBadge, { backgroundColor: catColor + '20' }]}>
                        <Text style={[styles.categoryText, { color: catColor }]}>{memory.category}</Text>
                      </View>
                      
                      {memory.isPinned && (
                        <Ionicons name="pin" size={14} color="#F59E0B" style={{ marginLeft: 6 }} />
                      )}
                      
                      {memory.isLocked && (
                        <Ionicons name="lock-closed" size={14} color={themeColors.textSecondary} style={{ marginLeft: 6 }} />
                      )}
                    </View>
                    
                    {/* Action buttons */}
                    <View style={styles.actionRow}>
                      <TouchableOpacity onPress={() => togglePinMemory(memory)} style={styles.iconBtn}>
                        <Ionicons name={memory.isPinned ? "pin" : "pin-outline"} size={16} color={memory.isPinned ? "#F59E0B" : themeColors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteMemory(memory.id)} style={styles.iconBtn}>
                        <Ionicons name="trash-outline" size={16} color={themeColors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Title & Description */}
                  <Text style={[styles.memoryTitle, { color: themeColors.text }]}>{memory.title}</Text>
                  <Text style={[styles.memoryDesc, { color: themeColors.textSecondary }]}>{memory.description}</Text>

                  {/* Footer details */}
                  <View style={[styles.cardFooter, { borderTopColor: themeColors.border }]}>
                    <View style={styles.footerDetailItem}>
                      <Ionicons name="bulb-outline" size={12} color={themeColors.textSecondary} style={{ marginRight: 4 }} />
                      <Text style={[styles.footerText, { color: themeColors.textSecondary }]}>Importance: {memory.importance}%</Text>
                    </View>
                    <View style={styles.footerDetailItem}>
                      <Ionicons name={getEmotionIcon(memory.emotion) as any} size={12} color={themeColors.textSecondary} style={{ marginRight: 4 }} />
                      <Text style={[styles.footerText, { color: themeColors.textSecondary, textTransform: 'capitalize' }]}>{memory.emotion}</Text>
                    </View>
                  </View>

                </View>

              </View>
            );
          })}
        </ScrollView>
      )}

      {/* LOG MEMORY MODAL */}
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
            <ScrollView style={[styles.modalView, { backgroundColor: themeColors.card }]}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Log Timeline Event</Text>
              
              {/* Year */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Year Occurred</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="e.g. 2021, 2025"
                  placeholderTextColor={themeColors.textSecondary}
                  keyboardType="numeric"
                  value={year}
                  onChangeText={setYear}
                />
              </View>

              {/* Title */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Event Title</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="e.g. Started building EverMe startup"
                  placeholderTextColor={themeColors.textSecondary}
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              {/* Description */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Detailed Description</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border, height: 74 }]}
                  placeholder="Enter details of this memory..."
                  placeholderTextColor={themeColors.textSecondary}
                  multiline
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              {/* Category selector */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerRow}>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.pickerBadge,
                        { borderColor: themeColors.border },
                        category === cat && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                      ]}
                      onPress={() => setCategory(cat)}
                    >
                      <Text style={{ color: category === cat ? '#fff' : themeColors.text, fontSize: 12 }}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Importance level selector */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Importance level</Text>
                <View style={styles.importanceRow}>
                  {[10, 30, 50, 70, 90, 100].map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.importanceBtn,
                        { borderColor: themeColors.border },
                        importance === level && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                      ]}
                      onPress={() => setImportance(level)}
                    >
                      <Text style={{ color: importance === level ? '#fff' : themeColors.text, fontSize: 11 }}>{level}%</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Emotion Selector */}
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Emotion / Sentiment</Text>
                <View style={styles.emojiPickerRow}>
                  {emotions.map((emo) => (
                    <TouchableOpacity
                      key={emo}
                      style={[
                        styles.emojiPickerBtn,
                        { borderColor: themeColors.border },
                        emotion === emo && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                      ]}
                      onPress={() => setEmotion(emo)}
                    >
                      <Text style={{ color: emotion === emo ? '#fff' : themeColors.text, fontSize: 11, textTransform: 'capitalize' }}>
                        {emo}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Toggle flags row */}
              <View style={styles.toggleFlagsRow}>
                <TouchableOpacity 
                  style={[styles.flagBtn, { borderColor: themeColors.border }, isLocked && { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#EF4444' }]}
                  onPress={() => setIsLocked(!isLocked)}
                >
                  <Ionicons name={isLocked ? "lock-closed" : "lock-open-outline"} size={16} color={isLocked ? "#EF4444" : themeColors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={{ color: isLocked ? "#EF4444" : themeColors.text, fontSize: 12, fontWeight: '600' }}>Lock Memory</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.flagBtn, { borderColor: themeColors.border }, isPinned && { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' }]}
                  onPress={() => setIsPinned(!isPinned)}
                >
                  <Ionicons name={isPinned ? "pin" : "pin-outline"} size={16} color={isPinned ? "#F59E0B" : themeColors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={{ color: isPinned ? "#F59E0B" : themeColors.text, fontSize: 12, fontWeight: '600' }}>Pin Memory</Text>
                </TouchableOpacity>
              </View>

              {/* Modal Buttons */}
              <View style={[styles.modalBtnRow, { paddingBottom: 40, marginTop: 10 }]}>
                <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: themeColors.border }]} onPress={() => { setModalVisible(false); resetForm(); }}>
                  <Text style={[styles.modalCancelText, { color: themeColors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: themeColors.tint }]} onPress={handleAddMemory}>
                  <Text style={styles.modalSaveText}>Add Memory</Text>
                </TouchableOpacity>
              </View>

            </ScrollView>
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
  timelineContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  verticalAxis: {
    position: 'absolute',
    left: 45,
    top: 20,
    bottom: 20,
    width: 2,
  },
  timelineNode: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  dotContainer: {
    width: 54,
    alignItems: 'center',
    paddingTop: 10,
  },
  nodeDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    zIndex: 2,
    marginBottom: 6,
    borderWidth: 2,
    borderColor: '#F8FAFC',
  },
  nodeYear: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    textAlign: 'center',
    overflow: 'hidden',
  },
  memoryCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginLeft: 10,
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
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 4,
    marginLeft: 8,
  },
  memoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  memoryDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10,
    fontWeight: '500',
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
    maxHeight: '85%',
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
  pickerRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  pickerBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 6,
  },
  importanceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  importanceBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    marginBottom: 6,
  },
  emojiPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emojiPickerBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginHorizontal: 3,
  },
  toggleFlagsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  flagBtn: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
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
