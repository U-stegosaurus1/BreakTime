import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme } from '../../theme/useTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { EXERCISES, EXERCISE_CATEGORIES, ExerciseItem } from '../../constants/exercises';
import { getExercisePhoto } from '../../constants/exercisePhotos';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function PlayScreen() {
  const navigation = useNavigation<Nav>();
  const [selected, setSelected] = useState<string>('shoulder_rolls');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeDifficulty, setActiveDifficulty] = useState<'All' | 'Beginner' | 'Intermediate' | 'Hard'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const { colors, isDarkMode } = useTheme();

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      const matchesCategory =
        activeCategory === 'all' || ex.category === activeCategory;
      const matchesDifficulty =
        activeDifficulty === 'All' || ex.difficulty === activeDifficulty;
      const matchesSearch =
        searchQuery.trim() === '' ||
        ex.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [activeCategory, activeDifficulty, searchQuery]);

  const handleStart = () => {
    navigation.navigate('ActivityBreak', { type: selected });
  };

  const selectedExercise = useMemo(() => {
    return EXERCISES.find((e) => e.id === selected) || EXERCISES[0];
  }, [selected]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Exercise Hub</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {EXERCISES.length} guided breaks to reset mind & body
          </Text>
        </View>
      </View>

      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: isDarkMode ? colors.border : '#ECECF5' }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Search stretches, mobility, cardio..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Pills */}
      <View style={styles.categoriesWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {EXERCISE_CATEGORIES.map((cat) => {
            const isCatActive = activeCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setActiveCategory(cat.id)}
                activeOpacity={0.8}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isCatActive ? colors.primary : isDarkMode ? colors.card : '#F4F2FF',
                    borderColor: isCatActive ? colors.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    {
                      color: isCatActive ? '#FFFFFF' : colors.textSecondary,
                      fontFamily: isCatActive ? 'Poppins-Bold' : 'Poppins-Medium',
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Difficulty Level Pills */}
      <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(['All', 'Beginner', 'Intermediate', 'Hard'] as const).map((lvl) => {
            const isLvlActive = activeDifficulty === lvl;
            return (
              <TouchableOpacity
                key={lvl}
                onPress={() => setActiveDifficulty(lvl)}
                activeOpacity={0.8}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isLvlActive ? (isDarkMode ? colors.primary : '#1A1A2E') : isDarkMode ? colors.card : '#ECEAF8',
                    borderColor: isLvlActive ? (isDarkMode ? colors.primary : '#1A1A2E') : 'transparent',
                    paddingVertical: 6,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    { color: isLvlActive ? '#FFFFFF' : colors.textSecondary, fontSize: 12 },
                  ]}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Exercise List */}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.list}>
          {filteredExercises.map((opt: ExerciseItem) => {
            const isSelected = selected === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                activeOpacity={0.88}
                onPress={() => {
                  if (isSelected) {
                    navigation.navigate('ActivityBreak', { type: opt.id });
                  } else {
                    setSelected(opt.id);
                  }
                }}
                style={[
                  styles.card,
                  { backgroundColor: colors.card, shadowColor: colors.text },
                  isSelected && {
                    borderColor: colors.primary,
                    borderWidth: 2,
                    backgroundColor: isDarkMode ? colors.card : '#FAF9FF',
                  },
                  !isSelected && { borderColor: 'transparent', borderWidth: 2 },
                ]}
              >
                <View style={[styles.photoThumbContainer, { borderColor: isSelected ? colors.primary : (isDarkMode ? colors.border : '#E5E7EB') }]}>
                  <Image
                    source={getExercisePhoto(opt.id)}
                    style={styles.photoThumbImage}
                    resizeMode="cover"
                  />
                </View>

                <View style={styles.info}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                      {opt.title}
                    </Text>
                  </View>

                  {/* Main Benefit */}
                  <Text style={[styles.cardBenefit, { color: opt.color }]}>
                    ✨ {opt.mainBenefit}
                  </Text>

                  <Text style={[styles.cardDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                    {opt.description}
                  </Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaBadge}>
                      <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
                      <Text style={[styles.metaText, { color: colors.textSecondary }]}>{opt.recommendedDuration}</Text>
                    </View>
                    <View style={[styles.difficultyBadge, { backgroundColor: opt.difficulty === 'Intermediate' ? (isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#FEF3C7') : (isDarkMode ? 'rgba(34, 197, 94, 0.18)' : '#DCFCE7') }]}>
                      <Text style={[styles.difficultyText, { color: opt.difficulty === 'Intermediate' ? (isDarkMode ? '#FBBF24' : '#D97706') : (isDarkMode ? '#4ADE80' : '#15803D') }]}>
                        {opt.difficulty}
                      </Text>
                    </View>
                    <View style={styles.metaBadge}>
                      <Ionicons name="star" size={13} color="#F59E0B" />
                      <Text style={[styles.metaText, { color: '#F59E0B', fontFamily: 'Poppins-Bold' }]}>
                        +{opt.points} pts
                      </Text>
                    </View>
                  </View>
                </View>

                <View
                  style={[
                    styles.radio,
                    { borderColor: isDarkMode ? colors.border : '#E5E7EB' },
                    isSelected && { borderColor: colors.primary },
                  ]}
                >
                  {isSelected && <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />}
                </View>
              </TouchableOpacity>
            );
          })}

          {filteredExercises.length === 0 && (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}>🔍</Text>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No exercises found</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try another keyword or select "All Exercises"
              </Text>
            </View>
          )}
        </View>

        {/* Start Button */}
        <TouchableOpacity activeOpacity={0.9} onPress={handleStart} style={styles.btnShadowWrap}>
          <LinearGradient
            colors={[colors.primary, colors.gradientEnd || '#8B5CF6']}
            style={styles.startBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.startBtnInner}>
              <Text style={styles.startBtnText}>Start {selectedExercise.title}</Text>
              <Ionicons name="flash" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
            </View>
            <Text style={styles.startBtnSub}>
              {selectedExercise.durationDisplay} • +{selectedExercise.points} Points
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 },
  title: { fontFamily: 'Poppins-Bold', fontSize: 28, fontWeight: '800' },
  sub: { fontFamily: 'Poppins-Medium', fontSize: 14, marginTop: 2 },

  searchSection: { paddingHorizontal: 20, marginBottom: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    padding: 0,
  },

  categoriesWrap: { marginBottom: 14 },
  categoryScroll: { paddingHorizontal: 20, gap: 8 },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryText: { fontSize: 13 },

  content: { paddingHorizontal: 20, paddingBottom: 120, gap: 20 },
  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  emojiText: {
    fontSize: 26,
  },
  photoThumbContainer: {
    width: 74,
    height: 74,
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
    marginRight: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  photoThumbImage: {
    width: '100%',
    height: '100%',
  },
  photoThumbBadge: {
    position: 'absolute',
    top: 3,
    left: 3,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  photoThumbBadgeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 9,
    color: '#FFFFFF',
  },
  info: { flex: 1, gap: 4 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 6,
  },
  numberBadge: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  numberBadgeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 10,
    color: '#6B7280',
  },
  cardTitle: { fontFamily: 'Poppins-Bold', fontSize: 15, flexShrink: 1 },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 9,
    fontFamily: 'Poppins-Bold',
    letterSpacing: 0.5,
  },
  cardBenefit: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    marginTop: -2,
    marginBottom: 2,
  },
  cardDesc: { fontFamily: 'Poppins-Regular', fontSize: 12, lineHeight: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' },
  metaBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontFamily: 'Poppins-Medium', fontSize: 11 },
  difficultyBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  difficultyText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 9.5,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 6,
  },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontFamily: 'Poppins-Bold', fontSize: 16 },
  emptySub: { fontFamily: 'Poppins-Regular', fontSize: 13, textAlign: 'center' },

  btnShadowWrap: {
    marginTop: 8,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  startBtn: {
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  startBtnText: { color: '#ffffff', fontFamily: 'Poppins-Bold', fontSize: 16, fontWeight: '700' },
  startBtnSub: { color: 'rgba(255, 255, 255, 0.85)', fontFamily: 'Poppins-Medium', fontSize: 12, marginTop: 2 },
});
