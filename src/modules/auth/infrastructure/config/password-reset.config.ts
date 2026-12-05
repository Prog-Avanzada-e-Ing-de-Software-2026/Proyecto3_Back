import type { PasswordResetConfig } from '../../application/services/password-reset-config.interface.js';

const TTL_VARIABLE = 'AUTH_RESTORACION_TTL_SEGUNDOS';
const URL_VARIABLE = 'AUTH_RESTORACION_URL_FRONTEND';

export function readPasswordResetConfig(
  environment: NodeJS.ProcessEnv = process.env,
): PasswordResetConfig {
  const rawTtl = environment[TTL_VARIABLE];
  const ttlSeconds = Number(rawTtl);
  const expiration = new Date(Date.now() + ttlSeconds * 1000);

  if (
    !rawTtl ||
    /\D/u.test(rawTtl) ||
    !Number.isSafeInteger(ttlSeconds) ||
    ttlSeconds <= 0 ||
    Number.isNaN(expiration.getTime())
  ) {
    throw new Error(
      `${TTL_VARIABLE} debe ser un entero positivo de segundos con vencimiento representable.`,
    );
  }

  const resetUrl = readResetUrl(environment[URL_VARIABLE]);

  return {
    ttlSeconds,
    createLink(token) {
      const link = new URL(resetUrl);
      link.searchParams.set('token', token);
      return link.href;
    },
  };
}

function readResetUrl(value: string | undefined): URL {
  const invalidUrl = () =>
    new Error(
      `${URL_VARIABLE} debe ser una URL HTTPS absoluta sin credenciales ni fragmento (HTTP solo en loopback).`,
    );

  if (!value || /[\s\\#]/u.test(value)) throw invalidUrl();

  const authority = /^https?:\/\/([^/?#\\]+)/iu.exec(value)?.[1];
  if (!authority || authority.includes('@')) throw invalidUrl();

  const url = URL.parse(value);
  if (!url || (url.protocol !== 'https:' && !isLoopback(url.hostname)))
    throw invalidUrl();

  return url;
}

function isLoopback(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '[::1]' ||
    /^127\.\d+\.\d+\.\d+$/u.test(hostname)
  );
}
