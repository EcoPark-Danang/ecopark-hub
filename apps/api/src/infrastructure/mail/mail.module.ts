import { Global, Module } from '@nestjs/common';

import { PrismaModule } from '@infrastructure/prisma/prisma.module.js';

import { EmailDeliveryService } from './email-delivery.service.js';
import { EmailOutboxRepository } from './email-outbox.repository.js';
import { MailTemplateService } from './mail-template.service.js';
import { Mailer } from './mailer.js';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    Mailer,
    EmailOutboxRepository,
    EmailDeliveryService,
    MailTemplateService,
  ],
  exports: [EmailDeliveryService, MailTemplateService],
})
export class MailModule {}
