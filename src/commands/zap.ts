import { nip19, nip57, finalizeEvent, type Filter, type Event } from 'nostr-tools';
import { getPool, destroyPool } from '../pool.js';
import { loadKeys, DEFAULT_RELAYS } from '../config.js';
import { printSuccess, printError, printInfo } from '../format.js';
import https from 'https';
import http from 'http';
import { URL } from 'url';

function fetchJson(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const client = parsedUrl.protocol === 'https:' ? https : http;
    client.get(url, (res) => {
      let data = '';
      res.on('data', (chunk: string) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Invalid JSON from ${url}`));
        }
      });
    }).on('error', reject);
  });
}

function fetchCallback(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const client = parsedUrl.protocol === 'https:' ? https : http;
    client.get(url, (res) => {
      let data = '';
      res.on('data', (chunk: string) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Invalid JSON response`));
        }
      });
    }).on('error', reject);
  });
}

export async function zapCommand(npubStr: string, amountSats: number, comment: string): Promise<void> {
  if (!npubStr || !amountSats) {
    printError('Usage: zap <npub> <amount_sats> [comment]');
    process.exit(1);
  }

  if (amountSats <= 0 || !Number.isInteger(amountSats)) {
    printError('Amount must be a positive integer (sats)');
    process.exit(1);
  }

  const { secretKey } = loadKeys();
  const pool = getPool();

  let recipientPubkey: string;
  try {
    const decoded = nip19.decode(npubStr);
    if (decoded.type !== 'npub') {
      printError('Invalid npub provided');
      process.exit(1);
    }
    recipientPubkey = decoded.data as string;
  } catch {
    printError('Failed to decode npub');
    process.exit(1);
  }

  try {
    // Fetch recipient's kind:0 profile
    printInfo('Fetching recipient profile...');
    const metadataEvent = await pool.get(DEFAULT_RELAYS, {
      kinds: [0],
      authors: [recipientPubkey],
    } as Filter);

    if (!metadataEvent) {
      printError('Could not find recipient profile on relays');
      destroyPool();
      return;
    }

    // Get zap endpoint from LNURL/LUD16
    const zapEndpoint = await nip57.getZapEndpoint(metadataEvent as Event);
    if (!zapEndpoint) {
      printError('Recipient does not have a Lightning address (lud06/lud16) set up');
      destroyPool();
      return;
    }

    printInfo(`Zap endpoint: ${zapEndpoint}`);

    // Build zap request event
    const amountMsats = amountSats * 1000;
    const zapRequestTemplate = nip57.makeZapRequest({
      pubkey: recipientPubkey,
      amount: amountMsats,
      comment: comment || '',
      relays: DEFAULT_RELAYS,
    });

    const zapRequest = finalizeEvent(zapRequestTemplate, secretKey);
    const zapRequestJson = JSON.stringify(zapRequest);

    // Send zap request to the LNURL callback
    const callbackUrl = new URL(zapEndpoint);
    callbackUrl.searchParams.set('amount', amountMsats.toString());
    callbackUrl.searchParams.set('nostr', zapRequestJson);
    if (comment) {
      callbackUrl.searchParams.set('comment', comment);
    }

    printInfo('Requesting invoice...');
    const invoiceResponse = await fetchCallback(callbackUrl.toString());

    if (invoiceResponse.pr) {
      printSuccess(`Invoice received!`);
      console.log('');
      console.log(`  \x1b[1mBolt11 Invoice:\x1b[0m`);
      console.log(`  ${invoiceResponse.pr}`);
      console.log('');
      printInfo(`Amount: ${amountSats} sats`);
      if (comment) printInfo(`Comment: ${comment}`);
      printInfo('Pay this invoice with your Lightning wallet to complete the zap.');
    } else if (invoiceResponse.reason) {
      printError(`Zap endpoint error: ${invoiceResponse.reason}`);
    } else {
      printError('Unexpected response from zap endpoint');
      console.log(JSON.stringify(invoiceResponse, null, 2));
    }
  } catch (e) {
    printError(`Zap failed: ${(e as Error).message}`);
  } finally {
    destroyPool();
  }
}
