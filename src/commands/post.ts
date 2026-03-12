import { finalizeEvent, type EventTemplate } from 'nostr-tools';
import { Relay } from 'nostr-tools/relay';
import { loadKeys, DEFAULT_RELAYS } from '../config.js';
import { printSuccess, printError, printInfo } from '../format.js';
import { nip19 } from 'nostr-tools';
import WebSocket from 'ws';

Object.assign(globalThis, { WebSocket });

const RELAY_TIMEOUT_MS = 5000;

async function publishToRelay(
  relayUrl: string,
  signedEvent: ReturnType<typeof finalizeEvent>
): Promise<{ url: string; ok: boolean; error?: string }> {
  let relay: Relay | null = null;
  try {
    const connectPromise = Relay.connect(relayUrl);
    relay = await Promise.race([
      connectPromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('connection timeout')), RELAY_TIMEOUT_MS)
      ),
    ]);

    await Promise.race([
      relay.publish(signedEvent),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('publish timeout')), RELAY_TIMEOUT_MS)
      ),
    ]);

    return { url: relayUrl, ok: true };
  } catch (e) {
    return { url: relayUrl, ok: false, error: (e as Error).message };
  } finally {
    try {
      relay?.close();
    } catch {}
  }
}

export async function postCommand(message: string): Promise<void> {
  if (!message.trim()) {
    printError('Message cannot be empty. Usage: post <message>');
    process.exit(1);
  }

  const { secretKey } = loadKeys();

  const event: EventTemplate = {
    kind: 1,
    created_at: Math.floor(Date.now() / 1000),
    tags: [],
    content: message,
  };

  const signed = finalizeEvent(event, secretKey);
  printInfo(`Publishing to ${DEFAULT_RELAYS.length} relays...`);

  const results = await Promise.all(
    DEFAULT_RELAYS.map((url) => publishToRelay(url, signed))
  );

  for (const r of results) {
    if (r.ok) {
      printSuccess(`  ✓ ${r.url}`);
    } else {
      printError(`  ✗ ${r.url}: ${r.error}`);
    }
  }

  const successCount = results.filter((r) => r.ok).length;

  if (successCount > 0) {
    const noteId = nip19.noteEncode(signed.id);
    printSuccess(`Published to ${successCount}/${results.length} relays`);
    printSuccess(`Note ID: ${noteId}`);
  } else {
    printError('Failed to publish to any relay');
  }
}
