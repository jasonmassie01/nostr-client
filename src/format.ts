import { nip19, type Event } from 'nostr-tools';

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  magenta: '\x1b[35m',
  bold: '\x1b[1m',
};

export function formatTimestamp(unixTs: number): string {
  const date = new Date(unixTs * 1000);
  return date.toLocaleString();
}

export function shortNpub(pubkey: string): string {
  const npub = nip19.npubEncode(pubkey);
  return npub.slice(0, 12) + '...' + npub.slice(-6);
}

export function formatNote(event: Event, profileNames: Map<string, string>): string {
  const time = formatTimestamp(event.created_at);
  const name = profileNames.get(event.pubkey) || shortNpub(event.pubkey);
  const noteId = nip19.noteEncode(event.id);

  return [
    `${COLORS.dim}───────────────────────────────────────${COLORS.reset}`,
    `${COLORS.cyan}${COLORS.bold}${name}${COLORS.reset}  ${COLORS.dim}${time}${COLORS.reset}`,
    `${event.content}`,
    `${COLORS.dim}${noteId.slice(0, 20)}...${COLORS.reset}`,
  ].join('\n');
}

export function printSuccess(msg: string): void {
  console.log(`${COLORS.green}✓${COLORS.reset} ${msg}`);
}

export function printInfo(msg: string): void {
  console.log(`${COLORS.cyan}ℹ${COLORS.reset} ${msg}`);
}

export function printError(msg: string): void {
  console.error(`${COLORS.yellow}✗${COLORS.reset} ${msg}`);
}
