import assert from 'node:assert/strict';
import test from 'node:test';
import { cafes, campusPlaces, matchesPlace } from '../src/data/cafes';
import { createApi } from '../src/data/api';
import { PLACES } from '../src/data/seed';

test('campus directory retains campus locations and replaces only the placeholder', () => {
  const list = campusPlaces([...PLACES, { ...cafes[0]!, id: 'cafe' }]);
  assert.deepEqual(list, PLACES);
  assert.equal(list.filter(p => p.category === '카페').length, 6);
  assert(list.some(p => p.id === 'jiphyeon' && p.reservable));
  assert.equal(new Set(list.map(p => p.id)).size, list.length);
  assert(!list.some(p => p.id === 'cafe'));
});

test('cafe details do not request nonexistent backend ids or invent capacity', async () => {
  const api = createApi('https://example.invalid');
  for (const p of cafes) {
    assert.deepEqual(await api.place(p.id), p);
    assert(!p.reservable && p.capacity === undefined);
    assert(p.location.startsWith('서울 노원구 '));
  }
  await assert.rejects(api.place('cafe'), /카페 목록/);
});

test('search distinguishes station, campus and back gate by address or name', () => {
  const ids = (term: string) => cafes.filter(p => matchesPlace(p, term)).map(p => p.id);
  assert.deepEqual(ids('광운대역'), ['cafe-mega-station']);
  assert.deepEqual(ids('광운로7길 2'), ['cafe-mega-kw']);
  assert.deepEqual(ids('광운대 후문'), ['cafe-ten-back']);
  assert.deepEqual(ids('mgc'), ['cafe-mega-kw', 'cafe-mega-station']);
});
