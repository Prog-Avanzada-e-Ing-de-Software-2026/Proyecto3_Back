import { expect, it } from 'vitest';
import { exigirCredencial } from './credencial.js';

it('[AUTH-RESET-11] rechaza siete caracteres y admite exactamente ocho', () => {
  expect(() => exigirCredencial('abc1234')).toThrow(
    expect.objectContaining({ codigo: 'CREDENCIAL_DEBIL' }),
  );
  expect(() => exigirCredencial('abc12345')).not.toThrow();
});
