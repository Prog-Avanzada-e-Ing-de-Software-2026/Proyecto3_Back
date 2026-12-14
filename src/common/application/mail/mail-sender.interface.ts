export const MAIL_SENDER = Symbol('MailSender');

export interface MailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

export interface IMailSender {
  send(message: MailMessage): Promise<void>;
}
