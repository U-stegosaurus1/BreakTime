import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  FlatList,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme/useTheme';
import {
  TrophyIllustration,
  BadgesIllustration,
  ActiveIllustration,
} from '../../components/illustrations/OnboardingIllustration';

const { width } = Dimensions.get('window');

// ── Onboarding slide data ─────────────────────────────────────────────────────
const SLIDES = [
  {
    id: '1',
    title: 'Take Breaks. Level Up!',
    subtitle: 'Short breaks improve your health,\nfocus, and productivity.',
    illustration: 'trophy' as const,
  },
  {
    id: '2',
    title: 'Earn Points & Badges',
    subtitle: 'Complete challenges and unlock\nexclusive rewards and achievements.',
    illustration: 'badges' as const,
  },
  {
    id: '3',
    title: 'Stay Active All Day',
    subtitle: 'Quick exercises keep you energized\nand focused throughout the day.',
    illustration: 'active' as const,
  },
];

type IllustrationKey = typeof SLIDES[number]['illustration'];

// Map illustration keys to components
function SlideIllustration({ type, size }: { type: IllustrationKey; size: number }) {
  switch (type) {
    case 'trophy':
      return <TrophyIllustration width={size} height={size} />;
    case 'badges':
      return <BadgesIllustration width={size} height={size} />;
    case 'active':
      return (
        <Image
          source={require('../../../assets/onboarding-slide-3.jpg')}
          style={{ width: size, height: size, borderRadius: 24 }}
          resizeMode="cover"
        />
      );
  }
}

// ── Single slide component ─────────────────────────────────────────────────────
function Slide({ item, colors }: { item: typeof SLIDES[0]; colors: any }) {
  const illustrationSize = width * 0.82;

  if (item.illustration === 'active') {
    return (
      <View style={slideStyles.container}>
        <Text style={[slideStyles.title, { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 }]}>
          {item.title}
        </Text>
        <Text style={[slideStyles.subtitle, { color: 'rgba(255,255,255,0.92)', textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }]}>
          {item.subtitle}
        </Text>
      </View>
    );
  }

  return (
    <View style={slideStyles.container}>
      {/* Title first — matching design layout */}
      <Text style={[slideStyles.title, { color: colors.textPrimary }]}>{item.title}</Text>

      {/* Subtitle */}
      <Text style={[slideStyles.subtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>

      {/* Visual element per slide */}
      <View style={slideStyles.illustrationArea}>
        <SlideIllustration type={item.illustration} size={illustrationSize} />
      </View>
    </View>
  );
}

const slideStyles = StyleSheet.create({
  container: {
    width,
    flex: 1,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 26,
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 15,
    color: '#9890B8',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 8,
  },
  illustrationArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullCoverArea: {
    flex: 1,
    width,
    marginHorizontal: -28,
    marginTop: 12,
    overflow: 'hidden',
  },
});

// ── Main Onboarding Screen ─────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const navigation  = useNavigation<any>();
  const { colors, isDarkMode } = useTheme();
  const [current, setCurrent] = useState(0);
  const flatRef = useRef<FlatList>(null);

  function handleNext() {
    if (current < SLIDES.length - 1) {
      const next = current + 1;
      flatRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrent(next);
    } else {
      navigation.navigate('Login');
    }
  }

  function handleSkip() {
    navigation.navigate('Login');
  }

  const isFullBleed = current === 2;

  return (
    <View style={{ flex: 1, backgroundColor: isFullBleed ? '#100E19' : colors.background }}>
      {isFullBleed && (
        <Image
          source={require('../../../assets/onboarding-slide-3.jpg')}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      )}
      <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
        <StatusBar barStyle={isFullBleed || isDarkMode ? 'light-content' : 'dark-content'} />

        {/* Slides */}
        <FlatList
          ref={flatRef}
          data={SLIDES}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <Slide item={item} colors={colors} />}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 48 }}
        />

        {/* Dot indicators */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === current
                  ? [styles.dotActive, { backgroundColor: colors.primary }]
                  : [styles.dotInactive, { backgroundColor: isFullBleed ? 'rgba(255,255,255,0.4)' : colors.border }],
              ]}
            />
          ))}
        </View>

        {/* Bottom bar: Skip left | Next right */}
        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: isFullBleed ? '#FFFFFF' : colors.textSecondary }]}>Skip</Text>
          </TouchableOpacity>

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={handleNext}
        >
          <Text style={styles.nextBtnText}>
            {current === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },

  // Dots
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  dot:         { borderRadius: 4 },
  dotActive:   { width: 24, height: 8, backgroundColor: '#6C3AE0', borderRadius: 4 },
  dotInactive: { width: 8,  height: 8, backgroundColor: '#D8D3F0', borderRadius: 4 },

  // Bottom bar — Skip left | Next right
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingBottom: 36,
    paddingTop: 8,
  },
  skipText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 15,
    color: '#9890B8',
  },
  nextBtn: {
    backgroundColor: '#6C3AE0',
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  nextBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
