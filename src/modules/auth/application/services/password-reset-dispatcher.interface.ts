export const PASSWORD_RESET_DISPATCHER = Symbol('PASSWORD_RESET_DISPATCHER');

export interface IPasswordResetDispatcher {
  schedule(email: string, origin: string, task: () => Promise<void>): void;
}
