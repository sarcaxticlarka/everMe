import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import Colors, { EverMeColors } from '../../constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface CloneScore {
  overall: number;
  profile: number;
  personality: number;
  knowledge: number;
  voice: number;
  avatar: number;
  stats: {
    memoriesCount: number;
    docsCount: number;
    relationsCount: number;
  };
}

export default function DashboardScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme || 'dark'];

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [score, setScore] = useState<CloneScore | null>(null);

  // Fetch data on screen focus
  useFocusEffect(
    React.useCallback(() => {
      let isMounted = true;
      async function fetchData() {
        try {
          const loggedIn = await api.isLoggedIn();
          if (!loggedIn) {
            router.replace('/login');
            return;
          }
          const profileData = await api.getProfile();
          const scoreData = await api.getScore();
          if (isMounted) {
            setProfile(profileData);
            setScore(scoreData);
            setLoading(false);
          }
        } catch (err: any) {
          console.error(err);
          // Token expired or invalid
          await api.logout();
          router.replace('/login');
        }
      }
      fetchData();
      return () => {
        isMounted = false;
      };
    }, [])
  );

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await api.logout();
          router.replace('/login');
        }
      }
    ]);
  };

  if (loading || !score) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={themeColors.tint} />
      </View>
    );
  }

  // Define progress bars
  const progressBars = [
    { label: 'Profile DNA', value: score.profile, icon: 'person-outline', color: '#3B82F6' },
    { label: 'Personality Specs', value: score.personality, icon: 'options-outline', color: '#10B981' },
    { label: 'Knowledge Base', value: score.knowledge, icon: 'book-outline', color: '#F59E0B' },
    { label: 'Voice Fingerprint', value: score.voice, icon: 'mic-outline', color: '#EC4899' },
    { label: 'AI Avatar', value: score.avatar, icon: 'videocam-outline', color: '#6366F1' },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.background }]} contentContainerStyle={styles.scrollContent}>
      
      {/* Header Profile Info */}
      <View style={styles.profileHeader}>
        <View style={styles.profileMeta}>
          <Text style={[styles.greeting, { color: themeColors.text }]}>
            Hi, {profile?.nickname || profile?.username || 'User'}!
          </Text>
          <Text style={[styles.aiSubText, { color: themeColors.textSecondary }]}>
            Managing: <Text style={{ color: themeColors.tint, fontWeight: '700' }}>{profile?.aiName || 'Clone'}</Text>
          </Text>
        </View>
        <TouchableOpacity style={[styles.logoutBtn, { borderColor: themeColors.border }]} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={themeColors.error} />
        </TouchableOpacity>
      </View>

      {/* Circle Gauge Score */}
      <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border, alignItems: 'center' }]}>
        <Text style={[styles.scoreLabel, { color: themeColors.textSecondary }]}>Overall Clone Authenticity</Text>
        
        <View style={styles.circularProgressContainer}>
          {/* Inner ring */}
          <View style={[styles.circularOuter, { borderColor: themeColors.border }]}>
            <View style={[styles.circularInner, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#F1F5F9' }]}>
              <Text style={[styles.scoreValue, { color: themeColors.text }]}>{score.overall}%</Text>
              <Text style={[styles.scoreStatus, { color: themeColors.accent }]}>ACTIVE</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.scoreSummaryText, { color: themeColors.textSecondary }]}>
          Your clone's response matches your personality metrics at a high fidelity rate. Update vectors below.
        </Text>
      </View>

      {/* Progress Bars Breakdown */}
      <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Training Progress</Text>
        
        {progressBars.map((bar, idx) => (
          <View key={idx} style={styles.progressBarWrapper}>
            <View style={styles.barHeader}>
              <View style={styles.barLabelContainer}>
                <Ionicons name={bar.icon as any} size={16} color={bar.color} style={{ marginRight: 6 }} />
                <Text style={[styles.barLabel, { color: themeColors.text }]}>{bar.label}</Text>
              </View>
              <Text style={[styles.barValue, { color: themeColors.textSecondary }]}>{bar.value}%</Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#E2E8F0' }]}>
              <View style={[styles.barFill, { width: `${bar.value}%`, backgroundColor: bar.color }]} />
            </View>
          </View>
        ))}
      </View>

      {/* Stats Cards Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statsCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.statsValue, { color: themeColors.tint }]}>{score.stats.memoriesCount}</Text>
          <Text style={[styles.statsLabel, { color: themeColors.textSecondary }]}>Memories Logged</Text>
        </View>
        <View style={[styles.statsCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.statsValue, { color: '#10B981' }]}>{score.stats.docsCount}</Text>
          <Text style={[styles.statsLabel, { color: themeColors.textSecondary }]}>Docs Uploaded</Text>
        </View>
        <View style={[styles.statsCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.statsValue, { color: '#F59E0B' }]}>{score.stats.relationsCount}</Text>
          <Text style={[styles.statsLabel, { color: themeColors.textSecondary }]}>Relationships</Text>
        </View>
      </View>

      {/* Quick Action Navigation Buttons */}
      <Text style={[styles.sectionTitleHeader, { color: themeColors.text }]}>Actions</Text>
      <View style={styles.actionGrid}>
        
        <TouchableOpacity 
          style={[styles.actionCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
          onPress={() => router.push('/(tabs)/chat')}
        >
          <View style={[styles.actionIconWrapper, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
            <Ionicons name="chatbubbles" size={24} color="#6366F1" />
          </View>
          <Text style={[styles.actionTitle, { color: themeColors.text }]}>Chat with Twin</Text>
          <Text style={[styles.actionDesc, { color: themeColors.textSecondary }]}>Verify communication tone</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
          onPress={() => router.push('/(tabs)/dna')}
        >
          <View style={[styles.actionIconWrapper, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
            <Ionicons name="options" size={24} color="#10B981" />
          </View>
          <Text style={[styles.actionTitle, { color: themeColors.text }]}>Tune Sliders</Text>
          <Text style={[styles.actionDesc, { color: themeColors.textSecondary }]}>Edit personality indices</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
          onPress={() => router.push('/(tabs)/timeline')}
        >
          <View style={[styles.actionIconWrapper, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
            <Ionicons name="calendar" size={24} color="#F59E0B" />
          </View>
          <Text style={[styles.actionTitle, { color: themeColors.text }]}>Add Memory</Text>
          <Text style={[styles.actionDesc, { color: themeColors.textSecondary }]}>Add events to timeline</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
          onPress={() => router.push('/(tabs)/knowledge')}
        >
          <View style={[styles.actionIconWrapper, { backgroundColor: 'rgba(236, 72, 153, 0.15)' }]}>
            <Ionicons name="cloud-upload" size={24} color="#EC4899" />
          </View>
          <Text style={[styles.actionTitle, { color: themeColors.text }]}>Train Knowledge</Text>
          <Text style={[styles.actionDesc, { color: themeColors.textSecondary }]}>Upload documents/notes</Text>
        </TouchableOpacity>

      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  profileMeta: {
    flex: 1,
  },
  greeting: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  aiSubText: {
    fontSize: 14,
    marginTop: 4,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  circularProgressContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  circularOuter: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: '#6366F1', // We can style this better
  },
  circularInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  scoreStatus: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 2,
  },
  scoreSummaryText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  sectionTitleHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  progressBarWrapper: {
    marginBottom: 14,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  barLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  barValue: {
    fontSize: 12,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statsCard: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  statsValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '500',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: (width - 50) / 2,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  actionIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  actionDesc: {
    fontSize: 11,
    lineHeight: 14,
  },
});
