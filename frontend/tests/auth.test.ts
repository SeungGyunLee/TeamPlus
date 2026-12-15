import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AuthRuntime } from '../src/data/authRuntime';
import { ApiError, createApi } from '../src/data/api';
import { SecureStorage, SessionRepository } from '../src/data/sessionRepository';
import { AuthSession, canEditMember, canRemoveMember, emailError, joinedMembers, passwordError } from '../src/domain/auth';
import { recommendationRangeError } from '../src/domain/apiDates';
import type { Group } from '../src/domain/model';

const session: AuthSession = { accessToken: 'fixture-only-token', tokenType: 'bearer', expiresAt: '2035-01-01T00:00:00Z',
  user: { id: 'a', email: 'a@example.test', nickname: '건우', createdAt: '2026-11-01T00:00:00Z' } };
function storage() {
  const values = new Map<string, string>();
  const adapter: SecureStorage = {
    async getItemAsync(key) { return values.get(key) ?? null; },
    async setItemAsync(key, value) { values.set(key, value); },
    async deleteItemAsync(key) { values.delete(key); },
  };
  return { values, adapter };
}

test('secure sessions restore after restart, separate API servers, and clear on expiry', async () => {
  const { values, adapter } = storage();
  const a = new SessionRepository(adapter, 'https://one.test/');
  const b = new SessionRepository(adapter, 'https://two.test');
  await a.write(session);
  assert.deepEqual(await new SessionRepository(adapter, 'https://one.test').read(0), session);
  assert.equal(await b.read(0), null);
  assert.match(a.key, /^[a-zA-Z0-9._-]+$/);
  assert.equal(await a.read(Date.parse('2036-01-01')), null);
  await a.clear();
  assert.equal(values.has(a.key), false);
});
test('logout queued after a slow secure write cannot resurrect a session', async () => {
  const { adapter, values } = storage();
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  const repo = new SessionRepository({ ...adapter, async setItemAsync(key, value) { await wait; values.set(key, value); } }, 'https://one.test');
  const write = repo.write(session);
  const clear = repo.clear();
  release();
  await Promise.all([write, clear]);
  assert.equal(await repo.read(0), null);
});
test('storage failure is surfaced, later writes recover, and corrupt secrets never enter errors', async () => {
  const { adapter, values } = storage();
  let fail = true;
  const repo = new SessionRepository({ ...adapter, async setItemAsync(key, value) { if (fail) throw Error('unavailable'); values.set(key, value); } }, 'https://one.test');
  await assert.rejects(repo.write(session));
  fail = false;
  await repo.write(session);
  assert.deepEqual(await repo.read(0), session);
  values.set(repo.key, '{private-secret');
  await assert.rejects(repo.read(0), error => error instanceof Error && !error.message.includes('private-secret'));
  assert.equal(values.get(repo.key), '{private-secret');
});
test('a stale request cannot invalidate a newer token', () => {
  const runtime = new AuthRuntime();
  const events: string[] = [];
  const unsubscribe = runtime.subscribe(token => events.push(token));
  runtime.setToken('old'); runtime.setToken('new'); runtime.unauthorized('old');
  assert.equal(runtime.getToken(), 'new'); assert.deepEqual(events, []);
  runtime.unauthorized('new'); assert.equal(runtime.getToken(), null); assert.deepEqual(events, ['new']);
  unsubscribe(); runtime.setToken('third'); runtime.unauthorized('third'); assert.deepEqual(events, ['new']);
});
test('API snapshots tokens, omits them from public authentication, and only invalidates authenticated 401', async () => {
  const originalFetch = globalThis.fetch;
  const runtime = new AuthRuntime();
  runtime.setToken('first');
  const api = createApi('https://fixture.test', runtime);
  const requests: { url: string; authorization: string | null }[] = [];
  let resolveRequest!: (value: Response) => void;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, authorization: new Headers(init?.headers).get('Authorization') });
    if (url.endsWith('/auth/login')) return new Response('{"detail":"로그인 실패"}', { status: 401 });
    return new Promise<Response>(resolve => { resolveRequest = resolve; });
  };
  try {
    await assert.rejects(api.login('a@example.test', 'invalid-fixture-password'), (error: unknown) => error instanceof ApiError && error.status === 401);
    assert.equal(runtime.getToken(), 'first'); assert.equal(requests[0]!.authorization, null);
    const pending = api.groups();
    runtime.setToken('second'); resolveRequest(new Response('{"detail":"만료"}', { status: 401 }));
    await assert.rejects(pending);
    assert.equal(requests[1]!.authorization, 'Bearer first'); assert.equal(runtime.getToken(), 'second');
  } finally { globalThis.fetch = originalFetch; }
});
test('pending members are excluded and ownership never permits editing another account timetable', () => {
  const group: Group = { id: 'g', name: '모임', ownerId: 'a', inviteCode: null, updatedAt: '', members: [
    { id: 'owner', userId: 'a', name: '건우', busy: [], status: 'joined' },
    { id: 'other', userId: 'b', name: '승균', busy: [], status: 'joined' },
    { id: 'pending', name: '초대', busy: [], status: 'invited', userId: null },
    { id: 'guest', name: '휘서', busy: [] },
  ] };
  assert.equal(joinedMembers(group).length, 3);
  assert.equal(canEditMember(group.members[0]!, 'a'), true);
  assert.equal(canEditMember(group.members[1]!, 'a'), false);
  assert.equal(canEditMember(group.members[2]!, 'a'), false);
  assert.equal(canEditMember(group.members[3]!, 'b'), true);
  assert.equal(canRemoveMember(group, group.members[0]!, 'a'), false);
  assert.equal(canRemoveMember(group, group.members[1]!, 'a'), true);
  assert.equal(canRemoveMember(group, group.members[1]!, 'c'), false);
});
test('seven-day recommendations accept overlapping assignment windows and reject disjoint dates', () => {
  const now = new Date('2026-11-28T15:05:00Z');
  assert.equal(recommendationRangeError('2026-11-29', '2026-12-05', now), null);
  assert.equal(recommendationRangeError('2026-11-28', '2026-12-10', now), null);
  assert.ok(recommendationRangeError('2026-12-06', '2026-12-07', now));
  assert.ok(recommendationRangeError('2026-11-01', '2026-11-28', now));
  assert.ok(recommendationRangeError('2026-11-30', '2026-11-29', now));
  assert.ok(recommendationRangeError('2026-02-30', '2026-12-01', now));
});
test('credential validation rejects malformed email, length boundaries and mismatched confirmation', () => {
  assert.equal(emailError(' person@example.test '), null);
  assert.ok(emailError('person@bad')); assert.ok(emailError('a b@example.test'));
  assert.ok(passwordError('short')); assert.ok(passwordError('x'.repeat(129)));
  assert.ok(passwordError('fixture-password', 'different'));
  assert.equal(passwordError('fixture-password', 'fixture-password'), null);
});
