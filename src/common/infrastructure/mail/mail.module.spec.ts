import type { PeerCertificate } from 'node:tls';
import { Test } from '@nestjs/testing';
import type { SMTPTransportOptions } from 'nodemailer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MailDeliveryError } from '../../application/mail/mail-delivery.error.js';
import {
  MAIL_SENDER,
  type IMailSender,
} from '../../application/mail/mail-sender.interface.js';
import { MailModule } from './mail.module.js';

const { createTransport, sendMail, verify } = vi.hoisted(() => {
  const sendMail =
    vi.fn<(message: unknown) => Promise<{ accepted: string[] }>>();
  const verify = vi.fn();
  return {
    sendMail,
    verify,
    createTransport: vi.fn((_options: SMTPTransportOptions) => ({
      sendMail,
      verify,
    })),
  };
});

vi.mock('nodemailer', () => ({ createTransport }));

const message = {
  to: 'recipient@example.test',
  subject: 'Example subject',
  text: 'Example private text.',
};

describe('MailModule', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendMail.mockReset();
    vi.stubEnv('SMTP_HOST', 'smtp.example.test');
    vi.stubEnv('SMTP_PORT', '587');
    vi.stubEnv('SMTP_SECURE', 'false');
    vi.stubEnv('SMTP_USER', 'test-user');
    vi.stubEnv('SMTP_PASSWORD', 'fixture-password');
    vi.stubEnv('MAIL_FROM_EMAIL', 'gym@example.test');
    vi.stubEnv('MAIL_FROM_NAME', 'Gym');
  });

  afterEach(() => vi.unstubAllEnvs());

  it('exports the port without connecting and reuses one transport', async () => {
    const module = await Test.createTestingModule({
      imports: [MailModule],
    }).compile();
    try {
      const sender = module.get<IMailSender>(MAIL_SENDER);
      expect(verify).not.toHaveBeenCalled();
      expect(sendMail).not.toHaveBeenCalled();
      sendMail.mockResolvedValue({ accepted: [message.to] });

      await expect(sender.send(message)).resolves.toBeUndefined();
      await expect(sender.send(message)).resolves.toBeUndefined();
      expect(createTransport).toHaveBeenCalledTimes(1);
      expect(createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.example.test',
          port: 587,
          secure: false,
          requireTLS: true,
          tls: expect.objectContaining({ rejectUnauthorized: true }),
          auth: { user: 'test-user', pass: 'fixture-password' },
          logger: false,
          debug: false,
        }),
      );
      expect(sendMail).toHaveBeenCalledWith({
        ...message,
        from: { address: 'gym@example.test', name: 'Gym' },
      });
    } finally {
      await module.close();
    }
  });

  it('uses implicit TLS and checks the configured host identity', async () => {
    vi.stubEnv('SMTP_PORT', '465');
    vi.stubEnv('SMTP_SECURE', 'true');
    const module = await Test.createTestingModule({
      imports: [MailModule],
    }).compile();
    try {
      expect(createTransport).toHaveBeenCalledWith(
        expect.objectContaining({ port: 465, secure: true, requireTLS: false }),
      );
      const checkIdentity =
        createTransport.mock.lastCall?.[0].tls?.checkServerIdentity;
      expect(checkIdentity).toBeTypeOf('function');
      // The host identity check only needs the certificate's DNS SAN.
      const certificateFor = (host: string) =>
        ({ subjectaltname: `DNS:${host}` }) as PeerCertificate;

      expect(
        checkIdentity?.(
          'wrong.example.test',
          certificateFor('smtp.example.test'),
        ),
      ).toBeUndefined();
      expect(
        checkIdentity?.(
          'wrong.example.test',
          certificateFor('wrong.example.test'),
        ),
      ).toMatchObject({
        code: 'ERR_TLS_CERT_ALTNAME_INVALID',
      });
    } finally {
      await module.close();
    }
  });

  it('fails before constructing a transport when configuration is incomplete', async () => {
    vi.stubEnv('SMTP_PASSWORD', undefined);
    await expect(
      Test.createTestingModule({ imports: [MailModule] }).compile(),
    ).rejects.toThrow(new Error('Invalid mail configuration: SMTP_PASSWORD'));
    expect(createTransport).not.toHaveBeenCalled();
  });

  it('does not send when the destination contains more than one address', async () => {
    const module = await Test.createTestingModule({
      imports: [MailModule],
    }).compile();
    try {
      const sender = module.get<IMailSender>(MAIL_SENDER);
      await expect(
        sender.send({ ...message, to: 'one@example.test, two@example.test' }),
      ).rejects.toBeInstanceOf(MailDeliveryError);
      expect(sendMail).not.toHaveBeenCalled();
    } finally {
      await module.close();
    }
  });

  it.each([
    ['ETIMEDOUT', 'timeout'],
    ['EAUTH', 'authentication'],
    ['ECONNECTION', 'connection'],
    ['ETLS', 'tls'],
    ['EENVELOPE', 'envelope_rejected'],
    ['EAUTH private-code', 'unknown'],
    [null, 'recipient_rejected'],
  ])('returns only a safe mail error on %s', async (code, reason) => {
    if (code !== null) {
      sendMail.mockRejectedValue(
        Object.assign(
          new Error(`smtp.example.test fixture-password ${message.text}`),
          { code, response: 'private SMTP reply', rejected: [message.to] },
        ),
      );
    } else {
      sendMail.mockResolvedValue({ accepted: [] });
    }
    const module = await Test.createTestingModule({
      imports: [MailModule],
    }).compile();
    try {
      const sender = module.get<IMailSender>(MAIL_SENDER);
      const attempt = sender.send(message);
      await expect(attempt).rejects.toBeInstanceOf(MailDeliveryError);
      await expect(attempt).rejects.toMatchObject({
        message: 'Mail delivery failed.',
        reason,
      });
      await expect(attempt).rejects.not.toHaveProperty('cause');
      await expect(attempt).rejects.not.toHaveProperty('response');
      await expect(attempt).rejects.not.toHaveProperty('rejected');
    } finally {
      await module.close();
    }
  });
});
