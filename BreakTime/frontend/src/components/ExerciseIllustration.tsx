import React from 'react';
import { Image, View, StyleSheet, ImageSourcePropType } from 'react-native';
import { getExercisePhoto } from '../constants/exercisePhotos';

/**
 * Renders the animated GIF demonstration for an exercise.
 */
export default function ExerciseIllustration({ exerciseId }: { exerciseId: string }) {
  const imageSource = getExercisePhoto(exerciseId) as ImageSourcePropType;

  return (
    <View style={styles.container}>
      <Image source={imageSource} style={styles.photo} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
