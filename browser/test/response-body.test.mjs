import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {startWorker} from '../src/engine.mjs';

test('consumed fetched payloads preserve results, streams and response metadata after arena reuse', async t => {
  const value = 'x'.repeat(64 * 1024);
  const server = http.createServer((req, res) => {
    const kind = req.url.slice(1);
    const types = {json: 'application/json', formData: 'application/x-www-form-urlencoded'};
    res.setHeader('Content-Type', types[kind] || 'text/plain');
    res.setHeader('X-Kept', 'response metadata');
    if (kind === 'multipart') {
      res.setHeader('Content-Type', 'multipart/form-data; boundary=fixture-boundary');
      res.end('--fixture-boundary\r\nContent-Disposition: form-data; name="value"\r\n\r\n' + value +
        '\r\n--fixture-boundary\r\nContent-Disposition: form-data; name="file"; filename="fixture.txt"\r\nContent-Type: text/plain\r\n\r\n' + value + '\r\n--fixture-boundary--\r\n');
      return;
    }
    res.end(kind === 'json' ? JSON.stringify({value}) : kind === 'formData' ? 'value=' + value : kind === '' ? '<!doctype html><body>fixture' : kind === 'churn' ? 'y'.repeat(64 * 1024) : value);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let worker;
  t.after(async () => { await worker?.stop(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  worker = await startWorker();
  const page = await worker.browser.newPage();
  await page.goto(origin);
  await page.evaluate(() => { globalThis.keptConsumed = []; });
  for (const kind of ['text', 'json', 'arrayBuffer', 'bytes', 'blob', 'formData']) {
    for (const exposedStream of [false, true]) await t.test(kind + (exposedStream ? ' with preexisting body stream' : ''), async () => {
      const state = await page.evaluate(async ({kind, exposedStream}) => {
        const response = await fetch('/' + kind);
        const stream = exposedStream ? response.body : null;
        const result = await response[kind]();
        let cloneRejected = false, rereadRejected = false;
        try { response.clone(); } catch (e) { cloneRejected = e instanceof TypeError; }
        try { await response.text(); } catch (e) { rereadRejected = e instanceof TypeError; }
        keptConsumed.push({kind, response, result});
        return {used: response.bodyUsed, locked: response.body.locked, sameStream: !stream || stream === response.body,
          cloneRejected, rereadRejected, status: response.status, header: response.headers.get('x-kept'), path: new URL(response.url).pathname};
      }, {kind, exposedStream});
      assert.deepEqual(state, {used: true, locked: true, sameStream: true, cloneRejected: true, rereadRejected: true,
        status: 200, header: 'response metadata', path: '/' + kind});
    });
  }
  await t.test('retained conversion results survive reuse; invalid JSON remains consumed', async () => {
    assert.equal(await page.evaluate(async () => {
      for (let i = 0; i < 128; i++) await (await fetch('/churn')).text();
      for (const {kind, response, result} of keptConsumed) {
        let value;
        if (kind === 'json') value = result.value;
        else if (kind === 'formData') value = result.get('value');
        else if (kind === 'blob') value = await result.text();
        else if (kind === 'arrayBuffer' || kind === 'bytes') {
          const bytes = kind === 'arrayBuffer' ? new Uint8Array(result) : result;
          if (bytes.length !== 65536 || bytes[0] !== 120 || bytes[65535] !== 120) return false;
          continue;
        } else value = result;
        if (value !== 'x'.repeat(65536) || response.headers.get('x-kept') !== 'response metadata') return false;
      }
      const invalid = await fetch('/text');
      try { await invalid.json(); return false; } catch (e) { if (!(e instanceof SyntaxError)) return false; }
      return invalid.bodyUsed && invalid.body.locked && invalid.headers.get('x-kept') === 'response metadata';
    }), true);
  });
  await t.test('multipart serialization preserves fields, file bytes and metadata after arena reuse', async () => {
    assert.equal(await page.evaluate(async () => {
      const response = await fetch('/multipart');
      const form = await response.formData();
      // File-returning FormData.get is a pre-existing engine compatibility gap.
      // Exercise native file ownership through the supported multipart serializer.
      for (let i = 0; i < 128; i++) await (await fetch('/churn')).text();
      const serialized = await new Request(location.href, {method:'POST', body:form}).text();
      return response.bodyUsed && response.body.locked && response.headers.get('x-kept') === 'response metadata' &&
        form.get('value') === 'x'.repeat(65536) && serialized.includes('filename=\"fixture.txt\"') &&
        serialized.toLowerCase().includes('content-type: text/plain') && serialized.split('x'.repeat(65536)).length === 3;
    }), true);
  });

});
