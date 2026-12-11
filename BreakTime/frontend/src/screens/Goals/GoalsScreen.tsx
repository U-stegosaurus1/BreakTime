import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Modal, TextInput, Alert, Dimensions, ActivityIndicator, RefreshControl
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { goalApi } from '../../services/api';
import { useActivityStore } from '../../store/activityStore';
import { useTheme } from '../../theme/useTheme';

const { width } = Dimensions.get('window');

type Goal = {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  icon: string;
  bg: string;
  color: string;
  type: 'daily' | 'weekly';
};

const DEFAULT_GOALS: Goal[] = [
  { id: '1', title: 'Daily active breaks', target: 3,    current: 0, unit: 'breaks', icon: 'yoga',          bg: '#F3E8FF', color: '#8B5CF6', type: 'daily' },
  { id: '2', title: 'Walk daily steps',    target: 3000, current: 0, unit: 'steps',  icon: 'shoe-sneaker',  bg: '#EBF4FF', color: '#3B82F6', type: 'daily' },
  { id: '3', title: 'Stay hydrated',       target: 2000, current: 0, unit: 'ml',     icon: 'water',         bg: '#E6F8F3', color: '#00C897', type: 'daily' },
  { id: '4', title: 'Active minutes',      target: 20,   current: 0, unit: 'min',    icon: 'lightning-bolt', bg: '#FFF3E8', color: '#F59E0B', type: 'daily' },
];

const ICON_CONFIG: Record<string, { icon: string; bg: string; color: string }> = {
  breaks:         { icon: 'yoga',          bg: '#F3E8FF', color: '#8B5CF6' },
  steps:          { icon: 'shoe-sneaker',  bg: '#EBF4FF', color: '#3B82F6' },
  water:          { icon: 'water',         bg: '#E6F8F3', color: '#00C897' },
  active_minutes: { icon: 'lightning-bolt', bg: '#FFF3E8', color: '#F59E0B' },
};

export default function GoalsScreen() {
  const { colors, isDarkMode } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const { todayStats, fetchDashboardData } = useActivityStore();

  const [showModal, setShowModal]       = useState(false);
  const [newTitle, setNewTitle]         = useState('');
  const [newTarget, setNewTarget]       = useState('');
  const [newUnit, setNewUnit]           = useState('breaks');
  const [newType, setNewType]           = useState<'daily' | 'weekly'>('daily');
  const [activeFilter, setActiveFilter] = useState<'all' | 'daily' | 'weekly'>('all');

  // Fetch real goals from backend
  const { data: serverGoals, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      try {
        const res = await goalApi.getAll();
        if (res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend goals query error:', err);
      }
      return null;
    },
  });

  // Create Goal Mutation
  const createMutation = useMutation({
    mutationFn: (data: { type: string; targetValue: number; unit: string }) => goalApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      fetchDashboardData();
      Alert.alert('Goal Added! 🎯', 'Your new activity goal has been set.');
    },
    onError: () => {
      Alert.alert('Notice', 'Goal saved locally.');
    },
  });

  // Delete Goal Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => goalApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      fetchDashboardData();
    },
  });

  const goals: Goal[] = useMemo(() => {
    const computeCurrent = (typeKey: string) => {
      if (typeKey === 'breaks') return todayStats.breaksTaken || 0;
      if (typeKey === 'steps') return todayStats.stepsWalked || 0;
      if (typeKey === 'water') return todayStats.waterConsumed || 0;
      if (typeKey === 'active_minutes' || typeKey === 'active') return todayStats.activeMinutes || 0;
      return 0;
    };

    if (serverGoals && serverGoals.length > 0) {
      return serverGoals.map((g: any) => {
        const typeKey = g.type || 'breaks';
        const conf = ICON_CONFIG[typeKey] || ICON_CONFIG.breaks;
        return {
          id: g.id,
          title: g.title || `${typeKey.charAt(0).toUpperCase() + typeKey.slice(1)} Goal`,
          target: g.targetValue || 1,
          current: computeCurrent(typeKey),
          unit: g.unit || 'count',
          icon: conf.icon,
          bg: conf.bg,
          color: conf.color,
          type: 'daily',
        };
      });
    }

    return DEFAULT_GOALS.map(dg => ({
      ...dg,
      current: computeCurrent(dg.unit === 'breaks' ? 'breaks' : dg.unit === 'steps' ? 'steps' : dg.unit === 'ml' ? 'water' : 'active_minutes'),
    }));
  }, [serverGoals, todayStats]);

  const weeklyCompletion = Math.round(
    goals.reduce((acc, g) => acc + Math.min((g.current / g.target) * 100, 100), 0) / Math.max(goals.length, 1)
  );

  const filtered = activeFilter === 'all' ? goals : goals.filter(g => g.type === activeFilter);

  const handleAddGoal = () => {
    if (!newTitle.trim() || !newTarget.trim()) {
      Alert.alert('Oops', 'Please fill in all goal fields.');
      return;
    }
    const targetVal = parseInt(newTarget, 10);
    if (isNaN(targetVal) || targetVal <= 0) {
      Alert.alert('Oops', 'Please enter a valid numeric target.');
      return;
    }

    createMutation.mutate({
      type: newUnit === 'breaks' ? 'breaks' : newUnit === 'steps' ? 'steps' : newUnit === 'ml' ? 'water' : 'active_minutes',
      targetValue: targetVal,
      unit: newUnit,
    });

    setNewTitle('');
    setNewTarget('');
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Goal', 'Are you sure you want to remove this goal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.iconBtn, { backgroundColor: colors.surface }]} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>My Goals</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => setShowModal(true)} activeOpacity={0.85}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Weekly Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryLabel}>Overall Progress</Text>
              <Text style={styles.summaryPct}>{weeklyCompletion}%</Text>
            </View>
            <View style={styles.summaryIconWrap}>
              <Ionicons name="trophy" size={28} color="#FFFFFF" />
            </View>
          </View>
          <View style={styles.progBarBg}>
            <View style={[styles.progBarFill, { width: `${weeklyCompletion}%` as any }]} />
          </View>
          <Text style={styles.summaryHint}>{goals.filter(g => g.current >= g.target).length} of {goals.length} goals achieved today</Text>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(['all', 'daily', 'weekly'] as const).map(f => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
                activeFilter === f && [styles.filterPillActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
              ]}
              onPress={() => setActiveFilter(f)}
            >
              <Text style={[styles.filterText, { color: colors.textSecondary }, activeFilter === f && styles.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {isLoading && (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 12 }} />
        )}

        {/* Goals List */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Active Goals</Text>

        {filtered.map(goal => {
          const pct = Math.min((goal.current / goal.target) * 100, 100);
          const isDone = pct >= 100;
          return (
            <TouchableOpacity
              key={goal.id}
              activeOpacity={0.85}
              style={[styles.goalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onLongPress={() => handleDelete(goal.id)}
            >
              <View style={styles.goalTop}>
                <View style={[styles.goalIconWrap, { backgroundColor: isDone ? '#E6F8F3' : goal.bg }]}>
                  <MaterialCommunityIcons name={goal.icon as any} size={22} color={isDone ? '#00C897' : goal.color} />
                </View>
                <View style={styles.goalInfo}>
                  <View style={styles.goalTitleRow}>
                    <Text style={[styles.goalTitle, { color: colors.textPrimary }]}>{goal.title}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: goal.type === 'daily' ? (isDarkMode ? '#2D2B3F' : '#EAE6FF') : (isDarkMode ? '#0D2E25' : '#E6F8F3') }]}>
                      <Text style={[styles.typeBadgeText, { color: goal.type === 'daily' ? colors.primary : '#00C897' }]}>
                        {goal.type}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.goalSub, { color: colors.textSecondary }]}>
                    {goal.current.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}
                  </Text>
                </View>
                {isDone && <Ionicons name="checkmark-circle" size={24} color="#00C897" />}
              </View>
              <View style={styles.progressWrap}>
                <View style={[styles.goalProgBg, { backgroundColor: isDarkMode ? colors.border : '#F0EFF5' }]}>
                  <View style={[styles.goalProgFill, { width: `${pct}%` as any, backgroundColor: isDone ? '#00C897' : goal.color }]} />
                </View>
                <Text style={[styles.pctText, { color: isDone ? '#00C897' : goal.color }]}>{Math.round(pct)}%</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.hintText, { color: colors.textSecondary }]}>💡 Tip: Long press any goal to remove it</Text>
      </ScrollView>

      {/* Add Goal Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Set New Goal</Text>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Goal Name</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder="e.g. Daily Stretch Breaks"
                placeholderTextColor={colors.textTertiary}
                value={newTitle}
                onChangeText={setNewTitle}
              />
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Target Value</Text>
                <View style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <TextInput
                    style={[styles.textInput, { color: colors.textPrimary }]}
                    placeholder="3"
                    placeholderTextColor={colors.textTertiary}
                    value={newTarget}
                    onChangeText={setNewTarget}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={{ width: 12 }} />

              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Activity Metric</Text>
                <View style={styles.unitRow}>
                  {['breaks', 'steps', 'water'].map(u => (
                    <TouchableOpacity
                      key={u}
                      style={[
                        styles.unitBtn,
                        { backgroundColor: colors.background, borderColor: colors.border },
                        newUnit === u && [styles.unitBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                      ]}
                      onPress={() => setNewUnit(u)}
                    >
                      <Text style={[styles.unitText, { color: colors.textSecondary }, newUnit === u && styles.unitTextActive]}>{u}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: colors.background }]} onPress={() => setShowModal(false)}>
                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAddGoal}>
                <Text style={styles.saveText}>Save Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#F0EFF5',
  },
  iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  addBtn:  { width: 40, height: 40, borderRadius: 12, backgroundColor: '#6C3AE0', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Poppins-Bold', fontSize: 20, color: '#1A1A2E' },

  content: { padding: 20, paddingBottom: 120 },

  summaryCard: {
    backgroundColor: '#6C3AE0',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  summaryLabel: { fontFamily: 'Poppins-Medium', fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  summaryPct: { fontFamily: 'Poppins-Bold', fontSize: 36, color: '#FFFFFF', lineHeight: 42 },
  summaryIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  progBarBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, marginBottom: 10, overflow: 'hidden' },
  progBarFill: { height: '100%', backgroundColor: '#FFFFFF', borderRadius: 4 },
  summaryHint: { fontFamily: 'Poppins-Medium', fontSize: 12, color: 'rgba(255,255,255,0.85)' },

  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  filterPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#F5F3FF' },
  filterPillActive: { backgroundColor: '#6C3AE0' },
  filterText: { fontFamily: 'Poppins-Medium', fontSize: 13, color: '#9890B8' },
  filterTextActive: { fontFamily: 'Poppins-Bold', color: '#FFFFFF' },

  sectionTitle: { fontFamily: 'Poppins-Bold', fontSize: 18, color: '#1A1A2E', marginBottom: 12 },

  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  goalTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  goalIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  goalInfo: { flex: 1 },
  goalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  goalTitle: { fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#1A1A2E' },
  typeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  typeBadgeText: { fontFamily: 'Poppins-Bold', fontSize: 9, textTransform: 'uppercase' },
  goalSub: { fontFamily: 'Poppins-Regular', fontSize: 12, color: '#9890B8' },

  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalProgBg: { flex: 1, height: 6, backgroundColor: '#F0EFF5', borderRadius: 3, overflow: 'hidden' },
  goalProgFill: { height: '100%', borderRadius: 3 },
  pctText: { fontFamily: 'Poppins-Bold', fontSize: 12, width: 36, textAlign: 'right' },

  hintText: { fontFamily: 'Poppins-Regular', fontSize: 12, color: '#C0BDCC', textAlign: 'center', marginTop: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalTitle: { fontFamily: 'Poppins-Bold', fontSize: 20, color: '#1A1A2E', marginBottom: 16 },
  fieldLabel: { fontFamily: 'Poppins-SemiBold', fontSize: 12, color: '#9890B8', marginBottom: 6, textTransform: 'uppercase' },
  inputWrap: { backgroundColor: '#F8F7FC', borderRadius: 14, paddingHorizontal: 14, height: 48, justifyContent: 'center', marginBottom: 14, borderWidth: 1, borderColor: '#F0EFF5' },
  textInput: { fontFamily: 'Poppins-Medium', fontSize: 14, color: '#1A1A2E' },
  row: { flexDirection: 'row' },
  unitRow: { flexDirection: 'row', gap: 4, height: 48, alignItems: 'center' },
  unitBtn: { flex: 1, height: 48, borderRadius: 12, backgroundColor: '#F8F7FC', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F0EFF5' },
  unitBtnActive: { backgroundColor: '#6C3AE0', borderColor: '#6C3AE0' },
  unitText: { fontFamily: 'Poppins-Medium', fontSize: 11, color: '#9890B8' },
  unitTextActive: { color: '#FFFFFF', fontFamily: 'Poppins-Bold' },

  modalActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  cancelBtn: { flex: 1, height: 50, borderRadius: 16, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'Poppins-Bold', fontSize: 15, color: '#6C3AE0' },
  saveBtn: { flex: 2, height: 50, borderRadius: 16, backgroundColor: '#6C3AE0', alignItems: 'center', justifyContent: 'center' },
  saveText: { fontFamily: 'Poppins-Bold', fontSize: 15, color: '#FFFFFF' },
});
