export class MailDeliveryError extends Error {
  constructor() {
    super('Mail delivery failed.');
    this.name = 'MailDeliveryError';
  }
}
