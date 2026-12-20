/**
 * CoralBackground — Underwater Light Mode Background
 *
 * Bright, shallow-reef scene: looking upward through clear tropical water
 * toward the sun. Animation layers (bottom → top):
 *   1. Deep-to-surface gradient base   (static)
 *   2. Bright surface-shimmer band     (static)
 *   3. Caustic light blobs             (animated drift + pulse, iOS/web)
 *   4. Diagonal sun-ray shafts         (animated shimmer)
 *   5. Ambient drifting particles      (floating plankton / sea dust)
 *   6. AnimatedCoral                   (swaying tropical reef flora)
 *   7. Children
 */
import React, { useEffect, useRef } from 'react';
import { View, Animated, Dimensions, Platform } from 'react-native';
import AnimatedCoral from './AnimatedCoral';

const { width: SW, height: SH } = Dimensions.get('window');

// ─── Sun-ray shafts ────────────────────────────────────────────────────────────
const RAY_CONFIGS = [
  { leftPct: 0.03, width: 28, delay: 0, duration: 4200, maxOpacity: 0.12 },
  { leftPct: 0.13, width: 55, delay: 800, duration: 5800, maxOpacity: 0.08 },
  { leftPct: 0.24, width: 38, delay: 1600, duration: 3800, maxOpacity: 0.11 },
  { leftPct: 0.37, width: 70, delay: 2600, duration: 6200, maxOpacity: 0.07 },
  { leftPct: 0.5, width: 44, delay: 600, duration: 4600, maxOpacity: 0.1 },
  { leftPct: 0.62, width: 62, delay: 2000, duration: 5000, maxOpacity: 0.09 },
  { leftPct: 0.74, width: 32, delay: 1200, duration: 4400, maxOpacity: 0.13 },
  { leftPct: 0.85, width: 50, delay: 3200, duration: 3600, maxOpacity: 0.1 },
  { leftPct: 0.93, width: 36, delay: 400, duration: 5400, maxOpacity: 0.08 },
] as const;

// ─── Caustic light blobs ───────────────────────────────────────────────────────
const CAUSTIC_CONFIGS = [
  { x: SW * 0.06, y: SH * 0.04, w: 110, h: 55, delay: 0, dur: 7000, drift: 28, maxOp: 0.2 },
  { x: SW * 0.32, y: SH * 0.02, w: 150, h: 65, delay: 1800, dur: 9200, drift: -36, maxOp: 0.15 },
  { x: SW * 0.55, y: SH * 0.06, w: 130, h: 50, delay: 900, dur: 8000, drift: 24, maxOp: 0.18 },
  { x: SW * 0.7, y: SH * 0.03, w: 95, h: 42, delay: 3000, dur: 6400, drift: -20, maxOp: 0.22 },
  { x: SW * 0.18, y: SH * 0.1, w: 80, h: 36, delay: 2200, dur: 7600, drift: 18, maxOp: 0.13 },
  { x: SW * 0.8, y: SH * 0.08, w: 100, h: 44, delay: 4400, dur: 8800, drift: -28, maxOp: 0.16 },
] as const;

// ─── Ambient particles ─────────────────────────────────────────────────────────
const PARTICLE_CONFIGS_IOS = [
  { left: 0.06, size: 2, dur: 13000, delay: 0, op: 0.4 },
  { left: 0.12, size: 2.5, dur: 14000, delay: 2200, op: 0.45 },
  { left: 0.2, size: 1.5, dur: 10000, delay: 5000, op: 0.35 },
  { left: 0.29, size: 3, dur: 16000, delay: 1000, op: 0.5 },
  { left: 0.38, size: 2, dur: 11000, delay: 3600, op: 0.38 },
  { left: 0.47, size: 2.5, dur: 12500, delay: 700, op: 0.44 },
  { left: 0.56, size: 1.5, dur: 9500, delay: 4200, op: 0.33 },
  { left: 0.65, size: 3, dur: 13000, delay: 1800, op: 0.5 },
  { left: 0.73, size: 2, dur: 15000, delay: 600, op: 0.4 },
  { left: 0.82, size: 2.5, dur: 11500, delay: 3000, op: 0.46 },
  { left: 0.88, size: 2, dur: 14500, delay: 8000, op: 0.38 },
  { left: 0.94, size: 1.5, dur: 10500, delay: 2500, op: 0.32 },
];
const PARTICLE_CONFIGS_ANDROID = [
  { left: 0.12, size: 2.5, dur: 14000, delay: 0, op: 0.45 },
  { left: 0.38, size: 2, dur: 11000, delay: 0, op: 0.38 },
  { left: 0.65, size: 3, dur: 13000, delay: 0, op: 0.5 },
  { left: 0.88, size: 2, dur: 15000, delay: 0, op: 0.4 },
];

type ParticleCfg = { left: number; size: number; dur: number; delay: number; op: number };

// ─── Sub-components ────────────────────────────────────────────────────────────

function SunRay({ leftPct, width, delay, duration, maxOpacity }: (typeof RAY_CONFIGS)[number]) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration, useNativeDriver: true }),
          Animated.timing(anim, {
            toValue: 0.12,
            duration: Math.round(duration * 0.7),
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, delay);
    return () => {
      clearTimeout(t);
      anim.stopAnimation();
    };
  }, [anim, delay, duration]);

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, maxOpacity] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: leftPct * SW,
        top: 0,
        bottom: 0,
        width,
        transform: [{ skewX: '-12deg' }, { scaleX: 1.1 }],
        backgroundColor: 'rgba(255,255,255,1)',
        opacity,
      }}
    />
  );
}

function CausticBlob({ x, y, w, h, delay, dur, drift, maxOp }: (typeof CAUSTIC_CONFIGS)[number]) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(progress, { toValue: 1, duration: dur, useNativeDriver: true }),
          Animated.timing(progress, { toValue: 0, duration: dur, useNativeDriver: true }),
        ])
      ).start();
    }, delay);
    return () => {
      clearTimeout(t);
      progress.stopAnimation();
    };
  }, [progress, delay, dur]);

  const opacity = progress.interpolate({
    inputRange: [0, 0.4, 0.6, 1],
    outputRange: [0.03, maxOp, maxOp * 0.7, 0.04],
  });
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, drift] });
  const scaleX = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.18, 0.92] });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: h * 0.7,
        backgroundColor: 'rgba(135,220,255,1)',
        opacity,
        transform: [{ translateX }, { scaleX }],
      }}
    />
  );
}

function Particle({ left, size, dur, delay, op }: ParticleCfg) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let stopped = false;
    const loop = () => {
      if (stopped) return;
      y.setValue(0);
      Animated.timing(y, { toValue: 1, duration: dur, useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished && !stopped) loop();
        }
      );
    };
    const t = setTimeout(loop, delay);
    return () => {
      stopped = true;
      clearTimeout(t);
      y.stopAnimation();
    };
  }, [y, dur, delay]);

  const translateY = y.interpolate({ inputRange: [0, 1], outputRange: [SH + size, -(size + 30)] });
  const translateX = y.interpolate({
    inputRange: [0, 0.33, 0.66, 1],
    outputRange: [0, size * 2.5, -(size * 2.5), 0],
  });
  const opacity = y.interpolate({ inputRange: [0, 0.08, 0.85, 1], outputRange: [0, op, op, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: left * SW,
        bottom: 0,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: 'rgba(200,240,255,1)',
        opacity,
        transform: [{ translateY }, { translateX }],
      }}
    />
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────────
interface Props {
  children: React.ReactNode;
  style?: object;
}

export default function CoralBackground({ children, style }: Props) {
  const isAndroid = Platform.OS === 'android';
  const particles: ParticleCfg[] = isAndroid ? PARTICLE_CONFIGS_ANDROID : PARTICLE_CONFIGS_IOS;

  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      {/* 1 ── Deep gradient base ──────────────────────────────────────────── */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#023E8A',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '70%',
          backgroundColor: '#0096C7',
          opacity: 0.75,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '42%',
          backgroundColor: '#48CAE4',
          opacity: 0.7,
        }}
      />

      {/* 2 ── Surface shimmer ─────────────────────────────────────────────── */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '12%',
          backgroundColor: '#ADE8F4',
          opacity: 0.55,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '5%',
          backgroundColor: '#E0F7FF',
          opacity: 0.48,
        }}
      />

      {/* 3 ── Caustic blobs (iOS / web) ───────────────────────────────────── */}
      {!isAndroid && CAUSTIC_CONFIGS.map((cfg, i) => <CausticBlob key={i} {...cfg} />)}

      {/* 4 ── Sun-ray shafts ──────────────────────────────────────────────── */}
      {RAY_CONFIGS.map((cfg, i) => (
        <SunRay key={i} {...cfg} />
      ))}

      {/* 5 ── Ambient particles ───────────────────────────────────────────── */}
      {particles.map((cfg, i) => (
        <Particle key={i} {...cfg} />
      ))}

      {/* 6 ── Swaying tropical reef flora ────────────────────────────────── */}
      <AnimatedCoral lightMode />

      {/* 7 ── Children ────────────────────────────────────────────────────── */}
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </View>
  );
}
