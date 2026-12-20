import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface Props {
  size?: number;
  reduceMotion?: boolean;
}

const AnimatedLayer = Animated.View;

export default function ReelSmartAnimatedMark({ size = 96, reduceMotion = false }: Props) {
  const ringProgress = useRef(new Animated.Value(0)).current;
  const fishProgress = useRef(new Animated.Value(0)).current;
  const waterProgress = useRef(new Animated.Value(0)).current;
  const contourProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      ringProgress.setValue(1);
      fishProgress.setValue(1);
      waterProgress.setValue(1);
      contourProgress.setValue(1);
      return;
    }

    ringProgress.setValue(0);
    fishProgress.setValue(0);
    waterProgress.setValue(0);
    contourProgress.setValue(0);

    const reveal = Animated.sequence([
      Animated.timing(ringProgress, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(fishProgress, {
          toValue: 1,
          duration: 460,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(100),
          Animated.timing(waterProgress, {
            toValue: 1,
            duration: 420,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(180),
          Animated.timing(contourProgress, {
            toValue: 1,
            duration: 420,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    reveal.start();
    return () => reveal.stop();
  }, [contourProgress, fishProgress, reduceMotion, ringProgress, waterProgress]);

  const artwork = { width: size, height: size };

  return (
    <View
      accessible
      accessibilityLabel="Reel-Smart jumping fish and sonar mark"
      style={{ width: size, height: size }}
    >
      <AnimatedLayer
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: ringProgress,
          transform: [
            { scale: ringProgress.interpolate({ inputRange: [0, 1], outputRange: [0.76, 1] }) },
            { rotate: ringProgress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
          ],
        }}
      >
        <Svg {...artwork} viewBox="0 0 104 104">
          <Circle
            cx="52"
            cy="52"
            r="43"
            fill="none"
            stroke="#78C9C3"
            strokeWidth="2.2"
            strokeDasharray="236 34"
            rotation="-48"
            origin="52, 52"
          />
        </Svg>
      </AnimatedLayer>

      <AnimatedLayer
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: fishProgress,
          transform: [{ scale: fishProgress.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
        }}
      >
        <Svg {...artwork} viewBox="0 0 104 104">
          <Path
            d="M31 65c-5-10-5-21 0-31 4-8 10-15 19-22-2 9 0 15 7 18 5-8 13-13 24-15-4 7-4 13 0 18 5-3 11-3 17-1-5 5-7 10-8 16-1 12-11 22-24 26-13 4-26 0-35-9z"
            fill="#EAF5F4"
          />
          <Circle cx="76" cy="35" r="2.2" fill="#1FB8AC" />
        </Svg>
      </AnimatedLayer>

      <AnimatedLayer
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: contourProgress,
        }}
      >
        <Svg {...artwork} viewBox="0 0 104 104">
          <Path
            d="M38 47c9 7 19 8 29 4 8-3 14-9 18-17-2 11-7 20-16 26-11 7-23 8-35 3"
            fill="none"
            stroke="#2D7180"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Path d="M42 56c8-2 15 0 21 5-8 3-15 2-22-2z" fill="#78C9C3" />
        </Svg>
      </AnimatedLayer>

      <AnimatedLayer
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: waterProgress,
          transform: [{ translateY: waterProgress.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
        }}
      >
        <Svg {...artwork} viewBox="0 0 104 104">
          <Path
            d="M14 72c12-8 23-9 35-2 12 6 25 6 41-2"
            fill="none"
            stroke="#1FB8AC"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Path
            d="M22 82c10-5 19-5 29 0 11 5 21 4 32-1"
            fill="none"
            stroke="#78C9C3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </Svg>
      </AnimatedLayer>
    </View>
  );
}
