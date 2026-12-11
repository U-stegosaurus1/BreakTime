import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { getExercisePhoto } from '../constants/exercisePhotos';
import { useTheme } from '../theme/useTheme';

/**
 * Renders the exercise demonstration statically (with native GIF playback on Android & iOS).
 */
export default function ExerciseIllustration({ exerciseId }: { exerciseId: string }) {
  const { colors } = useTheme();
  const imageSource = getExercisePhoto(exerciseId);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Image source={imageSource} style={styles.photo} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
