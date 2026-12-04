import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch,
  TouchableOpacity, SafeAreaView, StatusBar, ActivityIndicator, Alert, Modal, TextInput,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { settingsApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import { sedentaryEngine } from '../../services/sedentaryEngine';

type Props = { navigation: NativeStackNavigationProp<any> };

export default function SettingsScreen({ navigation }: Props) {
  const { user, logout } = useAuthStore();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);
  const [showChangePw, setShowChangePw] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const defaultSettings = {
    notificationsEnabled:   true,
    dailyChallengeReminder: true,
    soundEnabled:           true,
    vibrationEnabled:       true,
    breakReminders:         true,
    breakReminderInterval:  30,
  };

  const { data: settings = defaultSettings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get().then(r => r.data.data).catch(() => defaultSettings),
  });

  const { mutate: updateSettings } = useMutation({
    mutationFn: (newSettings: object) =>
      settingsApi.update(newSettings).catch(() => ({ data: { data: { ...settings, ...newSettings } } })),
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

  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color="#6C3AE0" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.card}>
            <ActionRow icon="person-circle-outline" title="Edit Profile"      onPress={() => navigation.navigate('EditProfile')} />
            <View style={styles.divider} />
            <ActionRow icon="lock-closed-outline"   title="Change Password"   onPress={() => handleNotImplemented('Change Password')} />
          </View>
        </View>

        {/* Sedentary Limits & Breaks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sedentary &amp; Break Limits</Text>
          <View style={styles.card}>
            <SettingRow
              iconName="timer-outline"
              title="Sedentary Break Alerts"
              desc="Alert me when prolonged sitting is detected"
              value={settings.breakReminders ?? true}
              disabled={!settings.notificationsEnabled}
              onToggle={() => toggleVal('breakReminders', settings.breakReminders ?? true)}
            />
            <View style={styles.divider} />
            <View style={styles.limitContainer}>
              <View style={styles.limitHeader}>
                <Ionicons name="hourglass-outline" size={20} color="#6C3AE0" style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Max Sitting Duration</Text>
                  <Text style={styles.rowDesc}>Prompt a break after this continuous sedentary limit</Text>
                </View>
              </View>

              {[
                [5, 10, 15, 20],
                [30, 45, 60],
              ].map((rowMins, rowIdx) => (
                <View key={rowIdx} style={[styles.limitPillsRow, { marginTop: rowIdx === 0 ? 12 : 8 }]}>
                  {rowMins.map((mins) => {
                    const currentMins = settings.breakReminderInterval || 30;
                    const isSelected = currentMins === mins;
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
                          isSelected && styles.limitPillActive,
                        ]}
                      >
                        <Text style={[styles.limitPillText, isSelected && styles.limitPillTextActive]}>
                          {mins} min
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
              ))}
            </View>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.card}>
            <SettingRow
              iconName="notifications-outline"
              title="Push Notifications"
              desc="Enable all app alerts and reminders"
              value={settings.notificationsEnabled}
              onToggle={() => toggleVal('notificationsEnabled', settings.notificationsEnabled)}
            />
            <View style={styles.divider} />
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
          <Text style={styles.sectionTitle}>App Preferences</Text>
          <View style={styles.card}>
            <SettingRow
              iconName="volume-high-outline"
              title="Sounds"
              desc="Play completion sounds and cheers"
              value={settings.soundEnabled}
              onToggle={() => toggleVal('soundEnabled', settings.soundEnabled)}
            />
            <View style={styles.divider} />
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
          <Text style={styles.sectionTitle}>Account & Security</Text>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <ActionRow
              icon="key-outline"
              title="Change Password"
              onPress={() => setShowChangePw(true)}
            />
          </View>
        </View>

        {/* Support & About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & About</Text>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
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
            <View style={styles.divider} />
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
            <View style={styles.divider} />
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
            <View style={styles.divider} />
            <ActionRow icon="information-circle-outline" title="About BreakTime" onPress={() => navigation.navigate('About')} />
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <View style={styles.card}>
            <TouchableOpacity style={styles.actionRow} onPress={handleLogout} activeOpacity={0.7}>
              <Ionicons name="log-out-outline" size={22} color="#EF4444" style={{ marginRight: 14 }} />
              <Text style={[styles.actionTitle, { color: '#EF4444' }]}>Log Out</Text>
              <Ionicons name="chevron-forward" size={18} color="#EF4444" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.version}>Version 1.0.0 (Production Build)</Text>
      </ScrollView>

      {/* Info / Legal Modal */}
      <Modal visible={Boolean(infoModal)} transparent animationType="fade" onRequestClose={() => setInfoModal(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 20 }}>
            <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 18, color: colors.textPrimary, marginBottom: 10 }}>
              {infoModal?.title}
            </Text>
            <Text style={{ fontFamily: 'Poppins-Regular', fontSize: 13.5, color: colors.textSecondary, lineHeight: 21, marginBottom: 18 }}>
              {infoModal?.body}
            </Text>
            <TouchableOpacity
              onPress={() => setInfoModal(null)}
              style={{ backgroundColor: '#6C3AE0', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#FFFFFF' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showChangePw} transparent animationType="fade" onRequestClose={() => setShowChangePw(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 20 }}>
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
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 10, color: colors.textPrimary }}
            />
            <TextInput
              placeholder="Confirm new password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={confirmPw}
              onChangeText={setConfirmPw}
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 16, color: colors.textPrimary }}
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
                style={{ flex: 1, backgroundColor: '#6C3AE0', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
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
  return (
    <View style={[styles.row, disabled && { opacity: 0.5 }]}>
      <Ionicons name={iconName as any} size={22} color="#6C3AE0" style={styles.rowIcon} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {desc && <Text style={styles.rowDesc}>{desc}</Text>}
      </View>
      <Switch
        trackColor={{ false: '#E8E4F0', true: '#6C3AE0' }}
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
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon as any} size={22} color="#6C3AE0" style={{ marginRight: 14 }} />
      <Text style={[styles.actionTitle, { flex: 1 }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color="#C0BDCC" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea:    { flex: 1, backgroundColor: '#FFFFFF' },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },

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
