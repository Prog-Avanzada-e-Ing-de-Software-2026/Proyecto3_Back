export type MailDeliveryFailure =
  | 'authentication'
  | 'connection'
  | 'envelope_rejected'
  | 'recipient_rejected'
  | 'timeout'
  | 'tls'
  | 'unknown';

export class MailDeliveryError extends Error {
  constructor(readonly reason: MailDeliveryFailure = 'unknown') {
    super('Mail delivery failed.');
    this.name = 'MailDeliveryError';
  }
}
