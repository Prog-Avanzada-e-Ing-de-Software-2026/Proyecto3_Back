export const PASSWORD_RESET_CONFIG = Symbol('PASSWORD_RESET_CONFIG');

export interface PasswordResetConfig {
  readonly ttlSeconds: number;
  createLink(token: string): string;
}
