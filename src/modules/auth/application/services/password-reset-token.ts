import { createHash, randomBytes } from 'node:crypto';

export function createPasswordResetToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * El token original se envía en el enlace; en la base de datos solo se guarda
 * su hash. Al confirmar la restauración, se calcula el hash del token recibido
 * para buscarlo sin haber guardado el valor original.
 * SHA-256 es adecuado aquí porque el token se genera con 32 bytes aleatorios.
 * Las contraseñas elegidas por usuarios requieren un algoritmo específico
 * como Argon2id para encarecer los intentos de adivinarlas.
 */
export function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function hasPasswordResetTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
