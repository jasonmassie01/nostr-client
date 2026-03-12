import { type Filter } from 'nostr-tools';
import { getPool, destroyPool } from '../pool.js';
import { loadKeys, DEFAULT_RELAYS } from '../config.js';
import { printInfo, printError, formatTimestamp } from '../format.js';

export async function whoamiCommand(): Promise<void> {
  const { pubkey, npub } = loadKeys();
  const pool = getPool();

  console.log('');
  console.log(`  \x1b[1mPublic Key (npub):\x1b[0m ${npub}`);
  console.log(`  \x1b[1mPublic Key (hex):\x1b[0m  ${pubkey}`);

  printInfo('Fetching profile from relays...');

  try {
    const profileEvent = await pool.get(DEFAULT_RELAYS, {
      kinds: [0],
      authors: [pubkey],
    } as Filter);

    if (profileEvent) {
      const meta = JSON.parse(profileEvent.content);
      console.log('');
      if (meta.name) console.log(`  \x1b[1mName:\x1b[0m          ${meta.name}`);
      if (meta.display_name) console.log(`  \x1b[1mDisplay Name:\x1b[0m  ${meta.display_name}`);
      if (meta.about) console.log(`  \x1b[1mAbout:\x1b[0m         ${meta.about}`);
      if (meta.picture) console.log(`  \x1b[1mPicture:\x1b[0m       ${meta.picture}`);
      if (meta.nip05) console.log(`  \x1b[1mNIP-05:\x1b[0m        ${meta.nip05}`);
      if (meta.lud16) console.log(`  \x1b[1mLightning:\x1b[0m     ${meta.lud16}`);
      if (meta.website) console.log(`  \x1b[1mWebsite:\x1b[0m       ${meta.website}`);
      console.log(`  \x1b[1mLast Updated:\x1b[0m  ${formatTimestamp(profileEvent.created_at)}`);
    } else {
      printInfo('No profile found on relays.');
    }

    // Fetch follower/following counts
    const contactEvent = await pool.get(DEFAULT_RELAYS, {
      kinds: [3],
      authors: [pubkey],
    } as Filter);

    if (contactEvent) {
      const following = contactEvent.tags.filter((t: string[]) => t[0] === 'p').length;
      console.log(`  \x1b[1mFollowing:\x1b[0m     ${following}`);
    }

    console.log('');
  } catch (e) {
    printError(`Profile fetch failed: ${(e as Error).message}`);
  } finally {
    destroyPool();
  }
}
