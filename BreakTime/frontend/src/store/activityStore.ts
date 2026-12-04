import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activityApi, goalApi } from '../services/api';

export interface Goal {
  id: string;
  type: string;
  targetValue: number;
  unit: string;
  isActive: boolean;
  currentValue?: number;
  percentage?: number;
}

export interface TodayStats {
  breaksTaken: number;
  stepsWalked: number;
  activeMinutes: number;
  waterConsumed: number;
}

interface ActivityState {
  goals: Goal[];
  todayStats: TodayStats;
  isLoading: boolean;
  fetchDashboardData: () => Promise<void>;
  recordLocalActivity: (type: 'breaks' | 'steps' | 'active_minutes' | 'water', amount: number) => Promise<void>;
}

const defaultStats: TodayStats = {
  breaksTaken: 0,
  stepsWalked: 0,
  activeMinutes: 0,
  waterConsumed: 0,
};

function getTodayKey() {
  return `breaktime_daily_stats_${new Date().toISOString().slice(0, 10)}`;
}

async function loadLocalStats(): Promise<TodayStats> {
  try {
    const raw = await AsyncStorage.getItem(getTodayKey());
    if (raw) return { ...defaultStats, ...JSON.parse(raw) };
  } catch {
    // ignore storage read error
  }
  return { ...defaultStats };
}

async function saveLocalStats(stats: TodayStats): Promise<void> {
  try {
    await AsyncStorage.setItem(getTodayKey(), JSON.stringify(stats));
  } catch {
    // ignore storage write error
  }
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  goals: [],
  todayStats: defaultStats,
  isLoading: false,

  fetchDashboardData: async () => {
    set({ isLoading: true });
    const localStats = await loadLocalStats();

    try {
      const [goalsRes, todayRes] = await Promise.all([
        goalApi.getAll(),
        activityApi.getToday(),
      ]);

      const goals: Goal[] = goalsRes.data?.data || [];
      const summary = todayRes.data?.data?.summary || {};

      const mergedStats: TodayStats = {
        breaksTaken: Math.max(summary['breaks'] || 0, localStats.breaksTaken),
        stepsWalked: Math.max(Math.round(summary['steps'] || 0), localStats.stepsWalked),
        activeMinutes: Math.max(Math.round(summary['active_minutes'] || 0), localStats.activeMinutes),
        waterConsumed: Math.max(Math.round(summary['water'] || 0), localStats.waterConsumed),
      };

      await saveLocalStats(mergedStats);
      set({ goals, todayStats: mergedStats, isLoading: false });
    } catch (error) {
      console.warn('Failed to fetch dashboard data (using local stats):', error);
      set({ todayStats: localStats, isLoading: false });
    }
  },

  recordLocalActivity: async (type, amount) => {
    const current = get().todayStats;
    const updated: TodayStats = {
      breaksTaken: type === 'breaks' ? current.breaksTaken + amount : current.breaksTaken,
      stepsWalked: type === 'steps' ? current.stepsWalked + Math.round(amount) : current.stepsWalked,
      activeMinutes: type === 'active_minutes' ? current.activeMinutes + Math.round(amount) : current.activeMinutes,
      waterConsumed: type === 'water' ? current.waterConsumed + Math.round(amount) : current.waterConsumed,
    };
    set({ todayStats: updated });
    await saveLocalStats(updated);
  },
}));
