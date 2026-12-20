import React from 'react';

const keyboardListeners: Record<string, (event?: any) => void> = {};
const capturedStyleUpdaters: Array<() => Record<string, unknown>> = [];

jest.mock('react-native', () => {
  const React = require('react');
  const View = React.forwardRef((props: any, ref: any) => React.createElement('View', { ...props, ref }));
  const Text = (props: any) => React.createElement('Text', props);
  const KeyboardAvoidingView = (props: any) => React.createElement('KeyboardAvoidingView', props);

  return {
    Platform: { OS: 'android' },
    Keyboard: {
      addListener: jest.fn((eventName: string, handler: (event?: any) => void) => {
        keyboardListeners[eventName] = handler;
        return { remove: jest.fn() };
      }),
    },
    KeyboardAvoidingView,
    View,
    Text,
  };
});

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: {
      View: React.forwardRef((props: any, ref: any) => React.createElement(View, { ...props, ref })),
    },
    useSharedValue: (initial: number) => ({ value: initial }),
    useAnimatedStyle: (updater: () => Record<string, unknown>) => {
      capturedStyleUpdaters.push(updater);
      return updater();
    },
    withTiming: (value: number) => value,
  };
});

import { Text } from 'react-native';
import KeyboardAvoidingAnimatedView from '../components/KeyboardAvoidingAnimatedView';

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;

describe('KeyboardAvoidingAnimatedView on Android', () => {
  beforeEach(() => {
    capturedStyleUpdaters.length = 0;
    for (const key of Object.keys(keyboardListeners)) {
      delete keyboardListeners[key];
    }
  });

  it('does not collapse height to 0 before layout or while the keyboard is hidden', () => {
    let renderer: any;
    act(() => {
      renderer = create(
        <KeyboardAvoidingAnimatedView style={{ flex: 1 }}>
          <Text>Profile content</Text>
        </KeyboardAvoidingAnimatedView>
      );
    });

    const animatedView = renderer.root.findByType('View');
    const [baseStyle, initialAnimatedStyle] = animatedView.props.style;

    expect(baseStyle).toEqual({ flex: 1 });
    expect(initialAnimatedStyle).toEqual({});
    expect(initialAnimatedStyle.height).toBeUndefined();

    // Simulate a real layout measurement, then keyboard show/hide
    act(() => {
      animatedView.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 412, height: 800 } },
      });
    });

    const mainUpdater = capturedStyleUpdaters[0];
    expect(mainUpdater()).toEqual({});

    act(() => {
      keyboardListeners.keyboardDidShow?.({
        duration: 250,
        endCoordinates: { screenY: 500 },
      });
    });

    expect(mainUpdater()).toEqual({ height: 500, flex: 0 });

    act(() => {
      keyboardListeners.keyboardDidHide?.();
    });

    expect(mainUpdater()).toEqual({});

    act(() => renderer.unmount());
  });
});
