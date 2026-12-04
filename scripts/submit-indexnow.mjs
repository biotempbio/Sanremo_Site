import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const endpoint = 'https://api.indexnow.org/indexnow';
const origin = 'https://sanremomachines.ru';

export function makePayload(config, keyText) {
  assert.equal(config.version, 1, 'Unknown manifest version');
  assert.equal(config.host, 'sanremomachines.ru', 'Unexpected host');
  assert.match(config.releaseCommit, /^[a-f0-9]{40}$/, 'Missing source release');
  const key = /^public\/([a-f0-9]{32})\.txt$/.exec(config.keyFile)?.[1];
  assert.ok(key, 'Invalid verification filename');
  assert.equal(keyText.trim(), key, 'Verification file does not match its name');
  assert.ok(Array.isArray(config.urlList) && config.urlList.length > 0 && config.urlList.length <= 10000, 'Invalid URL count');
  assert.equal(new Set(config.urlList).size, config.urlList.length, 'Duplicate URLs');
  for (const raw of config.urlList) {
    assert.equal(typeof raw, 'string', 'URL must be a string');
    const url = new URL(raw);
    assert.ok(url.origin === origin && !url.username && !url.password && !url.search && !url.hash && url.href === raw, 'URL outside approved scope');
    assert.ok(!url.pathname.includes('//') && !url.pathname.includes('%') && url.pathname.endsWith('/'), 'URL must be canonical');
  }
  return { host: config.host, key, keyLocation: `${origin}/${key}.txt`, urlList: config.urlList };
}

function attr(tag, name) {
  return new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
}

export async function verifyPublic(payload, fetchImpl = fetch) {
  const options = () => ({ redirect: 'error', signal: AbortSignal.timeout(20000) });
  const key = await fetchImpl(payload.keyLocation, options());
  assert.equal(key.status, 200, 'Publish the verification file before submitting');
  assert.equal((await key.text()).trim(), payload.key, 'Public key verification failed');
  // Verify the published pages. There are deliberately no retries or background jobs.
  for (const url of payload.urlList) {
    const page = await fetchImpl(url, options());
    assert.equal(page.status, 200, `Page is not available: ${url}`);
    assert.match(page.headers.get('content-type') || '', /text\/html/i, `Not HTML: ${url}`);
    assert.doesNotMatch(page.headers.get('x-robots-tag') || '', /noindex|\bnone\b/i, `Blocked URL: ${url}`);
    const html = await page.text();
    const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(tag => attr(tag, 'rel')?.toLowerCase() === 'canonical');
    assert.equal(canonical.length, 1, `Ambiguous canonical: ${url}`);
    assert.equal(attr(canonical[0], 'href'), url, `Canonical differs: ${url}`);
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
      if (['robots', 'googlebot', 'bingbot', 'yandex'].includes(attr(tag, 'name')?.toLowerCase())) {
        assert.doesNotMatch(attr(tag, 'content') || '', /noindex|\bnone\b/i, `Blocked URL: ${url}`);
      }
    }
  }
}

export async function runSubmission({ payload, submit = false, receiptPath, fetchImpl = fetch }) {
  const fingerprint = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  if (!submit) return { status: 'dry_run', urls: payload.urlList.length, requests: 0, fingerprint };
  assert.ok(receiptPath, 'A local receipt path is required');
  try {
    const old = JSON.parse(await readFile(receiptPath, 'utf8'));
    assert.equal(old.fingerprint, fingerprint, 'Receipt belongs to another submission');
    if (['received', 'key_validation_pending'].includes(old.status)) return { ...old, skipped: true };
    throw new Error('An earlier attempt has an uncertain or rejected result. Review its receipt; no automatic retry.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await verifyPublic(payload, fetchImpl);
  await mkdir(dirname(receiptPath), { recursive: true, mode: 0o700 });
  // Exclusive creation claims this attempt before POST, including concurrent invocations.
  const receipt = { fingerprint, urls: payload.urlList.length, endpoint, attemptedAt: new Date().toISOString(), status: 'pending', httpStatus: null };
  await writeFile(receiptPath, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(20000),
    });
    receipt.httpStatus = response.status;
    receipt.status = response.status === 200 ? 'received' : response.status === 202 ? 'key_validation_pending' : 'rejected';
    await writeFile(receiptPath, JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    assert.ok([200, 202].includes(response.status), `IndexNow rejected the request: HTTP ${response.status}`);
    return receipt;
  } catch (error) {
    // Keep an ambiguous attempt on disk so a timeout cannot cause a duplicate POST.
    if (receipt.status === 'pending') {
      receipt.status = 'unknown';
      await writeFile(receiptPath, JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    }
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    assert.ok(args.every(a => a === '--submit'), 'Only --submit is supported; default is offline dry run');
    const config = JSON.parse(await readFile(resolve(root, 'ops/seo/indexnow-20261204.json'), 'utf8'));
    const payload = makePayload(config, await readFile(resolve(root, config.keyFile), 'utf8'));
    const receiptPath = resolve(root, 'work/indexnow/20261204-receipt.json');
    console.log(JSON.stringify(await runSubmission({ payload, submit: args.includes('--submit'), receiptPath })));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
