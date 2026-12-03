import { checkServerIdentity } from 'node:tls';
import { isEmail } from 'class-validator';
import { createTransport } from 'nodemailer';
import { MailDeliveryError } from '../../application/mail/mail-delivery.error.js';
import type {
  IMailSender,
  MailMessage,
} from '../../application/mail/mail-sender.interface.js';
import type { readMailConfig } from './mail.config.js';

const CONNECTION_TIMEOUT_MS = 10_000;
const SOCKET_TIMEOUT_MS = 30_000;

export class SmtpMailSender implements IMailSender {
  private readonly transport;
  private readonly from;

  constructor({
    host,
    port,
    secure,
    user,
    password,
    from,
  }: ReturnType<typeof readMailConfig>) {
    this.from = from;
    this.transport = createTransport({
      host,
      port,
      secure,
      requireTLS: !secure,
      tls: {
        rejectUnauthorized: true,
        checkServerIdentity: (_servername, certificate) =>
          checkServerIdentity(host, certificate),
      },
      auth: { user, pass: password },
      logger: false,
      debug: false,
      disableFileAccess: true,
      disableUrlAccess: true,
      dnsTimeout: CONNECTION_TIMEOUT_MS,
      connectionTimeout: CONNECTION_TIMEOUT_MS,
      greetingTimeout: CONNECTION_TIMEOUT_MS,
      socketTimeout: SOCKET_TIMEOUT_MS,
    });
  }

  async send({ to, subject, text }: MailMessage): Promise<void> {
    if (!isEmail(to)) {
      throw new MailDeliveryError();
    }

    let accepted: string[];
    try {
      ({ accepted } = await this.transport.sendMail({
        from: this.from,
        to,
        subject,
        text,
      }));
    } catch {
      // Provider errors can contain SMTP replies, submitted addresses, or message data.
      throw new MailDeliveryError();
    }

    if (accepted.length !== 1) {
      throw new MailDeliveryError();
    }
  }
}
