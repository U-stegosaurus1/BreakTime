import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  RefreshControl,
  Modal,
  Switch,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import { userApi } from '../../services/api';

const CONNECTED_APPS_KEY = '@breaktime_connected_apps';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const { user, updateUser, logout } = useAuthStore();
  const { isDarkMode, toggleTheme, colors } = useTheme();

  // Modals state
  const [showConnectedApps, setShowConnectedApps] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [supportMessage, setSupportMessage] = useState('');
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);

  // Connected apps state
  const [connectedApps, setConnectedApps] = useState({
    googleFit: true,
    appleHealth: false,
    strava: false,
    campusCard: true,
  });

  useEffect(() => {
    AsyncStorage.getItem(CONNECTED_APPS_KEY).then((data) => {
      if (data) {
        try {
          setConnectedApps(JSON.parse(data));
        } catch (_) {}
      }
    });
  }, []);

  const toggleApp = async (key: keyof typeof connectedApps) => {
    const updated = { ...connectedApps, [key]: !connectedApps[key] };
    setConnectedApps(updated);
    await AsyncStorage.setItem(CONNECTED_APPS_KEY, JSON.stringify(updated));
  };

  // Fetch live profile from backend
  const { data: serverProfile, isRefetching, refetch } = useQuery({
    queryKey: ['userProfile'],
    queryFn: async () => {
      try {
        const res = await userApi.getProfile();
        if (res.data?.success && res.data.data) {
          updateUser(res.data.data);
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend profile fetch error:', err);
      }
      return null;
    },
  });

  const liveUser = serverProfile || user;
  const fullName = liveUser?.fullName || 'Alex Johnson';
  const firstName = fullName.trim().split(' ')[0] || 'Alex';
  const level = liveUser?.level ?? 1;
  const xp = liveUser?.xp ?? 0;
  const xpGoal = Math.max(level * 500, 500);
  const xpPct = Math.min(xp / xpGoal, 1);
  const points = liveUser?.totalPoints ?? 0;
  const streak = liveUser?.currentStreak ?? 0;
  const university = liveUser?.university || 'Accra Institute of Technology';
  const avatarColor = (liveUser as any)?.avatarColor || '#6C3AE0';
  const initial = firstName[0]?.toUpperCase() || 'A';
  const badgesEarned = liveUser?._count?.userBadges ?? 3;
  const activitiesCount = liveUser?._count?.activities ?? 0;

  async function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out of BreakTime?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  }

  const handleSendFeedback = () => {
    if (!supportMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter your question or feedback.');
      return;
    }
    setIsSendingFeedback(true);
    setTimeout(() => {
      setIsSendingFeedback(false);
      setSupportMessage('');
      setShowHelpModal(false);
      Alert.alert('✅ Message Sent', 'Thank you! Our campus wellness team will get back to you shortly.');
    }, 700);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />

      {/* ── PURPLE HERO HEADER (Matches 10_Profile.png) ── */}
      <View style={styles.hero}>
        <SafeAreaView>
          <View style={styles.heroContent}>
            {/* Top row: Avatar + User Info + Edit Pen */}
            <View style={styles.heroRow}>
              {/* Avatar */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigation.navigate('EditProfile')}
                style={styles.avatarContainer}
              >
                {liveUser?.avatarUrl ? (
                  <Image source={{ uri: liveUser.avatarUrl }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatarCircle, { backgroundColor: avatarColor }]}>
                    <Text style={styles.avatarInitial}>{initial}</Text>
                  </View>
                )}
                <View style={styles.avatarBadge}>
                  <Ionicons name="camera" size={12} color="#FFFFFF" />
                </View>
              </TouchableOpacity>

              {/* Name & University & Level */}
              <View style={styles.heroInfo}>
                <Text style={styles.heroName} numberOfLines={1}>
                  {fullName}
                </Text>
                <View style={styles.campusRow}>
                  <Ionicons name="school-outline" size={13} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.campusText} numberOfLines={1}>
                    {university}
                  </Text>
                </View>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>Level {level}</Text>
                </View>
              </View>

              {/* Edit Profile Button */}
              <TouchableOpacity
                style={styles.editBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Ionicons name="create-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* XP Progress Bar (Matches mockup) */}
            <View style={styles.xpRow}>
              <View style={styles.xpLabelRow}>
                <Text style={styles.xpTitle}>Level {level} Progress</Text>
                <Text style={styles.xpLabel}>
                  {xp.toLocaleString()} / {xpGoal.toLocaleString()} XP
                </Text>
              </View>
              <View style={styles.xpBarBg}>
                <View style={[styles.xpBarFill, { width: `${Math.max(xpPct * 100, 6)}%` }]} />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* ── STATS STRIP ── */}
      <View style={styles.statsStripContainer}>
        <View style={[styles.statsStrip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Stats')}
          >
            <View style={[styles.statIconWrap, { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#FFF6E5' }]}>
              <MaterialCommunityIcons name="fire" size={20} color="#F59E0B" />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{streak} d</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Streak</Text>
          </TouchableOpacity>

          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Rewards')}
          >
            <View style={[styles.statIconWrap, { backgroundColor: isDarkMode ? 'rgba(217, 119, 6, 0.16)' : '#FFFBEB' }]}>
              <MaterialCommunityIcons name="circle-slice-8" size={18} color="#D97706" />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{points.toLocaleString()}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Points</Text>
          </TouchableOpacity>

          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Badges')}
          >
            <View style={[styles.statIconWrap, { backgroundColor: isDarkMode ? 'rgba(108, 58, 224, 0.16)' : '#EAE6FF' }]}>
              <Ionicons name="ribbon" size={19} color="#6C3AE0" />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{badgesEarned}/12</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Badges</Text>
          </TouchableOpacity>

          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('ActivityHistory')}
          >
            <View style={[styles.statIconWrap, { backgroundColor: isDarkMode ? 'rgba(0, 200, 151, 0.16)' : '#E6F8F3' }]}>
              <MaterialCommunityIcons name="run-fast" size={20} color="#00C897" />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{activitiesCount}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Breaks</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── MAIN MENU ── */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            colors={['#6C3AE0']}
            tintColor="#6C3AE0"
          />
        }
      >
        {/* Section 1: Wellness & Achievements */}
        <Text style={[styles.menuSectionHeader, { color: colors.textSecondary }]}>ACTIVITY & REWARDS</Text>
        <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MenuRow
            icon="time-outline"
            iconColor="#3B82F6"
            iconBg="#EBF4FF"
            title="Activity History"
            subtitle="View timeline of recent breaks"
            onPress={() => navigation.navigate('ActivityHistory')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="ribbon-outline"
            iconColor="#8B5CF6"
            iconBg="#F3E8FF"
            title="Badges & Milestones"
            subtitle="12 achievements and streak badges"
            value={`${badgesEarned} Earned`}
            onPress={() => navigation.navigate('Badges')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="gift-outline"
            iconColor="#00C897"
            iconBg="#E6F8F3"
            title="Rewards Catalog"
            subtitle="Campus cafes, discounts & perks"
            value={`${points} pts`}
            onPress={() => navigation.navigate('Rewards')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="flag-outline"
            iconColor="#F59E0B"
            iconBg="#FFF3E8"
            title="Goals & Targets"
            subtitle="Custom step, break & hydration goals"
            onPress={() => navigation.navigate('Goals')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="people-outline"
            iconColor="#6C3AE0"
            iconBg="#EAE6FF"
            title="Friends & Community"
            subtitle="Leaderboards & campus study buddies"
            onPress={() => navigation.navigate('Friends')}
          />
        </View>

        {/* Section 2: Device & Connected Services */}
        <Text style={[styles.menuSectionHeader, { color: colors.textSecondary }]}>SENSORS & CONNECTED APPS</Text>
        <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MenuRow
            icon="notifications-outline"
            iconColor="#6C3AE0"
            iconBg="#F5F3FF"
            title="Sedentary Reminders"
            subtitle="Accelerometer posture & sitting limit"
            value="30 min"
            onPress={() => navigation.navigate('Settings')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="hardware-chip-outline"
            iconColor="#00C897"
            iconBg="#E6F8F3"
            title="Connected Apps"
            subtitle="Google Fit, Apple Health & Campus Card"
            value={connectedApps.googleFit ? 'Fit Synced' : 'Manage'}
            onPress={() => setShowConnectedApps(true)}
          />
        </View>

        {/* Section 3: Account & Support */}
        <Text style={[styles.menuSectionHeader, { color: colors.textSecondary }]}>ACCOUNT & SUPPORT</Text>
        <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MenuRow
            icon="person-outline"
            iconColor="#6C3AE0"
            iconBg="#EAE6FF"
            title="Edit Profile"
            subtitle="Update name, campus & avatar"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <View style={styles.menuRow}>
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: '#EDE9FE' }]}>
                <Ionicons name={isDarkMode ? 'moon' : 'sunny-outline'} size={20} color="#6C3AE0" />
              </View>
              <View style={styles.menuTextBox}>
                <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>Dark Mode</Text>
                <Text style={[styles.menuSubtitle, { color: colors.textSecondary }]}>
                  {isDarkMode ? 'Dark theme enabled' : 'Light theme enabled'}
                </Text>
              </View>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: '#D8D3F0', true: '#6C3AE0' }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="settings-outline"
            iconColor="#64748B"
            iconBg="#F1F5F9"
            title="Settings & Privacy"
            subtitle="Sounds, haptics & security"
            onPress={() => navigation.navigate('Settings')}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="help-circle-outline"
            iconColor="#3B82F6"
            iconBg="#EBF4FF"
            title="Help & FAQs"
            subtitle="Campus support & sedentary tips"
            onPress={() => setShowHelpModal(true)}
          />
          <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />
          <MenuRow
            icon="information-circle-outline"
            iconColor="#8B5CF6"
            iconBg="#F3E8FF"
            title="About BreakTime"
            subtitle="Research project & persuasive pillars"
            onPress={() => navigation.navigate('About')}
          />
        </View>

        {/* Section 4: Log Out */}
        <View style={[styles.menuCard, { marginTop: 14, backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={styles.logoutRow}
            activeOpacity={0.7}
            onPress={handleLogout}
          >
            <View style={styles.logoutLeft}>
              <View style={styles.logoutIconBox}>
                <Ionicons name="log-out-outline" size={20} color="#EF4444" />
              </View>
              <Text style={styles.logoutText}>Log Out</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        <Text style={[styles.versionFooter, { color: colors.textTertiary }]}>
          BreakTime v1.0.0 • University Health & Wellness Game
        </Text>
      </ScrollView>

      {/* ── CONNECTED APPS MODAL ── */}
      <Modal
        visible={showConnectedApps}
        animationType="slide"
        transparent
        onRequestClose={() => setShowConnectedApps(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Connected Apps & Devices</Text>
                <Text style={[styles.sheetSubtitle, { color: colors.textSecondary }]}>
                  Sync steps, health metrics, and campus check-ins
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowConnectedApps(false)}
                style={[styles.closeBtn, { backgroundColor: colors.background }]}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <ConnectedAppItem
                icon="google-fit"
                name="Google Fit / Health Connect"
                desc="Sync daily step counts and active walk minutes"
                enabled={connectedApps.googleFit}
                onToggle={() => toggleApp('googleFit')}
                status="Connected • Synced just now"
              />
              <ConnectedAppItem
                icon="apple"
                name="Apple Health"
                desc="Sync workout rings and heart rate recovery data"
                enabled={connectedApps.appleHealth}
                onToggle={() => toggleApp('appleHealth')}
                status={connectedApps.appleHealth ? 'Active' : 'Not Connected'}
              />
              <ConnectedAppItem
                icon="strava"
                name="Strava Athletics"
                desc="Sync campus runs, cycling and outdoor activities"
                enabled={connectedApps.strava}
                onToggle={() => toggleApp('strava')}
                status={connectedApps.strava ? 'Active' : 'Not Connected'}
              />
              <ConnectedAppItem
                icon="card-account-details-outline"
                name="Campus Student Card"
                desc="Sync university library study & fitness gym sessions"
                enabled={connectedApps.campusCard}
                onToggle={() => toggleApp('campusCard')}
                status="Connected (Accra Institute of Technology)"
              />

              <View style={styles.privacyNote}>
                <Ionicons name="shield-checkmark" size={18} color="#00C897" />
                <Text style={styles.privacyText}>
                  Your health and sensor data is encrypted and used only to track break activity and award points.
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalPrimaryBtn}
              activeOpacity={0.85}
              onPress={() => setShowConnectedApps(false)}
            >
              <Text style={styles.modalPrimaryBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── HELP & SUPPORT MODAL ── */}
      <Modal
        visible={showHelpModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowHelpModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Help & Campus Support</Text>
                <Text style={[styles.sheetSubtitle, { color: colors.textSecondary }]}>Frequently Asked Questions & Contact</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowHelpModal(false)}
                style={[styles.closeBtn, { backgroundColor: colors.background }]}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={[styles.faqCard, { backgroundColor: colors.background }]}>
                <Text style={[styles.faqQ, { color: colors.textPrimary }]}>❓ How does BreakTime detect when I'm sitting?</Text>
                <Text style={[styles.faqA, { color: colors.textSecondary }]}>
                  BreakTime reads your phone's accelerometer at 10 Hz to detect stationary postures versus walking or moving, prompting you when you hit your sedentary limit.
                </Text>
              </View>

              <View style={[styles.faqCard, { backgroundColor: colors.background }]}>
                <Text style={[styles.faqQ, { color: colors.textPrimary }]}>❓ How do I earn wellness points?</Text>
                <Text style={[styles.faqA, { color: colors.textSecondary }]}>
                  Complete stretch breaks (+25 pts), log hydration (+15 pts), meet step goals (+50 pts), or finish challenges (+100-300 pts).
                </Text>
              </View>

              <View style={[styles.faqCard, { backgroundColor: colors.background }]}>
                <Text style={[styles.faqQ, { color: colors.textPrimary }]}>❓ How do I redeem vouchers?</Text>
                <Text style={[styles.faqA, { color: colors.textSecondary }]}>
                  Head to the Rewards Catalog in your Profile. Once you have enough points, tap Redeem to generate a voucher code for campus cafes, printing, or digital subscriptions.
                </Text>
              </View>

              <Text style={[styles.supportLabel, { color: colors.textPrimary }]}>Have a question or feedback?</Text>
              <TextInput
                style={[styles.feedbackInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Type your message to the campus wellness coordinator..."
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={3}
                value={supportMessage}
                onChangeText={setSupportMessage}
              />

              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { marginTop: 12 }]}
                activeOpacity={0.85}
                disabled={isSendingFeedback}
                onPress={handleSendFeedback}
              >
                <Text style={styles.modalPrimaryBtnText}>
                  {isSendingFeedback ? 'Sending…' : 'Send Message'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Reusable Menu Row Component ───────────────────────────────────────────────
function MenuRow({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  value,
  onPress,
}: {
  icon: string;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle?: string;
  value?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={styles.menuRow} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.menuLeft}>
        <View style={[styles.menuIconBox, { backgroundColor: iconBg }]}>
          <Ionicons name={icon as any} size={20} color={iconColor} />
        </View>
        <View style={styles.menuTextBox}>
          <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>{title}</Text>
          {subtitle && <Text style={[styles.menuSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.menuRight}>
        {value && <Text style={[styles.menuValue, { color: colors.primary }]}>{value}</Text>}
        <Ionicons name="chevron-forward" size={17} color={colors.textTertiary} />
      </View>
    </TouchableOpacity>
  );
}

// ── Reusable Connected App Item ───────────────────────────────────────────────
function ConnectedAppItem({
  icon,
  name,
  desc,
  enabled,
  status,
  onToggle,
}: {
  icon: any;
  name: string;
  desc: string;
  enabled: boolean;
  status: string;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.appCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.appIconWrap, { backgroundColor: colors.background }]}>
        <MaterialCommunityIcons name={icon} size={26} color={colors.primary} />
      </View>
      <View style={styles.appInfo}>
        <Text style={[styles.appName, { color: colors.textPrimary }]}>{name}</Text>
        <Text style={[styles.appDesc, { color: colors.textSecondary }]}>{desc}</Text>
        <Text style={[styles.appStatus, { color: enabled ? '#00C897' : colors.textTertiary }]}>
          {status}
        </Text>
      </View>
      <Switch
        value={enabled}
        onValueChange={onToggle}
        trackColor={{ false: '#E2E8F0', true: '#6C3AE0' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8F9FD' },

  // ── Hero ──
  hero: {
    backgroundColor: '#6C3AE0',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroContent: {
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? 16 : 8,
    paddingBottom: 32,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: 'Poppins-Bold',
    fontSize: 28,
    color: '#FFFFFF',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#1E1B4B',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  heroInfo: { flex: 1 },
  heroName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 1,
  },
  campusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  campusText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  levelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  levelBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  editBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 14,
  },

  // XP bar
  xpRow: { gap: 6 },
  xpLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  xpTitle: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  xpLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: '#FFE082',
  },
  xpBarBg: {
    height: 9,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  xpBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 5,
  },

  // ── Stats Strip ──
  statsStripContainer: {
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 14,
  },
  statsStrip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: '#1A1A2E',
  },
  statLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#94A3B8',
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#F1F5F9',
  },

  // ── Menu List ──
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  menuSectionHeader: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    letterSpacing: 0.8,
    color: '#94A3B8',
    marginTop: 14,
    marginBottom: 8,
    paddingLeft: 4,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 4,
    paddingHorizontal: 16,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F8FAFC',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextBox: { flex: 1 },
  menuTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: '#1A1A2E',
  },
  menuSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#94A3B8',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuValue: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: '#6C3AE0',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },

  // Logout
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  logoutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoutIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: '#EF4444',
  },

  versionFooter: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 10,
  },

  // ── Modals ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '82%',
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  sheetTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#1A1A2E',
  },
  sheetSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  closeBtn: {
    padding: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
  },

  // Connected App items
  appCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  appIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  appInfo: { flex: 1, marginRight: 8 },
  appName: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: '#1A1A2E',
  },
  appDesc: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#64748B',
  },
  appStatus: {
    fontFamily: 'Poppins-Medium',
    fontSize: 10,
    marginTop: 2,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E6F8F3',
    borderRadius: 12,
    padding: 10,
    marginVertical: 12,
  },
  privacyText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#047857',
    flex: 1,
  },

  // FAQs
  faqCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  faqQ: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#1A1A2E',
    marginBottom: 4,
  },
  faqA: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  supportLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#1A1A2E',
    marginTop: 10,
    marginBottom: 6,
  },
  feedbackInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: '#1A1A2E',
    textAlignVertical: 'top',
    minHeight: 70,
  },

  modalPrimaryBtn: {
    backgroundColor: '#6C3AE0',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  modalPrimaryBtnText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
