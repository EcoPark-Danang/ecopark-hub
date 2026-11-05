import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

export type LoggerRequestContext = {
  requestId: string;
  method?: string;
  route?: string;
  actorId?: number;
  role?: string;
  businessId?: number;
};

const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function getRequestId(value: unknown): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === 'string' && REQUEST_ID_PATTERN.test(candidate)
    ? candidate
    : randomUUID();
}

export class LoggerContextStore {
  private readonly storage = new AsyncLocalStorage<LoggerRequestContext>();

  run<T>(context: LoggerRequestContext, callback: () => T): T {
    return this.storage.run({ ...context }, callback);
  }

  get(): LoggerRequestContext | undefined {
    return this.storage.getStore();
  }

  update(patch: Partial<LoggerRequestContext>): void {
    const current = this.storage.getStore();
    if (!current) return;

    this.storage.enterWith({ ...current, ...patch });
  }
}
