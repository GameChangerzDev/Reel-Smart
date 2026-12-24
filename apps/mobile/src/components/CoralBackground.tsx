/**
 * CoralBackground — sunlit reef backdrop used by Light Mode.
 *
 * The existing underwater photograph carries the coral reef detail. A cool,
 * translucent wash keeps foreground text legible, with slow sun shafts and a
 * few small fish silhouettes for gentle movement.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';

const REEF_BACKGROUND = require('../../assets/images/underwater-reef.jpg');

const SUN_RAYS = [
  { left: 0.03, width: 112, delay: 0, duration: 11000, opacity: 0.075 },
  { left: 0.2, width: 136, delay: 1400, duration: 13000, opacity: 0.06 },
  { left: 0.4, width: 148, delay: 3000, duration: 12000, opacity: 0.08 },
  { left: 0.62, width: 124, delay: 700, duration: 14000, opacity: 0.065 },
  { left: 0.82, width: 144, delay: 2200, duration: 11500, opacity: 0.075 },
] as const;

const FISH = [
  { y: 0.3, size: 0.82, delay: 0, duration: 24000, direction: 'right' as const, opacity: 0.28 },
  { y: 0.43, size: 0.62, delay: 3600, duration: 30000, direction: 'left' as const, opacity: 0.22 },
  { y: 0.56, size: 0.48, delay: 7200, duration: 27000, direction: 'right' as const, opacity: 0.2 },
] as const;

function SunRay({
  left,
  width,
  delay,
  duration,
  opacity: maxOpacity,
  screenWidth,
}: {
  left: number;
  width: number;
  delay: number;
  duration: number;
  opacity: number;
  screenWidth: number;
}) {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmer, {
            toValue: 1,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(shimmer, {
            toValue: 0.18,
            duration: Math.round(duration * 0.82),
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, delay);

    return () => {
      clearTimeout(timeout);
      shimmer.stopAnimation();
    };
  }, [delay, duration, shimmer]);

  const animatedOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [maxOpacity * 0.2, maxOpacity],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: screenWidth * left,
        top: -24,
        bottom: 0,
        width,
        opacity: animatedOpacity,
        transform: [{ skewX: '-13deg' }],
      }}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(242,255,251,0.42)', 'rgba(255,255,255,0)']}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

function SwimmingFish({
  y,
  size,
  delay,
  duration,
  direction,
  opacity,
  screenWidth,
  screenHeight,
  palette = 'light',
}: {
  y: number;
  size: number;
  delay: number;
  duration: number;
  direction: 'left' | 'right';
  opacity: number;
  screenWidth: number;
  screenHeight: number;
  palette?: 'light' | 'dark';
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const fishWidth = 54 * size;
  const fishHeight = 34 * size;
  const bodyFill = palette === 'dark' ? 'rgba(93,220,215,0.56)' : 'rgba(5,74,78,0.72)';
  const tailFill = palette === 'dark' ? 'rgba(93,220,215,0.46)' : 'rgba(5,74,78,0.62)';
  const finFill = palette === 'dark' ? 'rgba(93,220,215,0.42)' : 'rgba(5,74,78,0.58)';

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration,
          useNativeDriver: true,
        })
      ).start();
    }, delay);

    return () => {
      clearTimeout(timeout);
      progress.stopAnimation();
    };
  }, [delay, duration, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange:
      direction === 'right'
        ? [-fishWidth, screenWidth + fishWidth]
        : [screenWidth + fishWidth, -fishWidth],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: screenHeight * y,
        width: fishWidth,
        height: fishHeight,
        opacity,
        transform: [{ translateX }, { scaleX: direction === 'left' ? -1 : 1 }],
      }}
    >
      <Svg width={fishWidth} height={fishHeight} viewBox="0 0 54 34">
        <Path
          d="M9 17C15 7 26 4 37 10l8 7-8 7C26 30 15 27 9 17Z"
          fill={bodyFill}
        />
        <Path d="m10 17-9-8v16l9-8Z" fill={tailFill} />
        <Path d="m24 8 5-6 5 8M24 26l5 6 5-8" fill={finFill} />
        <Circle cx="37" cy="15" r="1.4" fill="#F5FFFF" />
      </Svg>
    </Animated.View>
  );
}

export function AnimatedFishOverlay({ palette = 'dark' }: { palette?: 'light' | 'dark' }) {
  const { width, height } = useWindowDimensions();

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      {FISH.map((fish, index) => (
        <SwimmingFish
          key={index}
          {...fish}
          palette={palette}
          screenWidth={width}
          screenHeight={height}
        />
      ))}
    </View>
  );
}

interface Props {
  children?: React.ReactNode;
  style?: object;
}

export default function CoralBackground({ children, style }: Props) {
  const { width, height } = useWindowDimensions();

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#E7F5F3' }}
      />
      <Image
        source={REEF_BACKGROUND}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={250}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />

      {/* Sunlight lifts the photo without washing out the reef details. */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(168,235,237,0.5)', 'rgba(211,247,243,0.36)', 'rgba(245,239,217,0.18)']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />

      {FISH.map((fish, index) => (
        <SwimmingFish key={index} {...fish} screenWidth={width} screenHeight={height} />
      ))}

      {SUN_RAYS.map((ray, index) => (
        <SunRay key={index} {...ray} screenWidth={width} />
      ))}

      {children ? <View style={[{ flex: 1 }, style]}>{children}</View> : null}
    </View>
  );
}
