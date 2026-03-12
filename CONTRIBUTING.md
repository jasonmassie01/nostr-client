# Contributing to nostr-client

Thanks for your interest in contributing! This guide covers everything you need to get started.

## Dev Setup

1. Clone the repo and install dependencies:

```bash
git clone https://github.com/jasonmassie01/nostr-client.git
cd nostr-client
npm install
```

2. Create a `.env` file with a test nsec key:

```
NOSTR_NSEC=nsec1your_test_key_here
```

3. Run commands directly with ts-node (no build step needed):

```bash
npx ts-node src/index.ts whoami
npx ts-node src/index.ts post "test note"
npx ts-node src/index.ts feed
```

4. When ready to test the compiled output:

```bash
npm run build
npm start -- whoami
```

## Project Structure

```
src/
├── index.ts          CLI entry point — argument parsing and command routing
├── config.ts         Loads keys from .env, exports DEFAULT_RELAYS
├── pool.ts           Singleton relay connection pool (SimplePool wrapper)
├── format.ts         ANSI-colored terminal output and note formatting
└── commands/
    ├── post.ts       Publish text notes (kind:1)
    ├── feed.ts       Fetch and display notes from contacts
    ├── whoami.ts     Display profile and identity info
    └── zap.ts        NIP-57 zap requests and Lightning invoice generation
```

### Key modules

- **config.ts** — `loadKeys()` decodes the nsec, derives the pubkey, and returns both. `DEFAULT_RELAYS` is the relay list.
- **pool.ts** — `getPool()` returns a lazy-initialized `SimplePool`. `destroyPool()` cleans up connections.
- **format.ts** — Helpers for timestamps, npub abbreviation, note display, and colored status messages (`printSuccess`, `printInfo`, `printError`).

## How to Add a New Command

1. **Create a command file** at `src/commands/yourcommand.ts`:

```typescript
import { loadKeys } from '../config.js';
import { getPool, destroyPool } from '../pool.js';
import { printSuccess, printError } from '../format.js';
import { DEFAULT_RELAYS } from '../config.js';

export async function yourCommand(args: string[]): Promise<void> {
  const keys = loadKeys();
  const pool = getPool();

  try {
    // Your logic here
    printSuccess('Done!');
  } catch (err: any) {
    printError(err.message);
  } finally {
    destroyPool();
  }
}
```

2. **Register it in `src/index.ts`** — add a case to the switch statement:

```typescript
import { yourCommand } from './commands/yourcommand.js';

// In the switch block:
case 'yourcommand':
  await yourCommand(args.slice(1));
  break;
```

3. **Add it to the help text** in `index.ts` so it shows up in `help` output.

4. **Update README.md** with usage examples.

## Coding Style

- **TypeScript strict mode** is enabled — no `any` without good reason.
- **ES modules** — use `.js` extensions in import paths (TypeScript resolves them).
- **Async/await** — prefer over raw promises. Use `Promise.all` for parallel relay operations.
- **Error handling** — use `printError()` for user-facing errors. Call `destroyPool()` in finally blocks.
- **Formatting** — use the helpers in `format.ts` for colored terminal output. Keep output concise.

## Testing

There is no automated test suite yet. Test manually against the live relay network:

```bash
# Verify your identity loads correctly
npx ts-node src/index.ts whoami

# Post a test note (this publishes to real relays)
npx ts-node src/index.ts post "test from dev"

# Check your feed loads
npx ts-node src/index.ts feed

# Test zap flow (generates an invoice you don't have to pay)
npx ts-node src/index.ts zap <some-npub> 100 "test zap"
```

Use a test/throwaway nsec when developing to avoid publishing from your main identity.

## PR Guidelines

1. Fork the repo and create a feature branch from `master`.
2. Keep changes focused — one feature or fix per PR.
3. Make sure `npm run build` compiles without errors.
4. Test your changes manually against at least one relay.
5. Update documentation if you add or change commands.
6. Write a clear PR description explaining what and why.
