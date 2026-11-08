export const EXERCISE_PHOTOS: Record<string, any> = {
  neck_side_stretch: require('../../assets/breaktime/exercises/photos/neck_side_stretch.jpg'),
  shoulder_rolls: require('../../assets/breaktime/exercises/photos/shoulder_rolls.jpg'),
  standing_stretch: require('../../assets/breaktime/exercises/photos/standing_stretch.jpg'),
  standing_calf_raises: require('../../assets/breaktime/exercises/photos/standing_calf_raises.jpg'),
  seated_torso_twist: require('../../assets/breaktime/exercises/photos/seated_torso_twist.jpg'),
  wrist_finger_stretches: require('../../assets/breaktime/exercises/photos/wrist_finger_stretches.jpg'),
  ankle_circles: require('../../assets/breaktime/exercises/photos/ankle_circles.jpg'),
  standing_side_stretch: require('../../assets/breaktime/exercises/photos/standing_side_stretch.jpg'),
  marching_in_place: require('../../assets/breaktime/exercises/photos/marching_in_place.jpg'),
  standing_back_extension: require('../../assets/breaktime/exercises/photos/standing_back_extension.jpg'),
  standing_hamstring_stretch: require('../../assets/breaktime/exercises/photos/standing_hamstring_stretch.jpg'),
  chest_opener: require('../../assets/breaktime/exercises/photos/chest_opener.jpg'),
  standing_quadriceps_stretch: require('../../assets/breaktime/exercises/photos/standing_quadriceps_stretch.jpg'),
  cat_cow_stretch: require('../../assets/breaktime/exercises/photos/cat_cow_stretch.jpg'),
  hip_flexor_stretch: require('../../assets/breaktime/exercises/photos/hip_flexor_stretch.jpg'),
  gentle_standing_back_stretch: require('../../assets/breaktime/exercises/photos/gentle_standing_back_stretch.jpg'),
  shoulder_cross_body_stretch: require('../../assets/breaktime/exercises/photos/shoulder_cross_body_stretch.jpg'),
  walking: require('../../assets/breaktime/exercises/photos/walking.jpg'),
  walking_in_place_arm_swings: require('../../assets/breaktime/exercises/photos/walking_in_place_arm_swings.jpg'),
  side_steps: require('../../assets/breaktime/exercises/photos/side_steps.jpg'),
  gentle_knee_raises: require('../../assets/breaktime/exercises/photos/gentle_knee_raises.jpg'),
  step_touch: require('../../assets/breaktime/exercises/photos/step_touch.jpg'),
  heel_to_toe_walking: require('../../assets/breaktime/exercises/photos/heel_to_toe_walking.jpg'),
  sit_to_stand: require('../../assets/breaktime/exercises/photos/sit_to_stand.jpg'),
  wall_push_ups: require('../../assets/breaktime/exercises/photos/wall_push_ups.jpg'),
};

export function getExercisePhoto(exerciseId: string) {
  return EXERCISE_PHOTOS[exerciseId] || EXERCISE_PHOTOS['neck_side_stretch'];
}
