import { expect, it } from 'vitest';
import { readPasswordResetConfig } from './password-reset.config.js';

const frontend = 'https://example.test:8443/cuenta/restaurar';

it.each([undefined, '0', '-1', '0.5', '8640000000001'])(
  '[AUTH-RESET-15] rechaza una vigencia ausente o inválida: %s',
  (ttl) => {
    expect(() =>
      readPasswordResetConfig({
        AUTH_RESTORACION_TTL_SEGUNDOS: ttl,
        AUTH_RESTORACION_URL_FRONTEND: frontend,
      }),
    ).toThrow(
      'AUTH_RESTORACION_TTL_SEGUNDOS debe ser un entero positivo de segundos con vencimiento representable.',
    );
  },
);

it('[AUTH-RESET-19] conserva el destino y los demás parámetros al reemplazar el token', () => {
  const config = readPasswordResetConfig({
    AUTH_RESTORACION_TTL_SEGUNDOS: '300',
    AUTH_RESTORACION_URL_FRONTEND: `${frontend}?idioma=es&token=antiguo&origen=acceso&token=previo`,
  });
  const token = 'A'.repeat(43);
  const link = new URL(config.createLink(token));

  expect(`${link.origin}${link.pathname}`).toBe(frontend);
  expect(link.searchParams.get('idioma')).toBe('es');
  expect(link.searchParams.get('origen')).toBe('acceso');
  expect(link.searchParams.getAll('token')).toEqual([token]);
  expect([...link.searchParams.keys()]).toHaveLength(3);
});

it.each([
  undefined,
  '/cuenta/restaurar',
  'https://user:password@example.test/cuenta/restaurar',
  `${frontend}#formulario`,
  'http://example.test/cuenta/restaurar',
])('[AUTH-RESET-19] rechaza un destino no permitido: %s', (url) => {
  expect(() =>
    readPasswordResetConfig({
      AUTH_RESTORACION_TTL_SEGUNDOS: '300',
      AUTH_RESTORACION_URL_FRONTEND: url,
    }),
  ).toThrow('AUTH_RESTORACION_URL_FRONTEND');
});
