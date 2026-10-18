import test from 'node:test';
import assert from 'node:assert/strict';
import {startWorker} from '../src/engine.mjs';
import {startFixtures} from './fixtures.mjs';

// Each case gets a fresh native Page: one retention guard must not mask another.
test('text replacement preserves independent DOM retention paths in the release engine', async t => {
  const fixture = await startFixtures();
  const worker = await startWorker();
  t.after(async () => { await worker.stop(); await fixture.close(); });
  const cases = {
    identity: () => {
      const old = target.firstChild, clone = old.cloneNode();
      churn();
      return old.data === 'original retained text' && clone.data === old.data && old.parentNode === null && old !== target.firstChild;
    },
    observer: () => {
      const observer = new MutationObserver(() => {});
      observer.observe(target, {childList: true});
      churn();
      const records = observer.takeRecords(); observer.disconnect();
      return records.length === 2000 && records[0].removedNodes[0].data === 'original retained text' &&
        records[0].addedNodes[0].data === 'replacement-0' && records[1999].addedNodes[0] === target.firstChild;
    },
    xpathSnapshot: () => {
      const saved = document.evaluate('./text()', target, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      churn();
      return saved.snapshotLength === 1 && saved.snapshotItem(0).data === 'original retained text';
    },
    compiledXPathSnapshot: () => {
      const expression = document.createExpression('./text()', null);
      const saved = expression.evaluate(target, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      churn();
      return saved.snapshotItem(0).data === 'original retained text';
    },
    xpathString: () => {
      const saved = document.evaluate('string(./text())', target, null, XPathResult.STRING_TYPE, null);
      churn();
      return saved.stringValue === 'original retained text';
    },
    rangeOffsets: () => {
      const saved = document.createRange(); saved.selectNodeContents(target);
      churn();
      return saved.startContainer === target && saved.endContainer === target && saved.startOffset === 0 && saved.endOffset === 0;
    },
    staticRange: () => {
      const saved = new StaticRange({startContainer: target.firstChild, startOffset: 0, endContainer: target.firstChild, endOffset: 3});
      churn();
      return saved.startContainer.data === 'original retained text' && saved.startContainer.parentNode === null;
    },
    walker: () => {
      const saved = document.createTreeWalker(target, NodeFilter.SHOW_TEXT); saved.nextNode();
      churn();
      return saved.currentNode.data === 'original retained text';
    },
    liveChildNodes: () => {
      const children = target.childNodes, iterator = children.values();
      churn();
      return children.length === 1 && children[0] === target.firstChild && iterator.next().value === target.firstChild;
    },
  };
  for (const [name, scenario] of Object.entries(cases)) {
    await t.test(name, async () => {
      const page = await worker.browser.newPage();
      try {
        await page.goto(fixture.origin + '/page');
        await page.evaluate(() => {
          globalThis.target = document.createElement('div'); document.body.appendChild(target);
          target.textContent = 'original retained text';
          globalThis.churn = () => { for (let i = 0; i < 2000; i++) target.textContent = 'replacement-' + i; };
        });
        assert.equal(await page.evaluate(scenario), true);
      } finally { await page.close(); }
    });
  }
  await t.test('CDP XPath search retains text before node IDs are requested', async () => {
    const page = await worker.browser.newPage();
    try {
      await page.goto(fixture.origin + '/page');
      await page.evaluate(() => {
        globalThis.target = document.createElement('div'); target.id = 'retention-target';
        document.body.appendChild(target); target.textContent = 'original retained text';
      });
      const cdp = await page.createCDPSession();
      const {searchId, resultCount} = await cdp.send('DOM.performSearch', {query: "//div[@id='retention-target']/text()"});
      assert.equal(resultCount, 1);
      await page.evaluate(() => { for (let i = 0; i < 2000; i++) target.textContent = 'replacement-' + i; });
      const {nodeIds} = await cdp.send('DOM.getSearchResults', {searchId, fromIndex: 0, toIndex: 1});
      const {node} = await cdp.send('DOM.describeNode', {nodeId: nodeIds[0]});
      assert.equal(node.nodeValue, 'original retained text');
      await cdp.send('DOM.discardSearchResults', {searchId});
      await cdp.detach();
    } finally { await page.close(); }
  });

});

test('response, request and iterator headers survive their original owners', async t => {
  const fixture = await startFixtures(), worker = await startWorker();
  t.after(async () => { await worker.stop(); await fixture.close(); });
  const page = await worker.browser.newPage();
  await page.goto(fixture.origin + '/page');
  await page.evaluate(() => {
    globalThis.savedResponseHeaders = new Response('body', {headers: {'x-kept': 'response value'}}).headers;
    globalThis.savedRequestHeaders = new Request(location.href, {headers: {'x-kept': 'request value'}}).headers;
    globalThis.savedCloneHeaders = new Response('body', {headers: {'x-kept': 'clone value'}}).clone().headers;
    globalThis.savedIterator = new Headers({'x-kept': 'iterator value'}).entries();
    for (let i = 0; i < 5000; i++) new Response('ephemeral', {headers: {'x-churn': String(i)}}).headers;
  });
  assert.deepEqual(await page.evaluate(() => [savedResponseHeaders.get('x-kept'), savedRequestHeaders.get('x-kept'), savedCloneHeaders.get('x-kept'), savedIterator.next().value]),
    ['response value', 'request value', 'clone value', ['x-kept', 'iterator value']]);
  await page.close();
});
