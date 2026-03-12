#!/usr/bin/env node
import { postCommand } from './commands/post.js';
import { feedCommand } from './commands/feed.js';
import { whoamiCommand } from './commands/whoami.js';
import { zapCommand } from './commands/zap.js';

const HELP = `
\x1b[1mNostr CLI Client\x1b[0m

Usage:
  nostr-client <command> [args]

Commands:
  post <message>                       Publish a kind:1 note
  feed                                 Show latest notes from your feed
  whoami                               Show your profile info
  zap <npub> <amount_sats> [comment]   Send a zap (NIP-57)
  help                                 Show this help message
`;

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'post': {
      const message = args.slice(1).join(' ');
      await postCommand(message);
      break;
    }
    case 'feed': {
      await feedCommand();
      break;
    }
    case 'whoami': {
      await whoamiCommand();
      break;
    }
    case 'zap': {
      const npub = args[1];
      const amount = parseInt(args[2], 10);
      const comment = args.slice(3).join(' ');
      await zapCommand(npub, amount, comment);
      break;
    }
    case 'help':
    case '--help':
    case '-h':
    default:
      console.log(HELP);
      break;
  }
}

main().catch((e) => {
  console.error('Fatal error:', e.message);
  process.exit(1);
});
