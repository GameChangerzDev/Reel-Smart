import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, useColorScheme, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

interface Props {
  size?: number;
  reduceMotion?: boolean;
  theme?: 'dark' | 'light';
}

const AnimatedLayer = Animated.View;
const absoluteFill = { position: 'absolute' as const, top: 0, right: 0, bottom: 0, left: 0 };

export default function ReelSmartAnimatedMark({ size = 96, reduceMotion = false, theme }: Props) {
  const systemTheme = useColorScheme();
  const isLight = (theme ?? systemTheme) === 'light';
  const pulseOne = useRef(new Animated.Value(0)).current;
  const pulseTwo = useRef(new Animated.Value(0)).current;
  const glowProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      pulseOne.setValue(0);
      pulseTwo.setValue(0);
      glowProgress.setValue(0.5);
      return;
    }

    const createRipple = (value: Animated.Value, delayMs: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(value, {
            toValue: 1,
            duration: 4200,
            easing: Easing.bezier(0.2, 0.55, 0.35, 1),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );

    const ripples = Animated.parallel([createRipple(pulseOne, 0), createRipple(pulseTwo, 2100)]);
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowProgress, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowProgress, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    ripples.start();
    glow.start();
    return () => {
      ripples.stop();
      glow.stop();
    };
  }, [glowProgress, pulseOne, pulseTwo, reduceMotion]);

  const ringColor = isLight ? '#24657D' : '#78C9C3';
  const rippleColor = isLight ? '#197B8A' : '#A4FFF3';
  const auraCenter = isLight ? '#53C9BD' : '#43E0D0';
  const auraOuter = isLight ? '#328D9C' : '#1FC8BA';
  const artwork = { width: size, height: size, viewBox: '0 0 104 104' };

  const rippleStyle = (progress: Animated.Value) => ({
    opacity: reduceMotion
      ? 0
      : progress.interpolate({
          inputRange: [0, 0.78, 1],
          outputRange: [0.9, 0.46, 0],
        }),
    transform: [
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.8, 1.18],
        }),
      },
    ],
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Reel-Smart official angler crest with sonar ripples"
      style={{ width: size, height: size }}
    >
      <AnimatedLayer
        pointerEvents="none"
        style={[
          absoluteFill,
          {
            opacity: reduceMotion
              ? 0.79
              : glowProgress.interpolate({ inputRange: [0, 1], outputRange: [0.62, 0.96] }),
            transform: [
              {
                scale: reduceMotion
                  ? 1
                  : glowProgress.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.07] }),
              },
            ],
          },
        ]}
      >
        <Svg {...artwork}>
          <Defs>
            <RadialGradient id="crest-aura" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={auraCenter} stopOpacity="0.68" />
              <Stop offset="62%" stopColor={auraOuter} stopOpacity="0.24" />
              <Stop offset="100%" stopColor={auraOuter} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="52" cy="52" r="47" fill="url(#crest-aura)" />
        </Svg>
      </AnimatedLayer>

      <View pointerEvents="none" style={absoluteFill}>
        <Svg {...artwork}>
          <Circle cx="52" cy="52" r="43" fill="none" stroke={ringColor} strokeOpacity="0.88" strokeWidth="1.8" />
        </Svg>
      </View>

      {[pulseOne, pulseTwo].map((progress, index) => (
        <AnimatedLayer
          key={index}
          pointerEvents="none"
          style={[absoluteFill, rippleStyle(progress)]}
        >
          <Svg {...artwork}>
            <Circle
              cx="52"
              cy="52"
              r="43"
              fill="none"
              stroke={rippleColor}
              strokeWidth="2.2"
            />
          </Svg>
        </AnimatedLayer>
      ))}

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size * 0.72,
          height: size * 0.72,
          left: size * 0.14,
          top: size * 0.14,
        }}
      >
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          source={require('../../assets/images/reel-smart-crest.png')}
          style={{ width: '100%', height: '100%' }}
        />
      </View>
    </View>
  );
}
