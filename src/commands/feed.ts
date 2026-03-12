import { type Event, type Filter } from 'nostr-tools';
import { getPool, destroyPool } from '../pool.js';
import { loadKeys, DEFAULT_RELAYS } from '../config.js';
import { formatNote, printInfo, printError } from '../format.js';

export async function feedCommand(): Promise<void> {
  const { pubkey } = loadKeys();
  const pool = getPool();

  printInfo('Fetching contact list...');

  try {
    // Fetch our contact list (kind 3)
    const contactEvent = await pool.get(DEFAULT_RELAYS, {
      kinds: [3],
      authors: [pubkey],
    } as Filter);

    const followedPubkeys: string[] = [pubkey];
    if (contactEvent) {
      for (const tag of contactEvent.tags) {
        if (tag[0] === 'p' && tag[1]) {
          followedPubkeys.push(tag[1]);
        }
      }
    }

    printInfo(`Fetching notes from ${followedPubkeys.length} authors...`);

    // Fetch recent notes
    const events = await pool.querySync(DEFAULT_RELAYS, {
      kinds: [1],
      authors: followedPubkeys,
      limit: 30,
    } as Filter);

    if (events.length === 0) {
      printInfo('No notes found.');
      destroyPool();
      return;
    }

    // Sort by newest first
    events.sort((a: Event, b: Event) => b.created_at - a.created_at);

    // Fetch profiles for display names
    const uniquePubkeys = [...new Set(events.map((e: Event) => e.pubkey))];
    const profiles = await pool.querySync(DEFAULT_RELAYS, {
      kinds: [0],
      authors: uniquePubkeys,
    } as Filter);

    const profileNames = new Map<string, string>();
    for (const p of profiles) {
      try {
        const meta = JSON.parse(p.content);
        profileNames.set(p.pubkey, meta.display_name || meta.name || meta.displayName || '');
      } catch {}
    }

    // Display
    for (const event of events) {
      console.log(formatNote(event, profileNames));
    }
    console.log('');
  } catch (e) {
    printError(`Feed fetch failed: ${(e as Error).message}`);
  } finally {
    destroyPool();
  }
}
