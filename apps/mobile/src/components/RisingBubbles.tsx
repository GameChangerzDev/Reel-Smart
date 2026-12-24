import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, View, Platform } from 'react-native';
import { AnimatedFishOverlay } from './CoralBackground';

const { width: SW, height: SH } = Dimensions.get('window');

// 18 bubbles — every property hand-tuned so no two feel in sync
const BUBBLES = [
  { size: 4, left: 0.07, duration: 9200, delay: 0, opacity: 0.55 },
  { size: 2.5, left: 0.14, duration: 11800, delay: 1300, opacity: 0.4 },
  { size: 5, left: 0.21, duration: 8400, delay: 2700, opacity: 0.65 },
  { size: 3, left: 0.29, duration: 13200, delay: 500, opacity: 0.45 },
  { size: 6, left: 0.36, duration: 7600, delay: 4100, opacity: 0.7 },
  { size: 2, left: 0.43, duration: 10500, delay: 900, opacity: 0.35 },
  { size: 4.5, left: 0.5, duration: 12100, delay: 3400, opacity: 0.58 },
  { size: 3.5, left: 0.57, duration: 8900, delay: 1800, opacity: 0.5 },
  { size: 5.5, left: 0.64, duration: 14000, delay: 600, opacity: 0.62 },
  { size: 2.5, left: 0.71, duration: 9700, delay: 5200, opacity: 0.38 },
  { size: 4, left: 0.78, duration: 11300, delay: 2200, opacity: 0.55 },
  { size: 6, left: 0.85, duration: 7800, delay: 3800, opacity: 0.68 },
  { size: 3, left: 0.92, duration: 13600, delay: 1100, opacity: 0.42 },
  { size: 2, left: 0.1, duration: 10200, delay: 4600, opacity: 0.33 },
  { size: 5, left: 0.33, duration: 8100, delay: 6000, opacity: 0.6 },
  { size: 3.5, left: 0.6, duration: 12500, delay: 2900, opacity: 0.48 },
  { size: 4.5, left: 0.46, duration: 9400, delay: 7200, opacity: 0.57 },
  { size: 2.5, left: 0.88, duration: 11000, delay: 400, opacity: 0.37 },
] as const;

// Android-optimised set — 8 bubbles, no staggered delays so fewer timers are
// alive at once. useNativeDriver keeps them off the JS thread, but fewer
// concurrent Animated loops = less UI thread pressure on Android.
const BUBBLES_ANDROID = [
  { size: 4, left: 0.07, duration: 9200, delay: 0, opacity: 0.55 },
  { size: 5, left: 0.21, duration: 8400, delay: 0, opacity: 0.65 },
  { size: 6, left: 0.36, duration: 7600, delay: 0, opacity: 0.7 },
  { size: 4.5, left: 0.5, duration: 12100, delay: 0, opacity: 0.58 },
  { size: 5.5, left: 0.64, duration: 14000, delay: 0, opacity: 0.62 },
  { size: 4, left: 0.78, duration: 11300, delay: 0, opacity: 0.55 },
  { size: 6, left: 0.85, duration: 7800, delay: 0, opacity: 0.68 },
  { size: 5, left: 0.33, duration: 8100, delay: 0, opacity: 0.6 },
] as const;

interface BubbleProps {
  size: number;
  left: number;
  duration: number;
  delay: number;
  opacity: number;
}

function Bubble({ size, left, duration, delay, opacity }: BubbleProps) {
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    const start = () => {
      if (stopped) return;
      y.setValue(0);
      Animated.timing(y, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && !stopped) start();
      });
    };

    timer = setTimeout(start, delay);

    return () => {
      stopped = true;
      clearTimeout(timer);
      y.stopAnimation();
    };
  }, [y, duration, delay]);

  const translateY = y.interpolate({
    inputRange: [0, 1],
    outputRange: [SH + size * 2, -(size * 2 + 20)],
  });

  // Gentle sideways drift — sine-like via multiple keyframes
  const translateX = y.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, size * 1.6, 0, -(size * 1.6), 0],
  });

  // Fade in near bottom, hold, fade out near top
  const fadeOpacity = y.interpolate({
    inputRange: [0, 0.06, 0.88, 1],
    outputRange: [0, opacity, opacity, 0],
  });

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
        backgroundColor: '#2DD4BF',
        shadowColor: '#2DD4BF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.9,
        shadowRadius: size * 1.8,
        elevation: 4,
        opacity: fadeOpacity,
        transform: [{ translateY }, { translateX }],
      }}
    />
  );
}

export default function RisingBubbles() {
  const activeBubbles = Platform.OS === 'android' ? BUBBLES_ANDROID : BUBBLES;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <AnimatedFishOverlay palette="dark" />
      {activeBubbles.map((b, i) => (
        <Bubble key={i} {...b} />
      ))}
    </View>
  );
}
