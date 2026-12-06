import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, View, Platform } from 'react-native';
import Svg, { Path, Circle, Ellipse, G } from 'react-native-svg';

const { width: SW } = Dimensions.get('window');

// ─── Sway wrapper ──────────────────────────────────────────────────────────────
interface SwayProps {
  children: React.ReactNode;
  w: number;
  h: number;
  x: number;
  bottom: number;
  duration: number;
  delay: number;
  amplitude: number;
}

function SwayPiece({ children, w, h, x, bottom, duration, delay, amplitude }: SwayProps) {
  const sway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let stopped = false;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, {
          toValue: 1,
          duration: duration / 2,
          useNativeDriver: true,
        }),
        Animated.timing(sway, {
          toValue: -1,
          duration: duration / 2,
          useNativeDriver: true,
        }),
      ])
    );
    const t = setTimeout(() => {
      if (!stopped) anim.start();
    }, delay);
    return () => {
      stopped = true;
      clearTimeout(t);
      anim.stop();
    };
  }, [sway, duration, delay]);

  const rotate = sway.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${amplitude}deg`, `${amplitude}deg`],
  });

  // Rotate around the bottom-center anchor
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        bottom,
        width: w,
        height: h,
        transform: [{ translateY: h / 2 }, { rotate }, { translateY: -h / 2 }],
      }}
    >
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {children}
      </Svg>
    </Animated.View>
  );
}

// ─── Coral shapes ──────────────────────────────────────────────────────────────

function SeaweedRibbon({ color, opacity = 0.55 }: { color: string; opacity?: number }) {
  return (
    <Path
      d="M 8 100 C -4 82 20 65 8 48 C -4 30 20 14 10 0 L 14 0 C 24 14 0 30 12 48 C 24 65 0 82 12 100 Z"
      fill={color}
      opacity={opacity}
    />
  );
}

function SeaweedShort({ color, opacity = 0.5 }: { color: string; opacity?: number }) {
  return (
    <Path
      d="M 7 70 C -2 56 16 44 7 30 C -2 16 16 5 9 0 L 13 0 C 20 5 2 16 11 30 C 20 44 2 56 11 70 Z"
      fill={color}
      opacity={opacity}
    />
  );
}

function BranchCoral({ color, opacity = 0.6 }: { color: string; opacity?: number }) {
  return (
    <G opacity={opacity}>
      <Path
        d="M 20 80 Q 20 55 20 40"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 20 40 Q 10 25 4 10"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 20 40 Q 30 22 36 8"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 12 26 Q 6 18 2 26"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="4" cy="10" r="3" fill={color} />
      <Circle cx="36" cy="8" r="3" fill={color} />
      <Circle cx="2" cy="26" r="2.5" fill={color} />
      <Circle cx="20" cy="80" r="4" fill={color} />
    </G>
  );
}

function FanCoral({ color, opacity = 0.5 }: { color: string; opacity?: number }) {
  return (
    <G opacity={opacity}>
      <Path
        d="M 25 75 Q 25 55 25 45"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 25 45 Q 15 30 5 20"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 25 45 Q 20 28 18 12"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 25 45 Q 25 26 25 10"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 25 45 Q 30 28 32 12"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 25 45 Q 35 30 45 20"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="5" cy="20" r="3.5" fill={color} />
      <Circle cx="18" cy="12" r="3" fill={color} />
      <Circle cx="25" cy="10" r="3.5" fill={color} />
      <Circle cx="32" cy="12" r="3" fill={color} />
      <Circle cx="45" cy="20" r="3.5" fill={color} />
    </G>
  );
}

function AnemoneCluster({ color, opacity = 0.45 }: { color: string; opacity?: number }) {
  return (
    <G opacity={opacity}>
      <Ellipse cx="12" cy="22" rx="11" ry="22" fill={color} />
      <Ellipse cx="30" cy="26" rx="10" ry="20" fill={color} />
      <Ellipse cx="47" cy="20" rx="9" ry="18" fill={color} />
      <Path
        d="M 12 0 Q 8 -8 12 -14"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <Path
        d="M 18 2 Q 22 -7 18 -13"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <Path
        d="M 30 6 Q 26 -4 30 -11"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <Path
        d="M 36 4 Q 40 -6 36 -12"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <Path
        d="M 47 2 Q 43 -8 47 -14"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
    </G>
  );
}

// ─── Scene ─────────────────────────────────────────────────────────────────────
interface AnimatedCoralProps {
  /** When true, use vibrant tropical-reef colours instead of the dark-mode teal palette */
  lightMode?: boolean;
}

export default function AnimatedCoral({ lightMode = false }: AnimatedCoralProps) {
  // Colour palettes ──────────────────────────────────────────────────────────
  // Dark mode: muted teal/green tones that read well on the dark overlay
  // Light mode: vivid tropical reef colours that pop against the bright blue bg
  const palette = lightMode
    ? {
        seaweedA: '#22C55E', // bright emerald kelp
        seaweedB: '#4ADE80', // lime-green shorter kelp
        branch: '#FB923C', // warm coral-orange branch coral
        branchB: '#F97316', // deeper orange
        fan: '#38BDF8', // sky-blue fan coral
        fanB: '#22D3EE', // cyan fan
        anemone: '#FB7185', // rose-coral anemone
        anemoneB: '#F472B6', // pink anemone
        opA: 0.72,
        opB: 0.65,
      }
    : {
        seaweedA: '#0D9488',
        seaweedB: '#14B8A6',
        branch: '#14B8A6',
        branchB: '#0F766E',
        fan: '#0D9488',
        fanB: '#0F766E',
        anemone: '#059669',
        anemoneB: '#0D9488',
        opA: 0.55,
        opB: 0.48,
      };

  const { seaweedA, seaweedB, branch, branchB, fan, fanB, anemone, anemoneB, opA, opB } = palette;

  // Android-optimised: 4 pieces ──────────────────────────────────────────────
  if (Platform.OS === 'android') {
    return (
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      >
        <SwayPiece w={24} h={110} x={-4} bottom={0} duration={5200} delay={0} amplitude={5}>
          <SeaweedRibbon color={seaweedA} opacity={opA} />
        </SwayPiece>
        <SwayPiece w={40} h={80} x={SW * 0.34} bottom={0} duration={6400} delay={0} amplitude={5}>
          <BranchCoral color={branch} opacity={opA} />
        </SwayPiece>
        <SwayPiece w={50} h={78} x={SW * 0.62} bottom={0} duration={6600} delay={0} amplitude={4}>
          <FanCoral color={fan} opacity={opB} />
        </SwayPiece>
        <SwayPiece w={24} h={115} x={SW - 20} bottom={0} duration={5100} delay={0} amplitude={5.5}>
          <SeaweedRibbon color={seaweedB} opacity={opB} />
        </SwayPiece>
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      {/* Far-left cluster */}
      <SwayPiece w={24} h={110} x={-4} bottom={0} duration={5200} delay={0} amplitude={5}>
        <SeaweedRibbon color={seaweedA} opacity={opA} />
      </SwayPiece>
      <SwayPiece w={24} h={80} x={10} bottom={0} duration={4600} delay={800} amplitude={6}>
        <SeaweedShort color={seaweedB} opacity={opB} />
      </SwayPiece>
      <SwayPiece w={40} h={80} x={-6} bottom={0} duration={6000} delay={400} amplitude={4}>
        <BranchCoral color={branchB} opacity={opA} />
      </SwayPiece>

      {/* Left-quarter */}
      <SwayPiece w={24} h={95} x={SW * 0.1} bottom={0} duration={5800} delay={1200} amplitude={5.5}>
        <SeaweedRibbon color={seaweedA} opacity={opB} />
      </SwayPiece>
      <SwayPiece w={50} h={75} x={SW * 0.13} bottom={0} duration={4800} delay={2600} amplitude={4}>
        <FanCoral color={fanB} opacity={opB} />
      </SwayPiece>

      {/* Left-center anemone */}
      <SwayPiece w={60} h={46} x={SW * 0.18} bottom={0} duration={7200} delay={500} amplitude={2.5}>
        <AnemoneCluster color={anemone} opacity={opB} />
      </SwayPiece>

      {/* Center-left seaweed */}
      <SwayPiece w={24} h={125} x={SW * 0.3} bottom={0} duration={5000} delay={1800} amplitude={6}>
        <SeaweedRibbon color={seaweedA} opacity={opA * 0.8} />
      </SwayPiece>
      <SwayPiece w={40} h={90} x={SW * 0.34} bottom={0} duration={6400} delay={3000} amplitude={5}>
        <BranchCoral color={branch} opacity={opA} />
      </SwayPiece>

      {/* Center */}
      <SwayPiece w={24} h={85} x={SW * 0.46} bottom={0} duration={5400} delay={700} amplitude={5}>
        <SeaweedShort color={seaweedB} opacity={opB * 0.8} />
      </SwayPiece>
      <SwayPiece w={50} h={80} x={SW * 0.49} bottom={0} duration={6800} delay={2200} amplitude={4}>
        <FanCoral color={fan} opacity={opB} />
      </SwayPiece>

      {/* Right-center anemone */}
      <SwayPiece
        w={60}
        h={46}
        x={SW * 0.56}
        bottom={0}
        duration={6200}
        delay={3600}
        amplitude={2.5}
      >
        <AnemoneCluster color={anemoneB} opacity={opB * 0.9} />
      </SwayPiece>

      {/* Right-center seaweed */}
      <SwayPiece
        w={24}
        h={105}
        x={SW * 0.66}
        bottom={0}
        duration={5600}
        delay={1400}
        amplitude={5.5}
      >
        <SeaweedRibbon color={seaweedB} opacity={opA * 0.85} />
      </SwayPiece>
      <SwayPiece w={40} h={85} x={SW * 0.7} bottom={0} duration={4400} delay={900} amplitude={6}>
        <BranchCoral color={branch} opacity={opA} />
      </SwayPiece>

      {/* Right-quarter */}
      <SwayPiece w={24} h={90} x={SW * 0.8} bottom={0} duration={5900} delay={2800} amplitude={5}>
        <SeaweedShort color={seaweedA} opacity={opB} />
      </SwayPiece>
      <SwayPiece w={50} h={78} x={SW * 0.82} bottom={0} duration={6600} delay={4200} amplitude={4}>
        <FanCoral color={fanB} opacity={opB} />
      </SwayPiece>

      {/* Far-right cluster */}
      <SwayPiece
        w={60}
        h={46}
        x={SW * 0.86}
        bottom={0}
        duration={7000}
        delay={1600}
        amplitude={2.5}
      >
        <AnemoneCluster color={anemone} opacity={opB * 0.9} />
      </SwayPiece>
      <SwayPiece w={24} h={115} x={SW - 20} bottom={0} duration={5100} delay={3200} amplitude={5.5}>
        <SeaweedRibbon color={seaweedB} opacity={opA * 0.85} />
      </SwayPiece>
      <SwayPiece w={40} h={82} x={SW - 44} bottom={0} duration={6300} delay={600} amplitude={4.5}>
        <BranchCoral color={branchB} opacity={opA} />
      </SwayPiece>
    </View>
  );
}
