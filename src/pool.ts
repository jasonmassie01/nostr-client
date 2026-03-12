import { SimplePool } from 'nostr-tools/pool';
import WebSocket from 'ws';

Object.assign(globalThis, { WebSocket });

let pool: SimplePool | null = null;

export function getPool(): SimplePool {
  if (!pool) {
    pool = new SimplePool();
  }
  return pool;
}

export function destroyPool(): void {
  if (pool) {
    pool.destroy();
    pool = null;
  }
}
