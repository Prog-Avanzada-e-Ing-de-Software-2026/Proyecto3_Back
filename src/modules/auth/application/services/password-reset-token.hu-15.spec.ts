import { expect, it } from 'vitest';
import {
  createPasswordResetToken,
  hasPasswordResetTokenFormat,
  hashPasswordResetToken,
} from './password-reset-token.js';

it('[AUTH-RESET-16] genera tokens distintos de 32 bytes y 43 caracteres base64url', () => {
  const tokens = Array.from({ length: 16 }, () => createPasswordResetToken());

  expect(new Set(tokens).size).toBe(tokens.length);
  for (const token of tokens) {
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(hasPasswordResetTokenFormat(token)).toBe(true);
  }
});

it('[AUTH-RESET-16] calcula un hash SHA-256 hexadecimal y determinista', () => {
  const token = 'A'.repeat(43);

  const hash = hashPasswordResetToken(token);

  expect(hash).toMatch(/^[a-f0-9]{64}$/u);
  expect(hash).toBe(
    '0f007385b6f9d4b7eeb2748605afe1a984a0a3bfa3f014d09e2a784ce9e5cd1a',
  );
  expect(hashPasswordResetToken(token)).toBe(hash);
  expect(hash).not.toBe(token);
});

it.each([
  ['', 'vacío'],
  ['A'.repeat(42), 'demasiado corto'],
  ['A'.repeat(44), 'demasiado largo'],
  [`${'A'.repeat(42)}+`, 'con un carácter ajeno a base64url'],
])('[AUTH-RESET-16] rechaza el token «%s» (%s)', (token) => {
  expect(hasPasswordResetTokenFormat(token)).toBe(false);
});
