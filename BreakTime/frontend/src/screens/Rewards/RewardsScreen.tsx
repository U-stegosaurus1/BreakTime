import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  StatusBar, Alert, Dimensions, ActivityIndicator, RefreshControl
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { rewardApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';

const { width } = Dimensions.get('window');

type Reward = {
  id: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
  bg: string;
  color: string;
  category: 'campus' | 'wellness' | 'digital';
};

const CATEGORY_STYLES: Record<string, { bg: string; color: string }> = {
  campus: { bg: '#F3E8FF', color: '#8B5CF6' },
  wellness: { bg: '#E6F8F3', color: '#00C897' },
  digital: { bg: '#EBF4FF', color: '#3B82F6' },
};

const DEFAULT_REWARDS: Reward[] = [
  { id: '1',  title: 'Free Print Credits (10 Pages)',        description: 'Print anywhere on campus for free.',                          cost: 200,  icon: 'printer',                bg: '#EBF4FF', color: '#3B82F6', category: 'campus'   },
  { id: '2',  title: '5% Campus Cafe Discount',              description: 'Valid at any campus cafe for one purchase.',                 cost: 300,  icon: 'coffee',                 bg: '#F3E8FF', color: '#8B5CF6', category: 'campus'   },
  { id: '3',  title: 'BreakTime Eco Water Bottle',           description: 'Pick up an insulated reusable bottle at the student center.',  cost: 350,  icon: 'bottle-tonic',           bg: '#E6F8F3', color: '#00C897', category: 'wellness' },
  { id: '4',  title: 'Gym Day Pass',                          description: 'One-day access to university fitness centre.',               cost: 400,  icon: 'dumbbell',               bg: '#E6F8F3', color: '#00C897', category: 'wellness' },
  { id: '5',  title: 'Healthy Fuel Snack Box',               description: 'Nutritious granola, mixed nuts, and fresh juice pack.',       cost: 450,  icon: 'food-apple',             bg: '#FFF3E8', color: '#F59E0B', category: 'wellness' },
  { id: '6',  title: 'Library Study Room Priority',           description: '2-hour priority booking on any quiet study room.',           cost: 500,  icon: 'bookshelf',              bg: '#F3E8FF', color: '#8B5CF6', category: 'campus'   },
  { id: '7',  title: 'Campus Bookstore 15% Off',             description: '15% discount on stationery, notebooks, and campus books.',    cost: 600,  icon: 'book-open-page-variant', bg: '#FFF3E8', color: '#F59E0B', category: 'campus'   },
  { id: '8',  title: 'Headspace Mindfulness (1 Month)',      description: 'Guided meditations and deep focus ambient soundscapes.',      cost: 750,  icon: 'meditation',             bg: '#EBF4FF', color: '#3B82F6', category: 'digital'  },
  { id: '9',  title: 'Spotify Premium (1 Month)',             description: 'Enjoy ad-free music during study sessions.',                 cost: 800,  icon: 'music-circle',           bg: '#E6F8F3', color: '#1DB954', category: 'digital'  },
  { id: '10', title: 'Campus Parking Day Pass',              description: 'Full-day student parking permit on designated campus lots.',  cost: 900,  icon: 'car',                    bg: '#F3E8FF', color: '#8B5CF6', category: 'campus'   },
  { id: '11', title: 'University Merch Voucher',              description: '$10 voucher for the university student apparel store.',       cost: 1000, icon: 'tshirt-crew',            bg: '#FFF3E8', color: '#F59E0B', category: 'campus'   },
  { id: '12', title: 'Audible Audiobook Credit',              description: '1 free audiobook credit to listen while taking walking breaks.', cost: 1200, icon: 'headphones',          bg: '#EBF4FF', color: '#3B82F6', category: 'digital'  },
];

type Category = 'all' | 'campus' | 'digital' | 'wellness';

export default function RewardsScreen() {
  const navigation = useNavigation<any>();
  const { colors, isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const [category, setCategory]       = useState<Category>('all');
  const [redeemedIds, setRedeemedIds] = useState<Set<string>>(new Set());

  const userPoints = user?.totalPoints ?? 0;

  // Fetch real rewards from backend
  const { data: serverRewards, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['rewards'],
    queryFn: async () => {
      try {
        const res = await rewardApi.getAll();
        if (res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend rewards fetch error:', err);
      }
      return null;
    },
  });

  // Redeem mutation
  const redeemMutation = useMutation({
    mutationFn: (rewardId: string) => rewardApi.redeem(rewardId),
    onSuccess: (_, rewardId) => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
    },
    onError: (err: any) => {
      console.warn('Backend redeem error:', err);
    },
  });

  const allRewards: Reward[] = useMemo(() => {
    if (serverRewards && serverRewards.length > 0) {
      return serverRewards.map((r: any) => {
        const cat = (r.category as any) || 'campus';
        const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.campus;
        return {
          id: r.id,
          title: r.title || 'Campus Reward',
          description: r.description || '',
          cost: r.cost || 500,
          icon: r.icon || 'gift',
          bg: style.bg,
          color: style.color,
          category: cat,
        };
      });
    }
    return DEFAULT_REWARDS;
  }, [serverRewards]);

  const filtered = category === 'all' ? allRewards : allRewards.filter(r => r.category === category);

  const handleRedeem = (item: Reward) => {
    if (redeemedIds.has(item.id)) {
      Alert.alert('Already Redeemed', 'You have already redeemed this reward voucher.');
      return;
    }
    if (userPoints < item.cost) {
      Alert.alert('Not Enough Points', `You need ${(item.cost - userPoints).toLocaleString()} more points to redeem this reward. Keep taking breaks!`);
      return;
    }

    Alert.alert('Confirm Redemption', `Redeem "${item.title}" for ${item.cost.toLocaleString()} pts?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Redeem',
        onPress: () => {
          redeemMutation.mutate(item.id);
          setRedeemedIds(prev => new Set([...prev, item.id]));
          const newPoints = Math.max(0, userPoints - item.cost);
          updateUser({ totalPoints: newPoints });

          const voucherCode = `BT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
          Alert.alert(
            '🎉 Voucher Redeemed!',
            `Reward: ${item.title}\nCode: ${voucherCode}\n\nPresent this code at the campus facility or copy it to your clipboard.`
          );
        },
      },
    ]);
  };

  const cats: { key: Category; label: string; ionIcon: string }[] = [
    { key: 'all',      label: 'All',      ionIcon: 'grid-outline'        },
    { key: 'campus',   label: 'Campus',   ionIcon: 'school-outline'      },
    { key: 'digital',  label: 'Digital',  ionIcon: 'laptop-outline'      },
    { key: 'wellness', label: 'Wellness', ionIcon: 'heart-outline'       },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.iconBtn, { backgroundColor: colors.surface }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Rewards Store</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Points Balance Banner */}
      <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
        <View>
          <Text style={styles.balanceLabel}>Your Points Balance</Text>
          <View style={styles.balanceRow}>
            <Ionicons name="star" size={24} color="#F59E0B" style={{ marginRight: 8 }} />
            <Text style={styles.balanceValue}>{userPoints.toLocaleString()}</Text>
            <Text style={styles.balanceSuffix}> pts</Text>
          </View>
          <Text style={styles.balanceHint}>Earn more points by taking active breaks & streaks</Text>
        </View>
        <Ionicons name="gift" size={40} color="rgba(255,255,255,0.4)" />
      </View>

      {/* Category Filter */}
      <View style={styles.catScrollRow}>
        <View style={styles.catRowInner}>
          {cats.map(c => (
            <TouchableOpacity
              key={c.key}
              style={[
                styles.catPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
                category === c.key && [styles.catPillActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
              ]}
              onPress={() => setCategory(c.key)}
            >
              <Ionicons name={c.ionIcon as any} size={16} color={category === c.key ? '#fff' : colors.textSecondary} />
              <Text style={[styles.catText, { color: colors.textSecondary }, category === c.key && styles.catTextActive]}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading && (
        <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 12 }} />
      )}

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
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
        renderItem={({ item }) => {
          const isRedeemed = redeemedIds.has(item.id);
          const canAfford  = userPoints >= item.cost;
          return (
            <View style={[styles.rewardCard, { backgroundColor: colors.surface, borderColor: colors.border }, isRedeemed && { opacity: 0.7 }]}>
              <View style={[styles.rewardIconWrap, { backgroundColor: isDarkMode ? `${item.color}26` : item.bg }]}>
                <MaterialCommunityIcons name={item.icon as any} size={26} color={item.color} />
              </View>
              <View style={styles.rewardInfo}>
                <Text style={[styles.rewardTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.rewardDesc, { color: colors.textSecondary }]} numberOfLines={2}>{item.description}</Text>
                <View style={styles.costRow}>
                  <Ionicons name="star" size={14} color={colors.primary} />
                  <Text style={[styles.costText, { color: colors.primary }]}>{item.cost.toLocaleString()} pts</Text>
                  {!canAfford && !isRedeemed && (
                    <Text style={[styles.shortText, { color: colors.textTertiary }]}>· need {(item.cost - userPoints).toLocaleString()} more</Text>
                  )}
                </View>
              </View>
              <TouchableOpacity
                style={[
                  styles.redeemBtn,
                  isRedeemed ? { backgroundColor: isDarkMode ? 'rgba(0, 200, 151, 0.16)' : '#E6F8F3' }
                    : canAfford ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.background },
                ]}
                onPress={() => handleRedeem(item)}
              >
                {isRedeemed ? (
                  <Ionicons name="checkmark-circle" size={20} color="#00C897" />
                ) : (
                  <Text style={[styles.redeemBtnText, { color: canAfford ? '#fff' : colors.textSecondary }]}>
                    {canAfford ? 'Redeem' : 'Locked'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          );
        }}
      />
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
  headerTitle: { fontFamily: 'Poppins-Bold', fontSize: 20, color: '#1A1A2E' },

  balanceCard: {
    margin: 20,
    backgroundColor: '#6C3AE0',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  balanceLabel: { fontFamily: 'Poppins-Medium', fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 4 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  balanceValue: { fontFamily: 'Poppins-Bold', fontSize: 32, color: '#FFFFFF' },
  balanceSuffix: { fontFamily: 'Poppins-Medium', fontSize: 16, color: 'rgba(255,255,255,0.85)', marginLeft: 4 },
  balanceHint: { fontFamily: 'Poppins-Regular', fontSize: 11, color: 'rgba(255,255,255,0.75)' },

  catScrollRow: { paddingHorizontal: 20, marginBottom: 12 },
  catRowInner: { flexDirection: 'row', gap: 8 },
  catPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#F5F3FF' },
  catPillActive: { backgroundColor: '#6C3AE0' },
  catText: { fontFamily: 'Poppins-Medium', fontSize: 12, color: '#9890B8' },
  catTextActive: { fontFamily: 'Poppins-Bold', color: '#FFFFFF' },

  listContent: { paddingHorizontal: 20, paddingBottom: 120 },

  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  rewardIconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rewardInfo: { flex: 1, marginRight: 8 },
  rewardTitle: { fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#1A1A2E', marginBottom: 2 },
  rewardDesc: { fontFamily: 'Poppins-Regular', fontSize: 11, color: '#9890B8', marginBottom: 6 },
  costRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  costText: { fontFamily: 'Poppins-Bold', fontSize: 12, color: '#6C3AE0' },
  shortText: { fontFamily: 'Poppins-Regular', fontSize: 11, color: '#EF4444' },

  redeemBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  redeemBtnText: { fontFamily: 'Poppins-Bold', fontSize: 13 },
});
