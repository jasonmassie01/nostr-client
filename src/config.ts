import * as dotenv from 'dotenv';
import { nip19, getPublicKey } from 'nostr-tools';

dotenv.config();

export const DEFAULT_RELAYS = [
  'wss://relay.damus.io',
  'wss://relay.nostr.band',
  'wss://nos.lol',
];

export function loadKeys(): { secretKey: Uint8Array; pubkey: string; npub: string } {
  const nsec = process.env.NOSTR_NSEC;
  if (!nsec) {
    console.error('Error: NOSTR_NSEC not found in .env file');
    process.exit(1);
  }

  try {
    const decoded = nip19.decode(nsec);
    if (decoded.type !== 'nsec') {
      console.error('Error: NOSTR_NSEC is not a valid nsec key');
      process.exit(1);
    }
    const secretKey = decoded.data as Uint8Array;
    const pubkey = getPublicKey(secretKey);
    const npub = nip19.npubEncode(pubkey);
    return { secretKey, pubkey, npub };
  } catch (e) {
    console.error('Error: Failed to decode NOSTR_NSEC -', (e as Error).message);
    process.exit(1);
  }
}
