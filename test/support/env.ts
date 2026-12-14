/**
 * Entorno determinista de las suites.
 *
 * `AuthModule` falla el arranque si los secretos de sesión faltan, son cortos o
 * son iguales, y eso es deliberado en producción. Las pruebas no dependen de un
 * `.env` local: fijan valores propios antes de que se instancie el módulo.
 */
process.env.AUTH_JWT_SECRET_ACCESS ??=
  'secreto-de-pruebas-access-con-longitud-suficiente';
process.env.AUTH_JWT_SECRET_REFRESH ??=
  'secreto-de-pruebas-refresh-con-longitud-suficiente';

// Auth must never use a real SMTP provider during the suite.
process.env.SMTP_HOST = '127.0.0.1';
process.env.SMTP_PORT = '1';
process.env.SMTP_SECURE = 'false';
process.env.SMTP_USER = 'fixture-user';
process.env.SMTP_PASSWORD = 'fixture-password';
process.env.MAIL_FROM_EMAIL = 'gym@example.test';
process.env.MAIL_FROM_NAME = 'Gym';
process.env.AUTH_RESTORACION_TTL_SEGUNDOS = '1200';
process.env.AUTH_RESTORACION_URL_FRONTEND =
  'https://gym.example.test/restaurar-contrasena';
