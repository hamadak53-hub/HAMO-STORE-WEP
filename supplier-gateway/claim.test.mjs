import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const server = readFileSync(new URL('./server.js', import.meta.url), 'utf8');

// Both smmfedex submission paths claim before contacting the provider.
const claims = [...server.matchAll(/await claimSmmfedexSubmission\(auth, orderId\)/g)];
assert.equal(claims.length, 2, 'customer and admin paths must both claim');

for (const claim of claims) {
  const after = server.slice(claim.index, claim.index + 1200);
  assert.ok(after.indexOf("action: 'add'") > after.indexOf('if (!claim.ok)'),
    'provider submission must happen only after a successful claim');
}

// Fail closed when the claim cannot be made.
assert.match(server, /if \(!HAMO_GATEWAY_INTERNAL_SECRET\) return \{ ok: false/);
assert.match(server, /claim_smmfedex_submission/);

console.log('claim guard checks passed');
