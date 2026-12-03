import { Module } from '@nestjs/common';
import { MAIL_SENDER } from '../../application/mail/mail-sender.interface.js';
import { readMailConfig } from './mail.config.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

@Module({
  providers: [
    {
      provide: MAIL_SENDER,
      useFactory: () => new SmtpMailSender(readMailConfig()),
    },
  ],
  exports: [MAIL_SENDER],
})
export class MailModule {}
