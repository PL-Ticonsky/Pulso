import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/theme/useAppTheme', () => ({
  useAppTheme: () => ({
    colors: {
      accent: '#2563EB',
      accentText: '#fff',
      danger: '#f00',
      surfaceMuted: '#eee',
      surface: '#fff',
      text: '#111',
      textMuted: '#666',
      border: '#ddd',
      background: '#fff',
    },
  }),
}));

import { AppButton } from '@/components/AppButton';

describe('AppButton', () => {
  it('expone un objetivo accesible y ejecuta una sola acción por pulsación', async () => {
    const onPress = jest.fn();
    const view = await render(<AppButton label="Iniciar temporizador" onPress={onPress} />);
    fireEvent.press(view.getByRole('button', { name: 'Iniciar temporizador' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('bloquea pulsaciones mientras está cargando', async () => {
    const onPress = jest.fn();
    const view = await render(<AppButton label="Finalizar" onPress={onPress} loading />);
    fireEvent.press(view.getByRole('button', { name: 'Finalizar' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
