import { once } from 'node:events';
import { createServer } from 'node:net';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { MailDeliveryError } from '../../application/mail/mail-delivery.error.js';
import {
  MAIL_SENDER,
  type IMailSender,
} from '../../application/mail/mail-sender.interface.js';
import { MailModule } from './mail.module.js';

it('requires STARTTLS before sending credentials or text to SMTP', async () => {
  const commands: string[] = [];
  const server = createServer((socket) => {
    socket.setEncoding('utf8');
    socket.write('220 local.test ESMTP\r\n');
    let pending = '';
    socket.on('data', (data: string) => {
      const lines = (pending + data).split('\r\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        commands.push(line);
        if (line.startsWith('EHLO ')) {
          socket.write('250-local.test\r\n250 AUTH PLAIN LOGIN\r\n');
        } else {
          socket.end('454 TLS unavailable\r\n');
        }
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('SMTP fixture did not open a TCP port.');
    }
    vi.stubEnv('SMTP_HOST', address.address);
    vi.stubEnv('SMTP_PORT', String(address.port));
    vi.stubEnv('SMTP_SECURE', 'false');
    vi.stubEnv('SMTP_USER', 'fixture-user');
    vi.stubEnv('SMTP_PASSWORD', 'fixture-password');
    vi.stubEnv('MAIL_FROM_EMAIL', 'gym@example.test');
    vi.stubEnv('MAIL_FROM_NAME', 'Gym');
    const module = await Test.createTestingModule({
      imports: [MailModule],
    }).compile();
    try {
      const sender = module.get<IMailSender>(MAIL_SENDER);
      await expect(
        sender.send({
          to: 'recipient@example.test',
          subject: 'Fixture',
          text: 'Fixture body',
        }),
      ).rejects.toBeInstanceOf(MailDeliveryError);
      expect(commands).toEqual([expect.stringMatching(/^EHLO /), 'STARTTLS']);
    } finally {
      await module.close();
    }
  } finally {
    vi.unstubAllEnvs();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
