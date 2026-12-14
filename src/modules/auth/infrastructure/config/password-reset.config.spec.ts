import { describe, expect, it } from 'vitest';
import { readPasswordResetConfig } from './password-reset.config.js';

const environment = {
  AUTH_RESTORACION_TTL_SEGUNDOS: '1200',
  AUTH_RESTORACION_URL_FRONTEND:
    'https://example.test/reset?lang=es&token=obsolete',
};

describe('readPasswordResetConfig', () => {
  it('[HU 15] conserva un destino fijo y codifica un único token sin perder parámetros', () => {
    const config = readPasswordResetConfig(environment);
    const firstLink = new URL(config.createLink('opaque&value=+'));
    const secondLink = new URL(config.createLink('other'));

    expect(config.ttlSeconds).toBe(1200);
    expect(firstLink.origin).toBe('https://example.test');
    expect(firstLink.pathname).toBe('/reset');
    expect(firstLink.searchParams.get('lang')).toBe('es');
    expect(firstLink.searchParams.getAll('token')).toEqual(['opaque&value=+']);
    expect(secondLink.searchParams.getAll('token')).toEqual(['other']);
  });

  it.each([
    undefined,
    '',
    '0',
    '-1',
    '1.2',
    '12e2',
    '0x10',
    '1200\n',
    '8640000000000',
  ])('[HU 15] rechaza una vigencia inválida: %s', (value) => {
    expect(() =>
      readPasswordResetConfig({
        ...environment,
        AUTH_RESTORACION_TTL_SEGUNDOS: value,
      }),
    ).toThrow('AUTH_RESTORACION_TTL_SEGUNDOS');
  });

  it.each([
    undefined,
    '/reset',
    'https:example.test/reset',
    'https:///example.test/reset',
    'http://example.test/reset',
    'http://localhost.example.test/reset',
    'https://user:password@example.test/reset',
    'https://@example.test/reset',
    'https://example.test/reset#',
    'https://example.test/reset#section',
  ])('[HU 15] rechaza un destino inválido: %s', (value) => {
    expect(() =>
      readPasswordResetConfig({
        ...environment,
        AUTH_RESTORACION_URL_FRONTEND: value,
      }),
    ).toThrow('AUTH_RESTORACION_URL_FRONTEND');
  });

  it.each(['localhost:3000', '127.0.0.1:3000', '[::1]:3000'])(
    '[HU 15] admite un destino HTTP local: %s',
    (host) => {
      const config = readPasswordResetConfig({
        ...environment,
        AUTH_RESTORACION_URL_FRONTEND: `http://${host}/reset`,
      });

      expect(config.createLink('opaque')).toBe(
        `http://${host}/reset?token=opaque`,
      );
    },
  );
});
