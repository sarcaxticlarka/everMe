import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import Colors, { EverMeColors } from '../../constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Ionicons } from '@expo/vector-icons';

export default function DnaScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme || 'dark'];

  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'identity' | 'personality' | 'style' | 'relations'>('identity');
  
  // States
  const [profile, setProfile] = useState<any>({});
  const [sliders, setSliders] = useState<any>({});
  const [styleConfig, setStyleConfig] = useState<any>({});
  const [relations, setRelations] = useState<any[]>([]);

  // Relationship modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [newRelationName, setNewRelationName] = useState('');
  const [newRelationType, setNewRelationType] = useState('Best Friend');
  const [newRelationNotes, setNewRelationNotes] = useState('');
  const [relationTypes] = useState(['Mother', 'Father', 'Brother', 'Sister', 'Partner', 'Girlfriend', 'Boyfriend', 'Best Friend', 'Friend', 'Boss', 'Client', 'Colleague']);

  // Fetch data
  useFocusEffect(
    React.useCallback(() => {
      async function fetchData() {
        try {
          const profileData = await api.getProfile();
          const slidersData = await api.getSliders();
          const styleData = await api.getStyle();
          const relationsData = await api.getRelationships();
          
          setProfile(profileData);
          setSliders(slidersData);
          setStyleConfig(styleData);
          setRelations(relationsData);
          setLoading(false);
        } catch (err: any) {
          Alert.alert('Error', 'Failed to load DNA configurations');
        }
      }
      fetchData();
    }, [])
  );

  const saveProfile = async () => {
    try {
      await api.updateProfile(profile);
      Alert.alert('Saved', 'Identity profile updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const saveSliders = async () => {
    try {
      await api.updateSliders(sliders);
      Alert.alert('Saved', 'Personality sliders updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const saveStyle = async () => {
    try {
      await api.updateStyle(styleConfig);
      Alert.alert('Saved', 'Communication style specs updated.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const addRelation = async () => {
    if (!newRelationName) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }
    try {
      const newRel = await api.createRelationship(newRelationName, newRelationType, newRelationNotes);
      setRelations([...relations, newRel]);
      setModalVisible(false);
      setNewRelationName('');
      setNewRelationNotes('');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const deleteRelation = async (id: string) => {
    try {
      await api.deleteRelationship(id);
      setRelations(relations.filter(r => r.id !== id));
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const adjustSliderValue = (key: string, amount: number) => {
    setSliders((prev: any) => {
      const newVal = Math.min(Math.max((prev[key] || 50) + amount, 0), 100);
      return { ...prev, [key]: newVal };
    });
  };

  const adjustStyleValue = (key: string, amount: number) => {
    setStyleConfig((prev: any) => {
      const newVal = Math.min(Math.max((prev[key] || 50) + amount, 0), 100);
      return { ...prev, [key]: newVal };
    });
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
      
      {/* Sub Tabs Navigation */}
      <View style={[styles.tabBar, { borderBottomColor: themeColors.border, backgroundColor: themeColors.card }]}>
        {(['identity', 'personality', 'style', 'relations'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabItem, subTab === tab && { borderBottomColor: themeColors.tint }]}
            onPress={() => setSubTab(tab)}
          >
            <Text style={[styles.tabText, { color: subTab === tab ? themeColors.tint : themeColors.textSecondary }]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* IDENTITY TAB */}
        {subTab === 'identity' && (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: themeColors.text }]}>Identity Details</Text>
            
            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>AI Clone Name</Text>
              <TextInput
                style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card }]}
                value={profile.aiName || ''}
                onChangeText={(val) => setProfile({ ...profile, aiName: val })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>Nickname</Text>
              <TextInput
                style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card }]}
                value={profile.nickname || ''}
                onChangeText={(val) => setProfile({ ...profile, nickname: val })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>Occupation</Text>
              <TextInput
                style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card }]}
                value={profile.occupation || ''}
                onChangeText={(val) => setProfile({ ...profile, occupation: val })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>Location</Text>
              <TextInput
                style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card }]}
                value={profile.location || ''}
                onChangeText={(val) => setProfile({ ...profile, location: val })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>Biography / Summary</Text>
              <TextInput
                style={[styles.textArea, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card }]}
                multiline
                numberOfLines={4}
                value={profile.bio || ''}
                onChangeText={(val) => setProfile({ ...profile, bio: val })}
              />
            </View>

            <TouchableOpacity style={[styles.submitButton, { backgroundColor: themeColors.tint }]} onPress={saveProfile}>
              <Text style={styles.submitButtonText}>Save Identity DNA</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* PERSONALITY TAB */}
        {subTab === 'personality' && (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: themeColors.text }]}>Personality Indices</Text>
            <Text style={[styles.tabDesc, { color: themeColors.textSecondary }]}>Adjust sliders to change AI behavior characteristics.</Text>

            {Object.keys(sliders).filter(k => k !== 'id' && k !== 'userId').map((key) => {
              const val = sliders[key] || 50;
              // Format camelCase keys into human readable labels
              const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
              
              return (
                <View key={key} style={[styles.sliderCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                  <View style={styles.sliderHeader}>
                    <Text style={[styles.sliderLabel, { color: themeColors.text }]}>{label}</Text>
                    <Text style={[styles.sliderValue, { color: themeColors.tint }]}>{val}</Text>
                  </View>
                  
                  {/* Slider Control Row */}
                  <View style={styles.controlRow}>
                    <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: themeColors.border }]} onPress={() => adjustSliderValue(key, -5)}>
                      <Ionicons name="remove" size={18} color={themeColors.text} />
                    </TouchableOpacity>
                    
                    <View style={styles.sliderTrackWrapper}>
                      <View style={[styles.sliderTrack, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#E2E8F0' }]}>
                        <View style={[styles.sliderFill, { width: `${val}%`, backgroundColor: themeColors.tint }]} />
                      </View>
                    </View>
                    
                    <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: themeColors.border }]} onPress={() => adjustSliderValue(key, 5)}>
                      <Ionicons name="add" size={18} color={themeColors.text} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity style={[styles.submitButton, { backgroundColor: themeColors.tint }]} onPress={saveSliders}>
              <Text style={styles.submitButtonText}>Save Personality Sliders</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STYLE TAB */}
        {subTab === 'style' && (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: themeColors.text }]}>Communication Style</Text>
            
            {/* Gen Z Toggle Card */}
            <View style={[styles.sliderCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
              <View style={styles.sliderHeader}>
                <View>
                  <Text style={[styles.sliderLabel, { color: themeColors.text }]}>Gen Z Slang</Text>
                  <Text style={{ fontSize: 11, color: themeColors.textSecondary }}>Use "no cap", "fr fr", "bet"</Text>
                </View>
                <TouchableOpacity 
                  style={[styles.toggleBtn, { backgroundColor: styleConfig.genz > 50 ? themeColors.accent : themeColors.border }]}
                  onPress={() => setStyleConfig({ ...styleConfig, genz: styleConfig.genz > 50 ? 0 : 100 })}
                >
                  <Text style={styles.toggleBtnText}>{styleConfig.genz > 50 ? "ON" : "OFF"}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Emoji Frequency Card */}
            <View style={[styles.sliderCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
              <View style={styles.sliderHeader}>
                <Text style={[styles.sliderLabel, { color: themeColors.text }]}>Emoji Frequency</Text>
                <Text style={[styles.sliderValue, { color: themeColors.tint }]}>{styleConfig.emojiFrequency}%</Text>
              </View>
              <View style={styles.controlRow}>
                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: themeColors.border }]} onPress={() => adjustStyleValue('emojiFrequency', -5)}>
                  <Ionicons name="remove" size={18} color={themeColors.text} />
                </TouchableOpacity>
                <View style={styles.sliderTrackWrapper}>
                  <View style={[styles.sliderTrack, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#E2E8F0' }]}>
                    <View style={[styles.sliderFill, { width: `${styleConfig.emojiFrequency}%`, backgroundColor: themeColors.tint }]} />
                  </View>
                </View>
                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: themeColors.border }]} onPress={() => adjustStyleValue('emojiFrequency', 5)}>
                  <Ionicons name="add" size={18} color={themeColors.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Capitalization Segment Selector */}
            <View style={[styles.sliderCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
              <Text style={[styles.sliderLabel, { color: themeColors.text, marginBottom: 12 }]}>Capitalization Rule</Text>
              <View style={styles.segmentContainer}>
                {(['normal', 'lower', 'allcaps'] as const).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.segmentItem,
                      { borderColor: themeColors.border },
                      styleConfig.capitalization === mode && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                    ]}
                    onPress={() => setStyleConfig({ ...styleConfig, capitalization: mode })}
                  >
                    <Text style={[
                      styles.segmentText,
                      { color: styleConfig.capitalization === mode ? '#fff' : themeColors.text }
                    ]}>
                      {mode.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Signature Emoji */}
            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themeColors.textSecondary }]}>Signature Emoji</Text>
              <TextInput
                style={[styles.textInput, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.card, textAlign: 'center', fontSize: 24 }]}
                value={styleConfig.signatureEmoji || ''}
                onChangeText={(val) => setStyleConfig({ ...styleConfig, signatureEmoji: val })}
                maxLength={2}
              />
            </View>

            <TouchableOpacity style={[styles.submitButton, { backgroundColor: themeColors.tint }]} onPress={saveStyle}>
              <Text style={styles.submitButtonText}>Save Style Metrics</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* RELATIONSHIPS TAB */}
        {subTab === 'relations' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.tabTitle, { color: themeColors.text }]}>Relationship Mapping</Text>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: themeColors.tint }]} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.tabDesc, { color: themeColors.textSecondary, marginBottom: 16 }]}>
              Define key relations. The clone will shift its voice and reference custom notes based on who is chatting.
            </Text>

            {relations.length === 0 ? (
              <View style={[styles.emptyCard, { borderColor: themeColors.border }]}>
                <Ionicons name="people-outline" size={32} color={themeColors.textSecondary} style={{ marginBottom: 8 }} />
                <Text style={{ color: themeColors.textSecondary, fontSize: 14 }}>No relationships mapped yet.</Text>
              </View>
            ) : (
              relations.map((rel) => (
                <View key={rel.id} style={[styles.relationCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                  <View style={styles.relationHeader}>
                    <View>
                      <Text style={[styles.relationName, { color: themeColors.text }]}>{rel.name}</Text>
                      <Text style={[styles.relationBadge, { color: themeColors.tint }]}>{rel.relationType}</Text>
                    </View>
                    <TouchableOpacity onPress={() => deleteRelation(rel.id)}>
                      <Ionicons name="trash-outline" size={18} color={themeColors.error} />
                    </TouchableOpacity>
                  </View>
                  {rel.notes ? (
                    <Text style={[styles.relationNotes, { color: themeColors.textSecondary }]}>
                      Notes: {rel.notes}
                    </Text>
                  ) : null}
                </View>
              ))
            )}
          </View>
        )}

      </ScrollView>

      {/* ADD RELATIONSHIP MODAL */}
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
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Map New Relation</Text>
              
              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Person Name</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="e.g. Mom, John (Manager)"
                  placeholderTextColor={themeColors.textSecondary}
                  value={newRelationName}
                  onChangeText={setNewRelationName}
                />
              </View>

              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Relation Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerRow}>
                  {relationTypes.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.pickerBadge,
                        { borderColor: themeColors.border },
                        newRelationType === type && { backgroundColor: themeColors.tint, borderColor: themeColors.tint }
                      ]}
                      onPress={() => setNewRelationType(type)}
                    >
                      <Text style={{ color: newRelationType === type ? '#fff' : themeColors.text, fontSize: 12 }}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.modalFormGroup}>
                <Text style={[styles.modalLabel, { color: themeColors.textSecondary }]}>Notes (Context / Rules)</Text>
                <TextInput
                  style={[styles.modalInput, { color: themeColors.text, borderColor: themeColors.border, height: 68 }]}
                  placeholder="e.g. He is very strict, don't mention weekend trips"
                  placeholderTextColor={themeColors.textSecondary}
                  multiline
                  value={newRelationNotes}
                  onChangeText={setNewRelationNotes}
                />
              </View>

              <View style={styles.modalBtnRow}>
                <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: themeColors.border }]} onPress={() => setModalVisible(false)}>
                  <Text style={[styles.modalCancelText, { color: themeColors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: themeColors.tint }]} onPress={addRelation}>
                  <Text style={styles.modalSaveText}>Save Relation</Text>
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  tabContent: {
    width: '100%',
  },
  tabTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tabDesc: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  formGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  textInput: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  textArea: {
    height: 100,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  submitButton: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Personality Styles
  sliderCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sliderLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adjustBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sliderTrackWrapper: {
    flex: 1,
    marginHorizontal: 12,
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
  },
  toggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  toggleBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  segmentContainer: {
    flexDirection: 'row',
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    marginRight: 4,
    borderRadius: 8,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  // Relationships
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    marginTop: 20,
  },
  relationCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  relationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  relationName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  relationBadge: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  relationNotes: {
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 20,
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
    flex: 2,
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
