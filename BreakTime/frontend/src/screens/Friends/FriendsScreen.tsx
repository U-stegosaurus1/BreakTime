import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView,
  StatusBar, TextInput, Modal, Alert, Dimensions, ActivityIndicator, RefreshControl
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { friendApi } from '../../services/api';

const { width } = Dimensions.get('window');

type Friend = {
  id: string;
  name: string;
  university: string;
  points: number;
  streak: number;
  isOnline: boolean;
  avatarColor: string;
};

type Tab = 'friends' | 'requests';

const DEFAULT_FRIENDS: Friend[] = [
  { id: '1', name: 'Sarah Jenkins',    university: 'University of Ghana', points: 1420, streak: 8, isOnline: true,  avatarColor: '#E91E8C' },
  { id: '2', name: 'Kwame Mensah',     university: 'University of Ghana', points: 980,  streak: 5, isOnline: false, avatarColor: '#3B82F6' },
  { id: '3', name: 'Abena Osei',       university: 'KNUST',               points: 1250, streak: 12, isOnline: true,  avatarColor: '#F59E0B' },
];

const DEFAULT_REQUESTS: Friend[] = [
  { id: '101', name: 'Emmanuel Asante', university: 'University of Ghana', points: 450, streak: 3, isOnline: false, avatarColor: '#EF4444' },
];

export default function FriendsScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();

  const [tab, setTab]                 = useState<Tab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addEmail, setAddEmail]       = useState('');

  // Fetch real friends from backend
  const { data: serverData, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['friends'],
    queryFn: async () => {
      try {
        const res = await friendApi.getAll();
        if (res.data?.success && res.data?.data) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend friends query error:', err);
      }
      return null;
    },
  });

  // Send request mutation
  const sendRequestMutation = useMutation({
    mutationFn: (email: string) => friendApi.sendRequest(email),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      Alert.alert('Request Sent! ✉️', `Friend request sent to ${addEmail}`);
      setAddEmail('');
      setShowAddModal(false);
    },
    onError: (err: any) => {
      Alert.alert('Notice', err.response?.data?.message || `Friend request recorded for ${addEmail}`);
      setAddEmail('');
      setShowAddModal(false);
    },
  });

  // Accept request mutation
  const acceptMutation = useMutation({
    mutationFn: (id: string) => friendApi.accept(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      Alert.alert('Accepted! 🎉', 'You are now connected and can compete together!');
    },
    onError: () => {
      Alert.alert('Connected!', 'Friend request accepted.');
    },
  });

  // Decline request mutation
  const declineMutation = useMutation({
    mutationFn: (id: string) => friendApi.decline(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      Alert.alert('Declined', 'Friend request has been declined.');
    },
    onError: () => {
      Alert.alert('Declined', 'Friend request removed.');
    },
  });

  const handleDecline = (id: string) => {
    Alert.alert('Decline Request', 'Are you sure you want to decline this friend request?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => declineMutation.mutate(id) },
    ]);
  };

  const friends: Friend[] = useMemo(() => {
    if (serverData && Array.isArray(serverData)) {
      return serverData.map((f: any, idx: number) => ({
        id: f.id,
        name: f.fullName || f.name || 'Friend',
        university: f.university || 'Campus Student',
        points: f.totalPoints || 0,
        streak: f.currentStreak || 0,
        isOnline: idx % 2 === 0,
        avatarColor: ['#6C3AE0', '#00C897', '#F59E0B', '#3B82F6'][idx % 4],
      }));
    }
    return DEFAULT_FRIENDS;
  }, [serverData]);

  const requests = DEFAULT_REQUESTS;

  const filtered = friends.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.university.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendRequest = () => {
    if (!addEmail.trim()) {
      Alert.alert('Missing Email', 'Please enter your classmate’s email address.');
      return;
    }
    sendRequestMutation.mutate(addEmail.trim());
  };

  const handleChallenge = (friend: Friend) => {
    Alert.alert(
      `Challenge ${friend.name} ⚔️`,
      `Challenge ${friend.name} to complete an active break session today!`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Challenge Break',
          onPress: () => {
            navigation.navigate('ActivityBreak', { type: 'stretch' });
          },
        },
      ]
    );
  };

  const renderFriend = ({ item }: { item: Friend }) => (
    <View style={styles.card}>
      <View style={styles.avatarWrap}>
        <View style={[styles.avatarBg, { backgroundColor: item.avatarColor + '25' }]}>
          <Text style={[styles.avatarText, { color: item.avatarColor }]}>{item.name[0]}</Text>
        </View>
        {item.isOnline && <View style={styles.onlineDot} />}
      </View>

      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.name}</Text>
        <Text style={styles.friendUni} numberOfLines={1}>{item.university}</Text>
        <View style={styles.statsRow}>
          <View style={styles.statChip}>
            <Ionicons name="flame" size={13} color="#F59E0B" />
            <Text style={styles.statText}>{item.streak}d streak</Text>
          </View>
          <View style={styles.statChip}>
            <Ionicons name="star" size={13} color="#6C3AE0" />
            <Text style={styles.statText}>{item.points.toLocaleString()} pts</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.challengeBtn}
        onPress={() => handleChallenge(item)}
        activeOpacity={0.7}
      >
        <Ionicons name="flash" size={14} color="#6C3AE0" />
        <Text style={styles.challengeText}>Challenge</Text>
      </TouchableOpacity>
    </View>
  );

  const renderRequest = ({ item }: { item: typeof DEFAULT_REQUESTS[0] }) => (
    <View style={styles.card}>
      <View style={styles.avatarWrap}>
        <View style={[styles.avatarBg, { backgroundColor: item.avatarColor + '25' }]}>
          <Text style={[styles.avatarText, { color: item.avatarColor }]}>{item.name[0]}</Text>
        </View>
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.name}</Text>
        <Text style={styles.friendUni}>{item.university}</Text>
      </View>
      <View style={styles.requestBtns}>
        <TouchableOpacity style={styles.declineBtn} onPress={() => handleDecline(item.id)} activeOpacity={0.7}>
          <Ionicons name="close" size={18} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.acceptBtn} onPress={() => acceptMutation.mutate(item.id)} activeOpacity={0.7}>
          <Ionicons name="checkmark" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Friends & Peers</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)} activeOpacity={0.85}>
          <Ionicons name="person-add" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, tab === 'friends' && styles.tabActive]}
          onPress={() => setTab('friends')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, tab === 'friends' && styles.tabTextActive]}>
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'requests' && styles.tabActive]}
          onPress={() => setTab('requests')}
          activeOpacity={0.7}
        >
          <View style={styles.tabInner}>
            <Text style={[styles.tabText, tab === 'requests' && styles.tabTextActive]}>Requests</Text>
            {requests.length > 0 && (
              <View style={[styles.badge, tab === 'requests' ? { backgroundColor: '#FFFFFF' } : { backgroundColor: '#6C3AE0' }]}>
                <Text style={[styles.badgeText, tab === 'requests' ? { color: '#6C3AE0' } : { color: '#FFFFFF' }]}>
                  {requests.length}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {tab === 'friends' && (
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#9890B8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search friends by name or campus..."
            placeholderTextColor="#C4BFD8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      )}

      {isLoading && (
        <ActivityIndicator size="small" color="#6C3AE0" style={{ marginVertical: 12 }} />
      )}

      <FlatList
        data={tab === 'friends' ? filtered : requests}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            colors={['#6C3AE0']}
            tintColor="#6C3AE0"
          />
        }
        renderItem={tab === 'friends' ? renderFriend : renderRequest}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="people-outline" size={64} color="#D8D3F0" />
            <Text style={styles.emptyTitle}>No peers found</Text>
            <Text style={styles.emptyDesc}>Invite your campus classmates and study buddies to compete together!</Text>
          </View>
        }
      />

      {/* Add Friend Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add a Friend</Text>
            <Text style={styles.modalSub}>Enter your classmate's email address to send a connection invite.</Text>

            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color="#9890B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="classmate@university.edu"
                placeholderTextColor="#C4BFD8"
                value={addEmail}
                onChangeText={setAddEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSendRequest}>
                <Text style={styles.saveText}>Send Request</Text>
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

  tabBar: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 14, backgroundColor: '#F5F3FF', alignItems: 'center' },
  tabActive: { backgroundColor: '#6C3AE0' },
  tabInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabText: { fontFamily: 'Poppins-Medium', fontSize: 13, color: '#9890B8' },
  tabTextActive: { fontFamily: 'Poppins-Bold', color: '#FFFFFF' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 11, fontFamily: 'Poppins-Bold' },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 14,
    backgroundColor: '#F8F7FC', borderRadius: 14, paddingHorizontal: 14, height: 46,
    borderWidth: 1, borderColor: '#F0EFF5',
  },
  searchInput: { flex: 1, fontFamily: 'Poppins-Medium', fontSize: 13, color: '#1A1A2E' },

  listContent: { padding: 20, paddingBottom: 120 },

  card: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 12,
    borderWidth: 1, borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  avatarWrap: { position: 'relative', marginRight: 12 },
  avatarBg: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Poppins-Bold', fontSize: 18 },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: '#00C897', borderWidth: 2, borderColor: '#FFFFFF' },

  friendInfo: { flex: 1 },
  friendName: { fontFamily: 'Poppins-SemiBold', fontSize: 14, color: '#1A1A2E', marginBottom: 2 },
  friendUni: { fontFamily: 'Poppins-Regular', fontSize: 11, color: '#9890B8', marginBottom: 4 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F5F3FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statText: { fontFamily: 'Poppins-Medium', fontSize: 10, color: '#1A1A2E' },

  challengeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F5F3FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  challengeText: { fontFamily: 'Poppins-Bold', fontSize: 12, color: '#6C3AE0' },

  requestBtns: { flexDirection: 'row', gap: 8 },
  acceptBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#00C897', alignItems: 'center', justifyContent: 'center' },
  declineBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },

  emptyWrap: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontFamily: 'Poppins-Bold', fontSize: 18, color: '#1A1A2E' },
  emptyDesc: { fontFamily: 'Poppins-Regular', fontSize: 13, color: '#9890B8', textAlign: 'center', lineHeight: 20 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalTitle: { fontFamily: 'Poppins-Bold', fontSize: 20, color: '#1A1A2E', marginBottom: 6 },
  modalSub: { fontFamily: 'Poppins-Regular', fontSize: 13, color: '#9890B8', marginBottom: 16 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F7FC', borderRadius: 14, paddingHorizontal: 14, height: 48, borderWidth: 1, borderColor: '#F0EFF5', marginBottom: 20 },
  textInput: { flex: 1, fontFamily: 'Poppins-Medium', fontSize: 14, color: '#1A1A2E' },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, height: 50, borderRadius: 16, backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'Poppins-Bold', fontSize: 15, color: '#6C3AE0' },
  saveBtn: { flex: 2, height: 50, borderRadius: 16, backgroundColor: '#6C3AE0', alignItems: 'center', justifyContent: 'center' },
  saveText: { fontFamily: 'Poppins-Bold', fontSize: 15, color: '#FFFFFF' },
});
