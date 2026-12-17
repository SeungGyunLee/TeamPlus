import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchLibrary } from '../src/domain/library';

const pkg = 'idoit.slpck.kwangwoon';
const market = 'market://details?id=' + pkg;
const web = 'https://play.google.com/store/apps/details?id=' + pkg;
const missing = () => { throw new Error('not installed'); };

test('Android opens the installed library directly', async () => {
  const calls: string[] = [];
  await launchLibrary(true, id => calls.push(id), async url => calls.push(url));
  assert.deepEqual(calls, [pkg]);
});

test('missing library opens its Google Play listing without another tap', async () => {
  const calls: string[] = [];
  await launchLibrary(true, missing, async url => calls.push(url));
  assert.deepEqual(calls, [market]);
});

test('Android without Play Store falls back to the same listing on the web', async () => {
  const calls: string[] = [];
  await launchLibrary(true, missing, async url => {
    calls.push(url);
    if (url === market) missing();
  });
  assert.deepEqual(calls, [market, web]);
});

test('missing browser propagates failure to the retry UI', async () => {
  await assert.rejects(launchLibrary(true, missing, async () => missing()), /not installed/);
});

test('other platforms use the university site only', async () => {
  const calls: string[] = [];
  await launchLibrary(false, id => calls.push(id), async url => calls.push(url));
  assert.deepEqual(calls, ['https://www.kw.ac.kr/ko/department/affiliated03.jsp']);
});
