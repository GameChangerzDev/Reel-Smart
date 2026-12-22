import React from 'react';
import { TextInput, TouchableOpacity } from 'react-native';

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));
jest.mock('react-native', () => jest.requireActual('react-native'));
jest.mock('expo-router', () => {
  const React = jest.requireActual('react');
  return {
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
    useFocusEffect: (callback: () => void) => React.useEffect(callback, [callback]),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-image', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    Image: ({ source }: { source?: { uri?: string } }) =>
      React.createElement(View, { testID: 'mock-image', accessibilityLabel: source?.uri }),
  };
});
jest.mock('lucide-react-native', () => ({
  Fish: () => null,
  Ruler: () => null,
  Weight: () => null,
  MapPin: () => null,
  Calendar: () => null,
  Share2: () => null,
  X: () => null,
  Search: () => null,
  SlidersHorizontal: () => null,
  Trash2: () => null,
  Pencil: () => null,
  Upload: () => null,
  Camera: () => null,
  LogIn: () => null,
  UserPlus: () => null,
}));
jest.mock('../../utils/iap', () => ({ useInAppPurchase: () => ({ isSubscribed: true }) }));
jest.mock('../../utils/auth/useAuth', () => ({
  useAuth: () => ({
    auth: { user: { id: 'angler-1' } },
    isAuthenticated: true,
    isReady: true,
    signIn: jest.fn(),
    signUp: jest.fn(),
  }),
}));
jest.mock('../../utils/auth/getSession', () => ({ authFetch: jest.fn() }));
jest.mock('../../utils/useUpload', () => ({
  __esModule: true,
  default: () => [jest.requireMock('../../utils/useUpload').upload, { loading: false }],
  upload: jest.fn(),
}));
jest.mock('../../utils/useSettings', () => ({
  useSettings: () => ({
    getSetting: () => false,
    getStringSetting: () => 'list',
    setSetting: jest.fn(),
  }),
}));
jest.mock('../../components/BottomNavBar', () => ({ __esModule: true, default: () => null }));
jest.mock('../../components/RisingBubbles', () => ({ __esModule: true, default: () => null }));
jest.mock('../../components/UpgradeSheet', () => ({ __esModule: true, default: () => null }));
jest.mock('../../components/CoralBackground', () => ({ __esModule: true, default: () => null }));
jest.mock('../../utils/useTheme', () => ({
  useTheme: () => ({
    isDark: true,
    colors: {
      bg: '#040B1C',
      card: 'rgba(8,20,45,0.68)',
      cardBorder: 'rgba(45,212,191,0.28)',
      text: '#FFFFFF',
      cardText: '#FFFFFF',
      cardTextMuted: 'rgba(255,255,255,0.5)',
      textSub: 'rgba(165,243,252,0.8)',
      textMuted: 'rgba(255,255,255,0.45)',
      teal: '#2DD4BF',
      overlay: 'rgba(4,11,28,0.52)',
      inputBg: 'rgba(8,20,45,0.65)',
      filterChip: 'rgba(255,255,255,0.06)',
      filterChipActive: 'rgba(45,212,191,0.18)',
      switchTrackOff: 'rgba(255,255,255,0.15)',
      headerBg: 'rgba(4,11,28,0.9)',
      shadow: '#000',
    },
  }),
}));

import CatchesScreen from '../../app/catches';

const mockAuthFetch: jest.Mock = jest.requireMock('../../utils/auth/getSession').authFetch;
const mockUpload: jest.Mock = jest.requireMock('../../utils/useUpload').upload;
const mockImagePicker = jest.requireMock('expo-image-picker');

const catchRecord = {
  id: 42,
  species: 'Rainbow Trout',
  estimated_length_in: 12,
  estimated_weight_lb: 1.5,
  location_name: 'Pine Lake',
  water_type: 'Freshwater',
  created_at: '2026-05-10T12:00:00.000Z',
  image_url: 'https://example.com/trout.jpg',
};

const okResponse = (body: unknown) => ({
  ok: true,
  status: 200,
  json: jest.fn().mockResolvedValue(body),
});

const errorResponse = (error: string) => ({
  ok: false,
  status: 503,
  json: jest.fn().mockResolvedValue({ error }),
});

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;
let activeRenderer: any;

async function renderCatchLog() {
  let renderer: any;
  await act(async () => {
    renderer = create(<CatchesScreen />);
    await Promise.resolve();
    await Promise.resolve();
  });
  activeRenderer = renderer;
  return renderer;
}

function findInput(renderer: any, placeholder: string) {
  return renderer.root
    .findAllByType(TextInput)
    .find((input: any) => input.props.placeholder === placeholder);
}

async function pressButton(renderer: any, label: string) {
  const button = renderer.root
    .findAllByType(TouchableOpacity)
    .find(
      (candidate: any) =>
        candidate.findAll(
          (node: any) =>
            node.props.children === label ||
            (Array.isArray(node.props.children) && node.props.children.includes(label))
        ).length > 0
    );
  if (!button) throw new Error(`Could not find button: ${label}`);
  await act(async () => {
    await button.props.onPress();
  });
}

describe('catch editor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockImagePicker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///new-trout.jpg', fileName: 'new-trout.jpg', mimeType: 'image/jpeg' }],
    });
    mockImagePicker.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///camera-trout.jpg', fileName: 'camera-trout.jpg', mimeType: 'image/jpeg' }],
    });
    mockUpload.mockResolvedValue({ url: 'https://example.com/new-trout.jpg' });
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.resolve(okResponse(catchRecord));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });
  });

  afterEach(() => {
    if (activeRenderer) {
      act(() => activeRenderer.unmount());
      activeRenderer = null;
    }
  });

  async function openEditor() {
    const renderer = await renderCatchLog();
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Edit Rainbow Trout' }).props.onPress();
    });
    return renderer;
  }

  it('requires a species name before sending a PATCH request', async () => {
    const renderer = await openEditor();
    const speciesInput = findInput(renderer, 'Species name');

    act(() => speciesInput.props.onChangeText('   '));
    await pressButton(renderer, 'Save Changes');
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Enter a species name.'
    );
    expect(mockAuthFetch).not.toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it.each([
    ['length', 'e.g. 18', '0'],
    ['weight', 'e.g. 3.5', 'not a number'],
  ])(
    'rejects an invalid %s without sending a PATCH request',
    async (_label, placeholder, value) => {
      const renderer = await openEditor();
      const input = findInput(renderer, placeholder);

      act(() => input.props.onChangeText(value));
      await pressButton(renderer, 'Save Changes');

      expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toMatch(
        new RegExp(`valid ${_label}`)
      );
      expect(mockAuthFetch).not.toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: 'PATCH' })
      );
    }
  );

  it('keeps the editor and entered values when the save request fails', async () => {
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.resolve(errorResponse('Catch service unavailable.'));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });

    const renderer = await openEditor();
    act(() => {
      findInput(renderer, 'Species name').props.onChangeText('Northern Pike');
      findInput(renderer, 'e.g. 18').props.onChangeText('24');
      findInput(renderer, 'e.g. 3.5').props.onChangeText('6.25');
      findInput(renderer, 'Optional').props.onChangeText('Cedar Reservoir');
    });
    await pressButton(renderer, 'Save Changes');

    expect(renderer.root.findByProps({ children: 'Edit Catch' })).toBeTruthy();
    expect(findInput(renderer, 'Species name').props.value).toBe('Northern Pike');
    expect(findInput(renderer, 'e.g. 18').props.value).toBe('24');
    expect(findInput(renderer, 'e.g. 3.5').props.value).toBe('6.25');
    expect(findInput(renderer, 'Optional').props.value).toBe('Cedar Reservoir');
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Catch service unavailable.'
    );
    expect(renderer.root.findByProps({ accessibilityLabel: 'Edit Rainbow Trout' })).toBeTruthy();
  });

  it('keeps the editor and draft when the save request loses its connection', async () => {
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.reject(new Error('Network request failed'));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });

    const renderer = await openEditor();
    act(() => {
      findInput(renderer, 'Species name').props.onChangeText('Northern Pike');
      findInput(renderer, 'e.g. 18').props.onChangeText('24');
      findInput(renderer, 'e.g. 3.5').props.onChangeText('6.25');
      findInput(renderer, 'Optional').props.onChangeText('Cedar Reservoir');
      renderer.root
        .findAllByType(TouchableOpacity)
        .find(
          (button: any) =>
            button.props.accessibilityRole === 'button' &&
            button.findAll((node: any) => node.props.children === 'Saltwater').length > 0
        )
        .props.onPress();
    });
    await pressButton(renderer, 'Save Changes');

    expect(renderer.root.findByProps({ children: 'Edit Catch' })).toBeTruthy();
    expect(findInput(renderer, 'Species name').props.value).toBe('Northern Pike');
    expect(findInput(renderer, 'e.g. 18').props.value).toBe('24');
    expect(findInput(renderer, 'e.g. 3.5').props.value).toBe('6.25');
    expect(findInput(renderer, 'Optional').props.value).toBe('Cedar Reservoir');
    const saltwaterOption = renderer.root
      .findAllByType(TouchableOpacity)
      .find(
        (button: any) =>
          button.findAll((node: any) => node.props.children === 'Saltwater').length > 0
      );
    expect(saltwaterOption.props.accessibilityState.selected).toBe(true);
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Could not save changes. Check your connection and try again.'
    );
  });

  it('keeps the current photo and form when photo upload fails', async () => {
    mockUpload.mockResolvedValue({ error: 'Upload service unavailable.' });
    const renderer = await openEditor();
    act(() => findInput(renderer, 'Species name').props.onChangeText('Northern Pike'));

    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Replace catch photo' })
        .props.onPress();
    });

    expect(findInput(renderer, 'Species name').props.value).toBe('Northern Pike');
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: catchRecord.image_url }).length
    ).toBeGreaterThan(0);
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Upload service unavailable.'
    );
    expect(mockAuthFetch).not.toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('sends an uploaded photo URL with the catch update and preserves edits when saving fails', async () => {
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.resolve(errorResponse('Catch service unavailable.'));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });
    const renderer = await openEditor();
    act(() => {
      findInput(renderer, 'Species name').props.onChangeText('Northern Pike');
      findInput(renderer, 'e.g. 18').props.onChangeText('24');
    });
    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Replace catch photo' })
        .props.onPress();
    });
    await pressButton(renderer, 'Save Changes');

    const patchCall = mockAuthFetch.mock.calls.find(
      ([, options]: [string, { method?: string }]) => options?.method === 'PATCH'
    );
    expect(JSON.parse(patchCall[1].body)).toMatchObject({
      id: 42,
      species: 'Northern Pike',
      estimated_length_in: 24,
      image_url: 'https://example.com/new-trout.jpg',
    });
    expect(findInput(renderer, 'Species name').props.value).toBe('Northern Pike');
    expect(findInput(renderer, 'e.g. 18').props.value).toBe('24');
    expect(
      renderer.root.findByProps({ children: 'New photo selected. Save changes to apply it.' })
    ).toBeTruthy();
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: catchRecord.image_url }).length
    ).toBeGreaterThan(0);
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Catch service unavailable.'
    );
    expect(renderer.root.findByProps({ accessibilityLabel: 'Edit Rainbow Trout' })).toBeTruthy();
  });

  it('cleans up a failed replacement upload without removing the catch’s saved photo', async () => {
    mockUpload.mockResolvedValue({
      url: 'https://example.com/new-trout.jpg',
      cleanup: {
        key: '00000000-0000-4000-8000-000000000001.jpg',
        storage: 'database',
        url: 'https://example.com/new-trout.jpg',
        token: 'signed-owner-token',
      },
    });
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.resolve(errorResponse('Catch service unavailable.'));
      }
      if (options?.method === 'DELETE') {
        return Promise.resolve(okResponse({ deleted: true }));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });

    const renderer = await openEditor();
    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Replace catch photo' })
        .props.onPress();
    });
    await pressButton(renderer, 'Save Changes');

    const cleanupCall = mockAuthFetch.mock.calls.find(
      ([, options]: [string, { method?: string; body?: string }]) =>
        options?.method === 'DELETE'
    );
    expect(cleanupCall[0]).toContain('/api/upload/cleanup');
    expect(JSON.parse(cleanupCall[1].body)).toEqual({
      catchId: 42,
      key: '00000000-0000-4000-8000-000000000001.jpg',
      storage: 'database',
      url: 'https://example.com/new-trout.jpg',
      token: 'signed-owner-token',
    });
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: catchRecord.image_url }).length
    ).toBeGreaterThan(0);
    expect(
      renderer.root.findAllByProps({ children: 'New photo selected. Save changes to apply it.' })
    ).toHaveLength(0);
  });

  it('takes a camera photo, uploads it, and saves its URL through the catch update', async () => {
    const renderer = await openEditor();
    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Take replacement photo' })
        .props.onPress();
    });

    expect(mockImagePicker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockImagePicker.launchCameraAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, quality: 0.8 })
    );
    expect(mockUpload).toHaveBeenCalledWith({
      reactNativeAsset: {
        uri: 'file:///camera-trout.jpg',
        name: 'camera-trout.jpg',
        mimeType: 'image/jpeg',
      },
    });
    expect(mockAuthFetch).not.toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' })
    );

    await pressButton(renderer, 'Save Changes');
    const patchCall = mockAuthFetch.mock.calls.find(
      ([, options]: [string, { method?: string }]) => options?.method === 'PATCH'
    );
    expect(JSON.parse(patchCall[1].body)).toMatchObject({
      id: 42,
      image_url: 'https://example.com/new-trout.jpg',
    });
  });

  it('does not upload or change the catch when camera permission is denied', async () => {
    mockImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' });
    const renderer = await openEditor();
    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Take replacement photo' })
        .props.onPress();
    });

    expect(mockImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockAuthFetch).not.toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' })
    );
    expect(renderer.root.findByProps({ accessibilityRole: 'alert' }).props.children).toBe(
      'Allow camera access to take a replacement catch photo.'
    );
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: catchRecord.image_url }).length
    ).toBeGreaterThan(0);
  });

  it('leaves the selected catch photo unchanged when camera capture is canceled', async () => {
    mockImagePicker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: [] });
    const renderer = await openEditor();
    await act(async () => {
      await renderer.root
        .findByProps({ accessibilityLabel: 'Take replacement photo' })
        .props.onPress();
    });

    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockAuthFetch).not.toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ method: 'PATCH' })
    );
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: catchRecord.image_url }).length
    ).toBeGreaterThan(0);
    expect(
      renderer.root.findAllByProps({ children: 'New photo selected. Save changes to apply it.' })
    ).toHaveLength(0);
  });

  it('sends the edited values and updates the catch in the log after a successful save', async () => {
    const updatedCatch = {
      ...catchRecord,
      species: 'Northern Pike',
      estimated_length_in: 24,
      estimated_weight_lb: 6.25,
      location_name: 'Cedar Reservoir',
      water_type: 'Saltwater',
    };
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return Promise.resolve(okResponse(updatedCatch));
      }
      return Promise.resolve(okResponse([catchRecord]));
    });

    const renderer = await openEditor();
    act(() => {
      findInput(renderer, 'Species name').props.onChangeText('Northern Pike');
      findInput(renderer, 'e.g. 18').props.onChangeText('24');
      findInput(renderer, 'e.g. 3.5').props.onChangeText('6.25');
      findInput(renderer, 'Optional').props.onChangeText('Cedar Reservoir');
      renderer.root
        .findAllByType(TouchableOpacity)
        .find(
          (button: any) =>
            button.props.accessibilityRole === 'button' &&
            button.findAll((node: any) => node.props.children === 'Saltwater').length > 0
        )
        .props.onPress();
    });
    await pressButton(renderer, 'Save Changes');

    const patchCall = mockAuthFetch.mock.calls.find(
      ([, options]: [string, { method?: string }]) => options?.method === 'PATCH'
    );
    expect(patchCall).toBeTruthy();
    expect(JSON.parse(patchCall[1].body)).toEqual({
      id: 42,
      species: 'Northern Pike',
      estimated_length_in: 24,
      estimated_weight_lb: 6.25,
      location_name: 'Cedar Reservoir',
      water_type: 'Saltwater',
    });
    expect(renderer.root.findAllByProps({ children: 'Edit Catch' })).toHaveLength(0);
    expect(renderer.root.findByProps({ accessibilityLabel: 'Edit Northern Pike' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Rainbow Trout' })).toHaveLength(0);
  });

  it('disables saving during a pending update and completes after it resolves', async () => {
    const updatedCatch = { ...catchRecord, species: 'Northern Pike' };
    let resolvePatch!: (response: ReturnType<typeof okResponse>) => void;
    mockAuthFetch.mockImplementation((_url: string, options?: { method?: string }) => {
      if (options?.method === 'PATCH') {
        return new Promise((resolve) => {
          resolvePatch = resolve;
        });
      }
      return Promise.resolve(okResponse([catchRecord]));
    });

    const renderer = await openEditor();
    act(() => findInput(renderer, 'Species name').props.onChangeText('Northern Pike'));

    const initialSaveButton = renderer.root
      .findAllByType(TouchableOpacity)
      .find(
        (button: any) =>
          button.findAll((node: any) => node.props.children === 'Save Changes').length > 0
      );
    let savePromise!: Promise<void>;
    act(() => {
      savePromise = initialSaveButton.props.onPress();
      initialSaveButton.props.onPress();
    });

    expect(mockAuthFetch).toHaveBeenCalledTimes(2);
    expect(renderer.root.findByProps({ children: 'Edit Catch' })).toBeTruthy();
    const pendingSaveButton = renderer.root
      .findAllByType(TouchableOpacity)
      .find(
        (button: any) =>
          button.props.disabled &&
          button.findAll((node: any) => node.props.children === 'Cancel').length === 0
      );
    expect(pendingSaveButton).toBeTruthy();

    await act(async () => {
      await pendingSaveButton.props.onPress();
    });
    expect(
      mockAuthFetch.mock.calls.filter(
        ([, options]: [string, { method?: string }]) => options?.method === 'PATCH'
      )
    ).toHaveLength(1);

    await act(async () => {
      resolvePatch(okResponse(updatedCatch));
      await savePromise;
    });

    expect(renderer.root.findAllByProps({ children: 'Edit Catch' })).toHaveLength(0);
    expect(renderer.root.findByProps({ accessibilityLabel: 'Edit Northern Pike' })).toBeTruthy();
  });
});
