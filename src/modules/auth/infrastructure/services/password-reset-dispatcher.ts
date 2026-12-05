import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { EntityManager, RequestContext } from '@mikro-orm/core';
import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
} from '@nestjs/common';
import { MailDeliveryError } from '../../../../common/application/mail/mail-delivery.error.js';
import { normalizarEmail } from '../../../../common/domain/validaciones.js';
import type { IPasswordResetDispatcher } from '../../application/services/password-reset-dispatcher.interface.js';

const MAX_ACTIVE_TASKS = 2;
const MAX_PENDING_TASKS = 64;
const MAX_RATE_KEYS = 1024;
const EMAIL_LIMIT = { count: 3, durationMs: 60 * 60 * 1000 };
const ORIGIN_LIMIT = { count: 20, durationMs: 15 * 60 * 1000 };

type ResetTask = () => Promise<void>;
type RateEntries = Map<string, { count: number; expiresAt: number }>;

@Injectable()
export class PasswordResetDispatcher
  implements IPasswordResetDispatcher, OnModuleDestroy
{
  private readonly logger = new Logger(PasswordResetDispatcher.name);
  // The singleton captures the bootstrap context, not the scope of the caller scheduling a job.
  private readonly runOutsideRequest = AsyncLocalStorage.snapshot();
  private readonly pending: ResetTask[] = [];
  private readonly active = new Set<Promise<void>>();
  private readonly byEmail: RateEntries = new Map();
  private readonly byOrigin: RateEntries = new Map();
  private nextDrain?: NodeJS.Immediate;
  private stopped = false;

  constructor(@Inject(EntityManager) private readonly em: EntityManager) {}

  schedule(email: string, origin: string, task: ResetTask): void {
    if (this.stopped || this.pending.length >= MAX_PENDING_TASKS) return;

    const emailKey = hashKey(normalizarEmail(email));
    const originKey = hashKey(origin);
    const now = performance.now();

    if (
      isLimited(this.byEmail, emailKey, EMAIL_LIMIT.count, now) ||
      isLimited(this.byOrigin, originKey, ORIGIN_LIMIT.count, now)
    )
      return;

    recordAdmission(this.byEmail, emailKey, now + EMAIL_LIMIT.durationMs);
    recordAdmission(this.byOrigin, originKey, now + ORIGIN_LIMIT.durationMs);
    this.pending.push(task);
    this.scheduleDrain();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    if (this.nextDrain) clearImmediate(this.nextDrain);
    this.nextDrain = undefined;
    this.pending.length = 0;
    this.byEmail.clear();
    this.byOrigin.clear();
    await Promise.allSettled(this.active);
  }

  private scheduleDrain(): void {
    if (
      this.stopped ||
      this.nextDrain ||
      this.pending.length === 0 ||
      this.active.size >= MAX_ACTIVE_TASKS
    )
      return;

    this.nextDrain = this.runOutsideRequest(() =>
      setImmediate(() => {
        this.nextDrain = undefined;
        this.drain();
      }),
    );
  }

  private drain(): void {
    while (this.active.size < MAX_ACTIVE_TASKS) {
      const task = this.pending.shift();
      if (!task) return;

      const completion = this.runTask(task);
      this.active.add(completion);
      const release = () => {
        this.active.delete(completion);
        this.scheduleDrain();
      };
      void completion.then(release, release);
    }
  }

  private async runTask(task: ResetTask): Promise<void> {
    try {
      await RequestContext.create(this.em, () => {
        // ORM debug logs can interpolate values even when the task itself never logs them.
        this.em.setLoggerContext({ enabled: false });
        return task();
      });
    } catch (error) {
      const message = 'Password reset background task failed';
      if (error instanceof MailDeliveryError) {
        this.logger.warn({ message, mailFailure: error.reason });
      } else {
        this.logger.warn(message);
      }
    }
  }
}

function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

function isLimited(
  entries: RateEntries,
  key: string,
  countLimit: number,
  now: number,
): boolean {
  // The window duration is fixed per map, so entries expire in insertion order.
  for (const [entry, { expiresAt }] of entries) {
    if (expiresAt > now) break;
    entries.delete(entry);
  }

  const window = entries.get(key);
  return window ? window.count >= countLimit : entries.size >= MAX_RATE_KEYS;
}

function recordAdmission(
  entries: RateEntries,
  key: string,
  expiresAt: number,
): void {
  const window = entries.get(key);
  if (window) window.count += 1;
  else entries.set(key, { count: 1, expiresAt });
}
