import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Rect, G, Defs, LinearGradient, Stop } from 'react-native-svg';

interface BadgeProps {
  size?: number;
  earned?: boolean;
}

/** Starter badge — green star on purple circle */
export function StarterBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#6C3AE0" stroke="#5533B8" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#7B5EC6" />
      <Path
        d="M40 18 L45 30 L58 30 L48 38 L51 50 L40 43 L29 50 L32 38 L22 30 L35 30 Z"
        fill="#FFD54F"
      />
    </Svg>
  );
}

/** 7 Day Streak badge — flame on orange circle */
export function StreakBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#FF6B35" stroke="#E05500" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#FF8A50" />
      <Path
        d="M40 16 C40 16, 28 28, 28 38 C28 46, 33 52, 40 52 C47 52, 52 46, 52 38 C52 28, 40 16, 40 16 Z"
        fill="#FFD54F"
      />
      <Path
        d="M40 30 C40 30, 34 36, 34 42 C34 46, 36.5 48, 40 48 C43.5 48, 46 46, 46 42 C46 36, 40 30, 40 30 Z"
        fill="#FFFFFF"
        opacity={0.6}
      />
    </Svg>
  );
}

/** Early Bird badge — sun/sunrise on purple circle */
export function EarlyBirdBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#9B59B6" stroke="#7D3C98" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#AF7AC5" />
      {/* Person icon */}
      <Circle cx="40" cy="28" r="7" fill="#FFFFFF" />
      <Path d="M30 55 C30 45, 34 40, 40 40 C46 40, 50 45, 50 55" fill="#FFFFFF" />
      {/* Movement lines */}
      <Path d="M26 32 L20 28" stroke="#FFD54F" strokeWidth="2" strokeLinecap="round" />
      <Path d="M54 32 L60 28" stroke="#FFD54F" strokeWidth="2" strokeLinecap="round" />
      <Path d="M40 18 L40 12" stroke="#FFD54F" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

/** 14 Day Streak badge — double flame (locked style) */
export function Streak14Badge({ size = 64, earned = false }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#4A5568" stroke="#2D3748" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#5A6578" />
      <Path
        d="M40 16 C40 16, 28 28, 28 38 C28 46, 33 52, 40 52 C47 52, 52 46, 52 38 C52 28, 40 16, 40 16 Z"
        fill="#718096"
      />
      <Path
        d="M40 30 C40 30, 34 36, 34 42 C34 46, 36.5 48, 40 48 C43.5 48, 46 46, 46 42 C46 36, 40 30, 40 30 Z"
        fill="#A0AEC0"
        opacity={0.5}
      />
    </Svg>
  );
}

/** 30 Day Streak badge (locked style) */
export function Streak30Badge({ size = 64, earned = false }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#4A5568" stroke="#2D3748" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#5A6578" />
      <Path
        d="M32 18 C32 18, 22 28, 22 36 C22 42, 26 46, 32 46 C38 46, 42 42, 42 36 C42 28, 32 18, 32 18 Z"
        fill="#718096"
      />
      <Path
        d="M48 22 C48 22, 38 32, 38 40 C38 46, 42 50, 48 50 C54 50, 58 46, 58 40 C58 32, 48 22, 48 22 Z"
        fill="#718096"
      />
    </Svg>
  );
}

/** Marathon badge — person running (locked style) */
export function MarathonBadge({ size = 64, earned = false }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#EF4444" stroke="#DC2626" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#F87171" />
      {/* Running person */}
      <Circle cx="40" cy="24" r="6" fill="#FFFFFF" />
      <Path d="M40 30 L40 42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <Path d="M40 34 L32 40" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <Path d="M40 34 L48 28" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <Path d="M40 42 L34 52" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <Path d="M40 42 L48 50" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

/** 3 Day Kickstart badge — small flame on emerald green circle */
export function Streak3Badge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#10B981" stroke="#059669" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#34D399" />
      <Path
        d="M40 20 C40 20, 31 30, 31 39 C31 46, 35 51, 40 51 C45 51, 49 46, 49 39 C49 30, 40 20, 40 20 Z"
        fill="#FFD54F"
      />
      <Path
        d="M40 32 C40 32, 35 37, 35 42 C35 45, 37 47, 40 47 C43 47, 45 45, 45 42 C45 37, 40 32, 40 32 Z"
        fill="#FFFFFF"
        opacity={0.7}
      />
    </Svg>
  );
}

/** Night Owl badge — crescent moon and stars on indigo circle */
export function NightOwlBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#6366F1" stroke="#4F46E5" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#818CF8" />
      {/* Crescent Moon */}
      <Path
        d="M45 22 C37 24 31 31 31 40 C31 49 37 56 45 58 C35 58 27 50 27 40 C27 30 35 22 45 22 Z"
        fill="#FEF08A"
      />
      {/* Star 1 */}
      <Circle cx="52" cy="30" r="3" fill="#FFFFFF" />
      {/* Star 2 */}
      <Circle cx="46" cy="44" r="2" fill="#FFFFFF" />
    </Svg>
  );
}

/** Weekend Warrior badge — lightning bolt on pink circle */
export function WeekendWarriorBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#EC4899" stroke="#DB2777" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#F472B6" />
      {/* Lightning bolt */}
      <Path
        d="M43 18 L27 42 L38 42 L33 62 L53 38 L42 38 Z"
        fill="#FEF08A"
      />
    </Svg>
  );
}

/** Active Learner (10 Activities) badge — target on cyan circle */
export function Activities10Badge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#06B6D4" stroke="#0891B2" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#22D3EE" />
      <Circle cx="40" cy="40" r="18" fill="none" stroke="#FFFFFF" strokeWidth="4" />
      <Circle cx="40" cy="40" r="8" fill="#FFFFFF" />
    </Svg>
  );
}

/** Break Master (50 Activities) badge — medal on royal purple circle */
export function Activities50Badge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#8B5CF6" stroke="#7C3AED" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#A78BFA" />
      <Circle cx="40" cy="40" r="14" fill="#FFD54F" />
      <Path
        d="M34 24 L40 32 L46 24"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** High Achiever (5000 Points) badge — golden trophy/crown */
export function Points5000Badge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#F59E0B" stroke="#D97706" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#FBBF24" />
      {/* Crown / Trophy */}
      <Path
        d="M26 34 L32 50 L48 50 L54 34 L45 42 L40 28 L35 42 Z"
        fill="#FFFFFF"
      />
      <Rect x="34" y="52" width="12" height="4" rx="2" fill="#FFFFFF" />
    </Svg>
  );
}

/** Generic fallback badge */
export function GenericBadge({ size = 64, earned = true }: BadgeProps) {
  const opacity = earned ? 1 : 0.35;
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none" opacity={opacity}>
      <Circle cx="40" cy="40" r="38" fill="#6C3AE0" stroke="#5533B8" strokeWidth="3" />
      <Circle cx="40" cy="40" r="30" fill="#7B5EC6" />
      <Circle cx="40" cy="40" r="12" fill="#FFD54F" />
    </Svg>
  );
}
