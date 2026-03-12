# Nostr CLI Client

A command-line Nostr client built with Node.js and TypeScript using `nostr-tools`.

## Setup

```bash
npm install
npm run build
```

Create a `.env` file with your nsec-encoded private key:

```
NOSTR_NSEC=nsec1your_key_here
```

## Usage

```bash
# Show your profile
node dist/index.js whoami

# Publish a note
node dist/index.js post "Hello from my CLI client!"

# View your feed (notes from people you follow)
node dist/index.js feed

# Send a zap
node dist/index.js zap npub1recipient... 1000 "Great post!"

# Show help
node dist/index.js help
```

### Development

```bash
npx ts-node src/index.ts whoami
```

## Commands

| Command | Description |
|---------|-------------|
| `post <message>` | Publish a kind:1 text note to relays |
| `feed` | Fetch and display latest notes from followed pubkeys + your own |
| `whoami` | Show your npub and profile information |
| `zap <npub> <sats> [comment]` | Create a NIP-57 zap request and get a Lightning invoice |
| `help` | Show help message |

## Default Relays

- `wss://relay.damus.io`
- `wss://relay.nostr.band`
- `wss://nos.lol`

## Security

- Private key is read from `.env` and never logged or hardcoded
- `.env` is in `.gitignore`
