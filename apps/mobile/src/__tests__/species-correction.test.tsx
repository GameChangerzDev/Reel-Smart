import React from 'react';
import { Text, TextInput, TouchableOpacity } from 'react-native';

jest.mock('react-native', () => jest.requireActual('react-native'));
jest.mock('@/utils/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));

import SpeciesCorrection from '../components/SpeciesCorrection';

const { act, create } = require('react-test-renderer');

it('offers other candidates, accepts a typed name and warns about harvest', () => {
  const onCorrect = jest.fn();
  let renderer: any;
  act(() => {
    renderer = create(
      <SpeciesCorrection
        species="Largemouth Bass"
        alternatives={[{ species: 'Spotted Bass', scientific_name: 'Micropterus punctulatus' }]}
        onCorrect={onCorrect}
      />
    );
  });
  const buttons = () => renderer.root.findAllByType(TouchableOpacity);

  act(() => buttons()[0].props.onPress());
  act(() => renderer.root.findByType(TextInput).props.onChangeText('  Peacock Bass '));
  act(() => buttons()[1].props.onPress());

  expect(onCorrect.mock.calls).toEqual([
    ['Spotted Bass', 'Micropterus punctulatus'],
    ['Peacock Bass', ''],
  ]);
  expect(
    renderer.root.findAllByType(Text).some((t: any) => String(t.props.children).includes('may keep it'))
  ).toBe(true);
  act(() => renderer.unmount());
});
