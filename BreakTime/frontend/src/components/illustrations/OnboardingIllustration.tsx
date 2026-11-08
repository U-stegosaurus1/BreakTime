import React from 'react';
import { View, Image, Dimensions } from 'react-native';
import Svg, { Path, Circle, Rect, G, Defs, LinearGradient, Stop, Ellipse } from 'react-native-svg';

const { width: SW } = Dimensions.get('window');

interface Props {
  width?: number;
  height?: number;
}

/* ══════════════════════════════════════════════════════════════════════════════
   SLIDE 1 — Trophy with ribbons, game controller, decorative stars
   "Take Breaks. Level Up!"
   ══════════════════════════════════════════════════════════════════════════════ */
export function TrophyIllustration({ width = SW * 0.85, height = SW * 0.85 }: Props) {
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} viewBox="0 0 340 340" fill="none">
        <Defs>
          <LinearGradient id="t1gold" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFE082" />
            <Stop offset="0.3" stopColor="#FFC107" />
            <Stop offset="0.65" stopColor="#FFB300" />
            <Stop offset="1" stopColor="#F9A825" />
          </LinearGradient>
          <LinearGradient id="t1goldDk" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFB300" />
            <Stop offset="1" stopColor="#E68A00" />
          </LinearGradient>
          <LinearGradient id="t1ribbon" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#6C3AE0" />
            <Stop offset="1" stopColor="#4F28A8" />
          </LinearGradient>
          <LinearGradient id="t1ctrl" x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0" stopColor="#5B4BC9" />
            <Stop offset="1" stopColor="#3D2E9E" />
          </LinearGradient>
          <LinearGradient id="t1orb" x1="0.2" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor="#A78BFA" />
            <Stop offset="1" stopColor="#7C5CC4" />
          </LinearGradient>
        </Defs>

        {/* Decorative stars & dots */}
        <Path d="M170 18 L173 27 L183 27 L175 33 L178 42 L170 36 L162 42 L165 33 L157 27 L167 27 Z" fill="#FFC107" />
        <Path d="M58 50 L60 55 L66 55 L61 59 L63 64 L58 60 L53 64 L55 59 L50 55 L56 55 Z" fill="#6C3AE0" opacity={0.3} />
        <Path d="M282 52 L284 57 L289 57 L285 60 L286 65 L282 62 L278 65 L279 60 L275 57 L280 57 Z" fill="#B8A4F0" opacity={0.4} />
        <Path d="M305 115 L307 120 L312 120 L308 123 L309 128 L305 125 L301 128 L302 123 L298 120 L303 120 Z" fill="#FFD54F" opacity={0.5} />
        <Path d="M42 268 L44 273 L49 273 L45 276 L46 281 L42 278 L38 281 L39 276 L35 273 L40 273 Z" fill="#6C3AE0" opacity={0.2} />
        <Circle cx="45" cy="120" r="4" fill="#EDE8FF" />
        <Circle cx="300" cy="148" r="3.5" fill="#FFE0B2" />
        <Circle cx="95" cy="38" r="3" fill="#DDD6FE" />
        <Circle cx="245" cy="35" r="3" fill="#EDE8FF" />
        <Circle cx="32" cy="200" r="3" fill="#FFE0B2" />
        <Circle cx="312" cy="215" r="3" fill="#DDD6FE" />

        {/* ── Controller (left, tilted) ── */}
        <G transform="translate(25, 148) rotate(-15, 55, 30)">
          <Path
            d="M8 28 C8 12,18 5,35 3 L50 2 C55 2,60 3,65 5 L75 3 C92 5,102 12,102 28 L100 48 C98 60,88 67,75 65 L68 60 C63 56,47 56,42 60 L35 65 C22 67,12 60,10 48 Z"
            fill="url(#t1ctrl)"
          />
          <Rect x="24" y="22" width="18" height="5" rx="1.5" fill="#C4B5FD" />
          <Rect x="31" y="15" width="5" height="18" rx="1.5" fill="#C4B5FD" />
          <Circle cx="76" cy="18" r="4" fill="#FFD54F" />
          <Circle cx="86" cy="25" r="4" fill="#FF7A7A" />
          <Circle cx="76" cy="32" r="4" fill="#4ADE80" />
          <Circle cx="66" cy="25" r="4" fill="#60A5FA" />
          <Circle cx="40" cy="45" r="6.5" fill="#3D2E9E" />
          <Circle cx="40" cy="45" r="4" fill="#4A3BB5" />
          <Circle cx="70" cy="45" r="6.5" fill="#3D2E9E" />
          <Circle cx="70" cy="45" r="4" fill="#4A3BB5" />
        </G>

        {/* ── Trophy ── */}
        <G>
          <Ellipse cx="170" cy="297" rx="52" ry="6" fill="#E8E4FF" opacity={0.6} />

          {/* Base */}
          <Path d="M128 280 L212 280 L208 298 L132 298 Z" fill="#1E1B4B" />
          <Path d="M128 280 L212 280 L210 284 L130 284 Z" fill="#2D2769" />

          {/* Stem */}
          <Rect x="155" y="252" width="30" height="30" rx="3" fill="url(#t1goldDk)" />
          <Rect x="158" y="252" width="10" height="30" rx="2" fill="#FFE082" opacity={0.3} />
          <Path d="M146 252 L194 252 L190 257 L150 257 Z" fill="url(#t1goldDk)" />
          <Path d="M143 280 L197 280 L194 284 L146 284 Z" fill="url(#t1goldDk)" />

          {/* Cup body */}
          <Path
            d="M118 108 C116 88,128 75,170 75 C212 75,224 88,222 108 L217 205 C215 232,197 248,170 248 C143 248,125 232,123 205 Z"
            fill="url(#t1gold)"
          />
          {/* Cup highlight */}
          <Path
            d="M133 95 C131 90,138 82,153 80 L153 232 C143 228,133 218,131 205 Z"
            fill="#FFE082"
            opacity={0.35}
          />
          {/* Cup shadow */}
          <Path
            d="M202 95 C207 97,212 108,214 118 L212 205 C210 222,202 232,192 238 L192 85 C197 87,200 90,202 95 Z"
            fill="#E68A00"
            opacity={0.2}
          />
          {/* Cup rim highlight */}
          <Path
            d="M125 108 C124 100,132 90,155 86 L185 86 C208 90,216 100,215 108 L213 115 C212 107,204 98,185 94 L155 94 C136 98,128 107,127 115 Z"
            fill="#FFE082"
            opacity={0.4}
          />

          {/* Left handle */}
          <Path
            d="M118 108 C98 105,88 118,88 140 C88 162,98 175,118 172"
            stroke="url(#t1goldDk)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M118 112 C102 110,94 122,94 140 C94 158,102 168,118 166"
            stroke="#FFE082"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity={0.3}
          />

          {/* Right handle */}
          <Path
            d="M222 108 C242 105,252 118,252 140 C252 162,242 175,222 172"
            stroke="url(#t1goldDk)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M222 112 C238 110,246 122,246 140 C246 158,238 168,222 166"
            stroke="#FFE082"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity={0.3}
          />

          {/* Star on cup */}
          <Path
            d="M170 125 L178 148 L202 148 L183 162 L190 185 L170 172 L150 185 L157 162 L138 148 L162 148 Z"
            fill="#FFFFFF"
            opacity={0.85}
          />

          {/* ── Ribbons flowing from handles ── */}
          {/* Left ribbon */}
          <Path
            d="M88 160 C75 165,65 180,68 195 C70 205,60 215,55 225 L62 222 C68 212,72 200,70 190 C68 180,78 168,88 163"
            fill="url(#t1ribbon)"
            opacity={0.85}
          />
          <Path
            d="M88 163 C78 168,72 178,74 188 C76 198,68 210,65 218 L70 216 C74 208,78 198,76 188 C74 178,80 170,88 166"
            fill="#8B5CF6"
            opacity={0.5}
          />

          {/* Right ribbon */}
          <Path
            d="M252 160 C265 165,275 180,272 195 C270 205,280 215,285 225 L278 222 C272 212,268 200,270 190 C272 180,262 168,252 163"
            fill="url(#t1ribbon)"
            opacity={0.85}
          />
          <Path
            d="M252 163 C262 168,268 178,266 188 C264 198,272 210,275 218 L270 216 C266 208,262 198,264 188 C266 178,260 170,252 166"
            fill="#8B5CF6"
            opacity={0.5}
          />

          {/* Ribbon curls at ends */}
          <Circle cx="55" cy="228" r="4" fill="#6C3AE0" opacity={0.7} />
          <Circle cx="285" cy="228" r="4" fill="#6C3AE0" opacity={0.7} />
        </G>

        {/* ── Purple Orb (right) ── */}
        <G>
          <Circle cx="278" cy="195" r="26" fill="url(#t1orb)" />
          <Circle cx="271" cy="187" r="9" fill="#C4B5FD" opacity={0.4} />
          <Path
            d="M278 185 L281 192 L288 192 L282 197 L284 204 L278 200 L272 204 L274 197 L268 192 L275 192 Z"
            fill="#FFFFFF"
            opacity={0.75}
          />
        </G>
      </Svg>
    </View>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   SLIDE 2 — Gold medal, badge, coins
   "Earn Points & Badges"
   ══════════════════════════════════════════════════════════════════════════════ */
export function BadgesIllustration({ width = SW * 0.85, height = SW * 0.85 }: Props) {
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} viewBox="0 0 340 340" fill="none">
        <Defs>
          <LinearGradient id="b2gold" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFE082" />
            <Stop offset="0.5" stopColor="#FFC107" />
            <Stop offset="1" stopColor="#F9A825" />
          </LinearGradient>
          <LinearGradient id="b2purple" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#8B5CF6" />
            <Stop offset="1" stopColor="#6C3AE0" />
          </LinearGradient>
          <LinearGradient id="b2ribbon" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#6C3AE0" />
            <Stop offset="1" stopColor="#4F28A8" />
          </LinearGradient>
          <LinearGradient id="b2coin" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFD54F" />
            <Stop offset="0.5" stopColor="#FFC107" />
            <Stop offset="1" stopColor="#FFB300" />
          </LinearGradient>
        </Defs>

        {/* Decorative stars & dots */}
        <Path d="M170 22 L173 30 L182 30 L175 36 L177 44 L170 39 L163 44 L165 36 L158 30 L167 30 Z" fill="#FFC107" />
        <Path d="M65 55 L67 60 L72 60 L68 63 L69 68 L65 65 L61 68 L62 63 L58 60 L63 60 Z" fill="#6C3AE0" opacity={0.3} />
        <Path d="M275 60 L277 65 L282 65 L278 68 L279 73 L275 70 L271 73 L272 68 L268 65 L273 65 Z" fill="#FFD54F" opacity={0.5} />
        <Circle cx="42" cy="130" r="4" fill="#EDE8FF" />
        <Circle cx="300" cy="140" r="3.5" fill="#FFE0B2" />
        <Circle cx="50" cy="250" r="3" fill="#DDD6FE" />
        <Circle cx="290" cy="260" r="3" fill="#FFE0B2" />
        <Path d="M295 95 L297 100 L302 100 L298 103 L299 108 L295 105 L291 108 L292 103 L288 100 L293 100 Z" fill="#B8A4F0" opacity={0.4} />
        <Path d="M48 280 L50 285 L55 285 L51 288 L52 293 L48 290 L44 293 L45 288 L41 285 L46 285 Z" fill="#FFD54F" opacity={0.35} />

        {/* ── Large Gold Medal (center) ── */}
        <G>
          {/* Medal ribbon V shape */}
          <Path d="M145 60 L170 130 L155 130 L135 70 Z" fill="url(#b2ribbon)" />
          <Path d="M195 60 L170 130 L185 130 L205 70 Z" fill="url(#b2ribbon)" />
          {/* Ribbon highlight */}
          <Path d="M148 62 L170 125 L158 125 L140 72 Z" fill="#8B5CF6" opacity={0.4} />
          <Path d="M192 62 L170 125 L182 125 L200 72 Z" fill="#8B5CF6" opacity={0.4} />

          {/* Medal circle */}
          <Circle cx="170" cy="170" r="55" fill="url(#b2gold)" />
          <Circle cx="170" cy="170" r="48" fill="#FFB300" />
          <Circle cx="170" cy="170" r="45" fill="url(#b2gold)" />

          {/* Medal inner ring */}
          <Circle cx="170" cy="170" r="38" fill="none" stroke="#E68A00" strokeWidth="2" opacity={0.4} />

          {/* Medal highlight */}
          <Path
            d="M145 148 C148 135,158 128,170 128 C175 128,178 130,175 135 C170 142,150 152,145 148 Z"
            fill="#FFE082"
            opacity={0.5}
          />

          {/* Star on medal */}
          <Path
            d="M170 145 L177 162 L196 162 L181 173 L186 190 L170 180 L154 190 L159 173 L144 162 L163 162 Z"
            fill="#FFFFFF"
            opacity={0.8}
          />
        </G>

        {/* ── Purple Badge (left) ── */}
        <G>
          <Circle cx="65" cy="195" r="30" fill="url(#b2purple)" />
          <Circle cx="65" cy="195" r="24" fill="#7C3AED" />
          {/* Shield/badge icon */}
          <Path
            d="M55 185 L65 178 L75 185 L75 202 C75 208,70 212,65 214 C60 212,55 208,55 202 Z"
            fill="#FFFFFF"
            opacity={0.85}
          />
          {/* Checkmark */}
          <Path d="M59 196 L63 201 L72 190" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

          {/* Badge ribbon tails */}
          <Path d="M48 218 L55 210 L58 225 Z" fill="#6C3AE0" opacity={0.7} />
          <Path d="M82 218 L75 210 L72 225 Z" fill="#6C3AE0" opacity={0.7} />
        </G>

        {/* ── Gold Coins Stack (right) ── */}
        <G>
          {/* Bottom coin */}
          <Ellipse cx="275" cy="218" rx="28" ry="8" fill="#E68A00" />
          <Ellipse cx="275" cy="214" rx="28" ry="8" fill="url(#b2coin)" />

          {/* Middle coin */}
          <Ellipse cx="275" cy="204" rx="28" ry="8" fill="#E68A00" />
          <Ellipse cx="275" cy="200" rx="28" ry="8" fill="url(#b2coin)" />

          {/* Top coin */}
          <Ellipse cx="275" cy="190" rx="28" ry="8" fill="#E68A00" />
          <Ellipse cx="275" cy="186" rx="28" ry="8" fill="url(#b2coin)" />

          {/* Coin face — dollar sign */}
          <Rect x="273" y="179" width="4" height="14" rx="2" fill="#E68A00" opacity={0.5} />
          <Path d="M268 183 C268 180,272 178,275 178 C278 178,282 180,282 183 C282 186,278 188,275 188 C272 188,268 190,268 193 C268 196,272 198,275 198 C278 198,282 196,282 193" stroke="#E68A00" strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.5} />

          {/* Coin shine */}
          <Path d="M260 182 C262 178,268 176,273 176 C268 176,264 178,262 182 Z" fill="#FFE082" opacity={0.5} />
        </G>

        {/* ── Floating small coins ── */}
        <Circle cx="240" cy="105" r="14" fill="url(#b2coin)" />
        <Circle cx="240" cy="105" r="11" fill="#FFB300" />
        <Circle cx="240" cy="105" r="9" fill="url(#b2coin)" />
        <Path d="M237 100 L237 110" stroke="#E68A00" strokeWidth="1.5" strokeLinecap="round" opacity={0.5} />

        <Circle cx="100" cy="100" r="12" fill="url(#b2coin)" />
        <Circle cx="100" cy="100" r="9" fill="#FFB300" />
        <Circle cx="100" cy="100" r="7.5" fill="url(#b2coin)" />

        {/* Shadow */}
        <Ellipse cx="170" cy="300" rx="80" ry="7" fill="#E8E4FF" opacity={0.5} />
      </Svg>
    </View>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   SLIDE 3 — Character performing side stretch exercise
   "Stay Active All Day"
   ══════════════════════════════════════════════════════════════════════════════ */
export function ActiveIllustration({ width = SW * 0.85, height = SW * 0.85 }: Props) {
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      {/* Decorative background SVG elements matching slides 1 & 2 */}
      <Svg
        width={width}
        height={height}
        viewBox="0 0 340 340"
        style={{ position: 'absolute', top: 0, left: 0 }}
        fill="none"
      >
        <Defs>
          <LinearGradient id="activeGlow" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#EAE6FF" stopOpacity={0.8} />
            <Stop offset="1" stopColor="#F5F3FF" stopOpacity={0.3} />
          </LinearGradient>
        </Defs>

        {/* Soft background halo */}
        <Circle cx="170" cy="170" r="130" fill="url(#activeGlow)" />
        <Ellipse cx="170" cy="295" rx="75" ry="8" fill="#E8E4FF" opacity={0.6} />

        {/* Floating stars and energy particles */}
        <Path d="M55 70 L58 77 L65 77 L60 81 L62 88 L55 84 L48 88 L50 81 L45 77 L52 77 Z" fill="#FFC107" opacity={0.8} />
        <Path d="M280 85 L282 90 L287 90 L283 93 L284 98 L280 95 L276 98 L277 93 L273 90 L278 90 Z" fill="#6C3AE0" opacity={0.4} />
        <Path d="M42 220 L44 225 L49 225 L45 228 L46 233 L42 230 L38 233 L39 228 L35 225 L40 225 Z" fill="#FFD54F" opacity={0.6} />
        <Path d="M295 210 L297 215 L302 215 L298 218 L299 223 L295 220 L291 223 L292 218 L288 215 L293 215 Z" fill="#8B5CF6" opacity={0.5} />
        <Circle cx="80" cy="130" r="3.5" fill="#6C3AE0" opacity={0.3} />
        <Circle cx="265" cy="140" r="4" fill="#FFD54F" opacity={0.7} />
        <Circle cx="70" cy="250" r="3" fill="#DDD6FE" />
        <Circle cx="270" cy="265" r="3.5" fill="#EDE8FF" />
      </Svg>

      {/* Main clean exercise character from official designs */}
      <Image
        source={require('../../../assets/illustrations/onboarding_exercise.png')}
        style={{
          width: width * 0.88,
          height: height * 0.88,
        }}
        resizeMode="contain"
      />
    </View>
  );
}

// Default export for backward compatibility
export default TrophyIllustration;
