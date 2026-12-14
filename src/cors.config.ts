const LOOPBACK_ORIGIN =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/;
const HTTP_ORIGIN = /^https?:\/\/[^/?#\\@\s*]+\/?$/;

export function buildCorsOptions(env: NodeJS.ProcessEnv = process.env) {
  const origin: (string | RegExp)[] = (env.CORS_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const url = HTTP_ORIGIN.test(value) ? URL.parse(value) : null;
      if (!url || url.hostname.includes('*')) {
        throw new Error(
          'CORS_ALLOWED_ORIGINS debe contener orígenes HTTP o HTTPS separados por comas, sin rutas ni comodines.',
        );
      }
      return url.origin;
    });

  if (env.NODE_ENV !== 'production') {
    origin.push(LOOPBACK_ORIGIN);
  }

  return { origin, credentials: true };
}
