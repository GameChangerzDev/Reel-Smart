import React from 'react';
import { Text, TextInput } from 'react-native';

jest.mock('react-native', () => {
  const React = jest.requireActual('react');
  const component = (name: string) =>
    function MockNativeComponent(props: Record<string, unknown> & { children?: React.ReactNode }) {
      return React.createElement(name, props, props.children);
    };

  return {
    ActivityIndicator: component('ActivityIndicator'),
    Image: component('Image'),
    KeyboardAvoidingView: component('KeyboardAvoidingView'),
    Modal: component('Modal'),
    Platform: { OS: 'android' },
    ScrollView: component('ScrollView'),
    Text: component('Text'),
    TextInput: component('TextInput'),
    TouchableOpacity: component('TouchableOpacity'),
    View: component('View'),
  };
});
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/utils/auth/emailOtp', () => ({
  sendEmailSignInCode: jest.fn(),
  verifyEmailSignInCode: jest.fn(),
}));

import { MagicCodeForm } from './MagicCodeModal';

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;

describe('MagicCodeForm', () => {
  it('renders the email entry screen for a sign-in route', () => {
    let renderer: any;
    act(() => {
      renderer = create(<MagicCodeForm mode="signin" onClose={jest.fn()} />);
    });

    expect(
      renderer.root.findAllByType(Text).some((node: any) => node.props.children === 'Welcome back')
    ).toBe(true);
    expect(
      renderer.root
        .findAllByType(TextInput)
        .some((node: any) => node.props.placeholder === 'Email address')
    ).toBe(true);
    act(() => renderer!.unmount());
  });
});
