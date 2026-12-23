import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet } from 'react-native';

type Props = {
  active: boolean;
  kind: 'launch' | 'navigation';
  onFinished?: () => void;
};

/** A short brand transition shown once at startup and between app routes. */
export default function CrestTransitionOverlay({ active, kind, onFinished }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(kind === 'launch' ? 0.88 : 0.94)).current;
  const [visible, setVisible] = useState(false);
  const finishedCallback = useRef(onFinished);

  useEffect(() => {
    finishedCallback.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    if (!active) return;

    const isLaunch = kind === 'launch';
    const fadeInMs = isLaunch ? 520 : 140;
    const holdMs = isLaunch ? 420 : 70;
    const fadeOutMs = isLaunch ? 520 : 220;

    setVisible(true);
    opacity.setValue(0);
    scale.setValue(isLaunch ? 0.88 : 0.94);

    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: fadeInMs,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: fadeInMs,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(holdMs),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: fadeOutMs,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: isLaunch ? 1.05 : 1.02,
          duration: fadeOutMs,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start(({ finished }) => {
      if (!finished) return;
      setVisible(false);
      finishedCallback.current?.();
    });

    return () => animation.stop();
  }, [active, kind, opacity, scale]);

  if (!active || !visible) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, { opacity }]}>
      <Animated.Image
        accessibilityIgnoresInvertColors
        accessibilityLabel="Reel-Smart fish crest"
        accessible
        resizeMode="contain"
        source={require('../../assets/images/reel-smart-crest.png')}
        style={[styles.crest, { transform: [{ scale }] }]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#040B1C',
  },
  crest: {
    width: 232,
    height: 232,
  },
});
