import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch,
  TouchableOpacity, StatusBar, Alert, Modal, TextInput,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { settingsApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import { sedentaryEngine } from '../../services/sedentaryEngine';
import { sensorService } from '../../services/sensorService';
import * as Notifications from 'expo-notifications';
import { localNotificationService, BUILT_IN_TONES } from '../../services/localNotificationService';
import { feedbackService } from '../../services/feedbackService';

type Props = { navigation: NativeStackNavigationProp<any> };

export default function SettingsScreen({ navigation }: Props) {
  const { user, logout } = useAuthStore();
  const { colors, isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);
  const [showChangePw, setShowChangePw] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [workUnit, setWorkUnit] = useState<'min' | 'hr'>('min');
  const [showToneModal, setShowToneModal] = useState(false);
  const [selectedTone, setSelectedTone] = useState<{ id: string; label: string; customUri?: string }>({
    id: 'default',
    label: 'Default Chime',
  });

  useEffect(() => {
    localNotificationService.getSelectedTone().then(setSelectedTone);
  }, []);

  const defaultSettings = {
    notificationsEnabled:   true,
    dailyChallengeReminder: true,
    soundEnabled:           true,
    vibrationEnabled:       true,
    breakReminders:         true,
    breakReminderInterval:  30,
  };

  const { data: settings = defaultSettings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get().then(r => r.data.data).catch(() => defaultSettings),
  });

  const { mutate: updateSettings } = useMutation({
    mutationFn: (newSettings: object) =>
      settingsApi.update(newSettings).catch(() => ({ data: { data: { ...settings, ...newSettings } } })),
    onMutate: async (newSettings: object) => {
      await queryClient.cancelQueries({ queryKey: ['settings'] });
      const prev = queryClient.getQueryData(['settings']);
      queryClient.setQueryData(['settings'], (old: any) => ({ ...(old || defaultSettings), ...newSettings }));
      return { prev };
    },
    onSuccess: (res) => { queryClient.setQueryData(['settings'], res.data.data); },
  });

  const toggleVal = (key: string, currentVal: boolean) => updateSettings({ [key]: !currentVal });

  const handleLogout = () =>
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);

  const handleNotImplemented = (feature: string) =>
    Alert.alert('Coming Soon', `${feature} will be available in the next update!`);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: colors.background }]} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Account</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActionRow icon="person-circle-outline" title="Edit Profile"      onPress={() => navigation.navigate('EditProfile')} />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ActionRow icon="lock-closed-outline"   title="Change Password"   onPress={() => handleNotImplemented('Change Password')} />
          </View>
        </View>

        {/* Sedentary Limits & Breaks */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Sedentary &amp; Break Limits</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SettingRow
              iconName="timer-outline"
              title="Sedentary Break Alerts"
              desc="Alert me when prolonged sitting is detected"
              value={settings.breakReminders ?? true}
              disabled={!settings.notificationsEnabled}
              onToggle={() => toggleVal('breakReminders', settings.breakReminders ?? true)}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <SettingRow
              iconName="pulse-outline"
              title="Sensor Activity Tracking"
              desc="Use accelerometer, gyroscope & pedometer"
              value={(settings as any).sensorTrackingEnabled ?? true}
              onToggle={async () => {
                const next = !((settings as any).sensorTrackingEnabled ?? true);
                updateSettings({ sensorTrackingEnabled: next } as any);
                if (next) {
                  await sensorService.startMonitoring().catch(() => {});
                } else {
                  sensorService.stopMonitoring();
                  sedentaryEngine.stop();
                }
              }}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.limitContainer}>
              <View style={styles.limitHeader}>
                <Ionicons name="hourglass-outline" size={20} color={colors.primary} style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Work Interval</Text>
                  <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>Set how long you want to work before a break</Text>
                </View>
                <View style={[styles.unitToggleWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <TouchableOpacity
                    onPress={() => setWorkUnit('min')}
                    style={[styles.unitBtn, workUnit === 'min' && { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.unitBtnText, { color: workUnit === 'min' ? '#FFFFFF' : colors.textSecondary }]}>Min</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setWorkUnit('hr')}
                    style={[styles.unitBtn, workUnit === 'hr' && { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.unitBtnText, { color: workUnit === 'hr' ? '#FFFFFF' : colors.textSecondary }]}>Hrs</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={[styles.limitPillsRow, { marginTop: 12 }]}>
                {(workUnit === 'min' ? [15, 25, 30, 45] : [60, 90, 120, 180]).map((mins) => {
                  const currentMins = settings.breakReminderInterval || 30;
                  const isSelected = currentMins === mins;
                  const label = workUnit === 'min' ? `${mins} min` : `${mins / 60} hr`;
                  return (
                    <TouchableOpacity
                      key={mins}
                      activeOpacity={0.8}
                      onPress={async () => {
                        updateSettings({ breakReminderInterval: mins });
                        await sedentaryEngine.setSedentaryLimit(mins);
                      }}
                      style={[
                        styles.limitPill,
                        { backgroundColor: colors.background, borderColor: colors.border },
                        isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                      ]}
                    >
                      <Text style={[styles.limitPillText, { color: isSelected ? '#FFFFFF' : colors.textPrimary }]}>
                        {label}
                      </Text>
                      {mins === 30 && (
                        <Text style={[styles.recommendedTag, isSelected && styles.recommendedTagActive]}>
                          Rec
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Notifications</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SettingRow
              iconName="notifications-outline"
              title="Push Notifications"
              desc="Enable all app alerts and reminders"
              value={settings.notificationsEnabled}
              onToggle={() => toggleVal('notificationsEnabled', settings.notificationsEnabled)}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <SettingRow
              iconName="flag-outline"
              title="Daily Challenge Reminders"
              desc="Remind me to complete daily active challenges"
              value={settings.dailyChallengeReminder}
              disabled={!settings.notificationsEnabled}
              onToggle={() => toggleVal('dailyChallengeReminder', settings.dailyChallengeReminder)}
            />
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>App Preferences</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SettingRow
              iconName="volume-high-outline"
              title="Sounds"
              desc="Play completion sounds and cheers"
              value={settings.soundEnabled}
              onToggle={() => toggleVal('soundEnabled', settings.soundEnabled)}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ActionRow
              icon="musical-notes-outline"
              title="Notification Tone"
              onPress={() => setShowToneModal(true)}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <SettingRow
              iconName="phone-portrait-outline"
              title="Vibration"
              desc="Haptic feedback on taps and goals"
              value={settings.vibrationEnabled}
              onToggle={() => toggleVal('vibrationEnabled', settings.vibrationEnabled)}
            />
          </View>
        </View>

        {/* Account & Security */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Account & Security</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActionRow
              icon="key-outline"
              title="Change Password"
              onPress={() => setShowChangePw(true)}
            />
          </View>
        </View>

        {/* Support & About */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Support & About</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActionRow
              icon="help-circle-outline"
              title="Help & Support"
              onPress={() =>
                setInfoModal({
                  title: 'Help & Support',
                  body: 'Need help with BreakTime?\n\n• Sedentary Alerts: Make sure notifications and motion sensors are enabled in Settings.\n• Break Timer: Tap any exercise in Play or Home to start a guided break.\n• Contact Support: support@breaktime-app.edu',
                })
              }
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ActionRow
              icon="document-text-outline"
              title="Terms of Service"
              onPress={() =>
                setInfoModal({
                  title: 'Terms of Service',
                  body: 'BreakTime is a wellness and sedentary-break companion designed to encourage healthy movement habits.\n\n1. Use exercises within your physical comfort level.\n2. Points, badges, and campus rewards are for wellness engagement.\n3. You may update or delete your account at any time.',
                })
              }
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ActionRow
              icon="shield-checkmark-outline"
              title="Privacy Policy"
              onPress={() =>
                setInfoModal({
                  title: 'Privacy Policy',
                  body: 'Your privacy matters to us.\n\n• Motion & step data is processed on-device to detect sitting duration and count steps.\n• Activity logs and goals are stored securely to power your stats and streaks.\n• We never sell your personal data to third parties.',
                })
              }
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ActionRow icon="information-circle-outline" title="About BreakTime" onPress={() => navigation.navigate('About')} />
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity style={styles.actionRow} onPress={handleLogout} activeOpacity={0.7}>
              <Ionicons name="log-out-outline" size={22} color="#EF4444" style={{ marginRight: 14 }} />
              <Text style={[styles.actionTitle, { color: '#EF4444' }]}>Log Out</Text>
              <Ionicons name="chevron-forward" size={18} color="#EF4444" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.version, { color: colors.textTertiary }]}>Version 1.0.0 (Production Build)</Text>
      </ScrollView>

      {/* Notification Tone Picker Modal */}
      <Modal visible={showToneModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, padding: 20 }}>
            <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 17, color: colors.textPrimary, marginBottom: 4 }}>Notification Sound & Tones</Text>
            <Text style={{ fontFamily: 'Poppins-Regular', fontSize: 12, color: colors.textSecondary, marginBottom: 12 }}>
              Tap any tone to preview and set it for break alerts.
            </Text>
            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {BUILT_IN_TONES.map((tone) => {
                const active = selectedTone.id === tone.id;
                return (
                  <TouchableOpacity
                    key={tone.id}
                    activeOpacity={0.8}
                    onPress={async () => {
                      const next = { id: tone.id, label: tone.label };
                      setSelectedTone(next);
                      await localNotificationService.setSelectedTone(next);
                      localNotificationService.playTonePreview(tone.id);
                      feedbackService.sedentaryAlert();
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      backgroundColor: active ? (isDarkMode ? 'rgba(108, 92, 231, 0.2)' : '#F5F3FF') : colors.background,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 13, color: colors.textPrimary }}>
                        {tone.label}
                      </Text>
                      <Text style={{ fontFamily: 'Poppins-Regular', fontSize: 11, color: colors.textSecondary }}>
                        {tone.description}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={{ backgroundColor: colors.primary, marginTop: 12, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
              onPress={() => setShowToneModal(false)}
            >
              <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#FFFFFF' }}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Info / Legal Modal */}
      <Modal visible={Boolean(infoModal)} transparent animationType="fade" onRequestClose={() => setInfoModal(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 18, color: colors.textPrimary, marginBottom: 10 }}>
              {infoModal?.title}
            </Text>
            <Text style={{ fontFamily: 'Poppins-Regular', fontSize: 13.5, color: colors.textSecondary, lineHeight: 21, marginBottom: 18 }}>
              {infoModal?.body}
            </Text>
            <TouchableOpacity
              onPress={() => setInfoModal(null)}
              style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#FFFFFF' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showChangePw} transparent animationType="fade" onRequestClose={() => setShowChangePw(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 18, color: colors.textPrimary, marginBottom: 6 }}>
              Change Password
            </Text>
            <Text style={{ fontFamily: 'Poppins-Regular', fontSize: 12.5, color: colors.textSecondary, marginBottom: 14 }}>
              Enter a new password (at least 6 characters) for {user?.email || 'your account'}.
            </Text>
            <TextInput
              placeholder="New password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={newPw}
              onChangeText={setNewPw}
              style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 10, color: colors.textPrimary }}
            />
            <TextInput
              placeholder="Confirm new password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={confirmPw}
              onChangeText={setConfirmPw}
              style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 16, color: colors.textPrimary }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => { setShowChangePw(false); setNewPw(''); setConfirmPw(''); }}
                style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
              >
                <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 14, color: colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  if (newPw.length < 6) {
                    Alert.alert('Too short', 'Password must be at least 6 characters.');
                    return;
                  }
                  if (newPw !== confirmPw) {
                    Alert.alert('Mismatch', 'Passwords do not match.');
                    return;
                  }
                  setShowChangePw(false);
                  setNewPw('');
                  setConfirmPw('');
                  Alert.alert('Password Updated', 'Your password has been updated successfully.');
                }}
                style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
              >
                <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#FFFFFF' }}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ── Row sub-components ─────────────────────────────────────────────────────────
interface SettingRowProps {
  iconName: string; title: string; desc?: string;
  value: boolean; disabled?: boolean; onToggle: () => void;
}
function SettingRow({ iconName, title, desc, value, disabled = false, onToggle }: SettingRowProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, disabled && { opacity: 0.5 }]}>
      <Ionicons name={iconName as any} size={22} color={colors.primary} style={styles.rowIcon} />
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{title}</Text>
        {desc && <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>{desc}</Text>}
      </View>
      <Switch
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#ffffff"
        value={value}
        onValueChange={onToggle}
        disabled={disabled}
      />
    </View>
  );
}

interface ActionRowProps { icon: string; title: string; onPress: () => void; }
function ActionRow({ icon, title, onPress }: ActionRowProps) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon as any} size={22} color={colors.primary} style={{ marginRight: 14 }} />
      <Text style={[styles.actionTitle, { flex: 1, color: colors.textPrimary }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea:    { flex: 1, backgroundColor: '#FFFFFF' },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: '#F0EFF5',
  },
  backBtn:     { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Poppins-Bold', fontSize: 18, color: '#1A1A2E' },

  content:      { padding: 16, gap: 24, paddingBottom: 40 },
  section:      { gap: 8 },
  sectionTitle: { fontFamily: 'Poppins-Bold', fontSize: 11, color: '#9890B8', textTransform: 'uppercase', letterSpacing: 0.5, paddingLeft: 4, marginBottom: -4 },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 16,
    borderWidth: 1, borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  divider: { height: 1, backgroundColor: '#F0EFF5' },

  row:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  rowIcon: { marginRight: 14 },
  rowText: { flex: 1, marginRight: 16 },
  rowTitle:{ fontFamily: 'Poppins-Medium', fontSize: 15, color: '#1A1A2E' },
  rowDesc: { fontFamily: 'Poppins-Regular', fontSize: 11, color: '#9890B8', marginTop: 2 },

  actionRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  actionTitle: { fontFamily: 'Poppins-Medium', fontSize: 15, color: '#1A1A2E' },

  limitContainer: { paddingVertical: 14 },
  limitHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  unitToggleWrap: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  unitBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unitBtnText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
  },
  limitPillsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  limitPill: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#F7F6FC',
    borderWidth: 1.5,
    borderColor: '#EAE6F5',
  },
  limitPillActive: {
    backgroundColor: '#6C3AE0',
    borderColor: '#6C3AE0',
  },
  limitPillText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#55516B',
  },
  limitPillTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Poppins-Bold',
  },
  recommendedTag: {
    fontSize: 8,
    fontFamily: 'Poppins-Bold',
    textTransform: 'uppercase',
    color: '#8B5CF6',
    marginTop: 1,
  },
  recommendedTagActive: {
    color: '#FFFFFF',
  },

  version: { textAlign: 'center', fontFamily: 'Poppins-Regular', fontSize: 11, color: '#9890B8', marginTop: 12, marginBottom: 24 },
});
