import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AppController } from './app.controller.js';
import { FilesHttpController } from './files/files-http.controller.js';
import { AuthHttpController } from './auth/auth-http.controller.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { TestCasesHttpController } from './test-cases/test-cases-http.controller.js';
import { TestcaseSectionsHttpController } from './test-case-sections/test-case-sections-http.controller.js';
import { TestCaseAttachmentsHttpController } from './test-case-attachments/test-case-attachments-http.controller.js';
import { ChecklistsHttpController } from './checklists/checklists-http.controller.js';

const natsUrl = process.env.NATS_URL ?? 'nats://localhost:4222';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'public',
        ttl: 60_000,
        limit: 3
      }
    ]),
    ClientsModule.register([
      {
        name: 'NATS_CLIENT',
        transport: Transport.NATS,
        options: {
          servers: [natsUrl],
        },
      },
    ]),
  ],
  controllers: [
    AppController,
    AuthHttpController,
    ChecklistsHttpController,
    FilesHttpController,
    TestCasesHttpController,
    TestcaseSectionsHttpController,
    TestCaseAttachmentsHttpController
  ],
})
export class AppModule {}
