import assert from 'node:assert/strict';
import { ApiError, createApi } from '../src/data/api';
import { AuthRuntime } from '../src/data/authRuntime';
import { calendarTimes, isIsoDate, kstDateAt, recommendationRangeError } from '../src/domain/apiDates';

export function loopbackUrl(value: string) {
  const url = new URL(value);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('자동 통합 검사는 로컬 fixture 서버에서만 실행할 수 있습니다.');
  }
  return url.origin;
}
async function run() {
  // Reject production destinations before the first account or API request.
  const base = loopbackUrl(process.env.TEAMPLUS_TEST_URL ?? 'http://127.0.0.1:8000');
  const missingAiBase = loopbackUrl(process.env.TEAMPLUS_NO_AI_URL ?? 'http://127.0.0.1:8001');
  const runtime = new AuthRuntime();
  const server = createApi(base, runtime);
  const otherRuntime = new AuthRuntime();
  const other = createApi(base, otherRuntime);
  const tag = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  const email = 'owner-' + tag + '@example.test';
  const guestEmail = 'guest-' + tag + '@example.test';
  const password = 'Fixture-only-' + tag;
  const denied = (status: number) => (error: unknown) => error instanceof ApiError && error.status === status;
  await assert.rejects(server.groups(), denied(401));
  assert.equal((await server.checkEmail(email)).exists, false);
  const signed = await server.signup(email, password, password, '건우');
  runtime.setToken(signed.accessToken);
  assert.equal((await server.checkEmail(email)).exists, true);
  assert.equal((await server.me()).id, signed.user.id);
  await assert.rejects(server.signup(email, password, password, '중복'), denied(409));
  await assert.rejects(server.login(email, 'incorrect-fixture-password'), denied(401));
  assert.equal(runtime.getToken(), signed.accessToken);
  const guest = await other.signup(guestEmail, password, password, '승균');
  otherRuntime.setToken(guest.accessToken);
  const group = await server.createGroup('프론트 API 검증', []);
  try {
    assert.equal(group.members.length, 1);
    assert.equal(group.members[0]!.userId, signed.user.id);
    await server.addMember(group.id, '이름 팀원');
    assert.ok((await server.groups()).some(item => item.id === group.id));
    await server.renameGroup(group.id, 'API 검증 모임');
    const member = await server.addMember(group.id, '검증 팀원');
    await server.updateMember(group.id, member.id, { name: '수정 팀원', busy: ['0-0'] });
    const saved = (await server.group(group.id)).members.find(item => item.id === member.id);
    assert.equal(saved?.name, '수정 팀원'); assert.deepEqual(saved?.busy, ['0-0']);
    const availability = await server.availability(group.id);
    assert.equal(availability.blocks.length, 30); assert.equal(availability.fullCount, 29);
    assert.deepEqual(availability.blocks.find(slot => slot.key === '0-0')?.unavailableMemberIds, [member.id]);
    const invited = await server.invite(group.id, guestEmail);
    assert.equal(invited.status, 'invited');
    assert.equal((await server.availability(group.id)).total, 3);
    await assert.rejects(other.group(group.id), denied(404));
    const incoming = (await other.invites()).find(item => item.memberId === invited.id)!;
    assert.equal(incoming.memberCount, 3); assert.equal(incoming.groupName, 'API 검증 모임');
    const accepted = await other.acceptInvite(invited.id);
    assert.equal(accepted.members.filter(item => item.status === 'joined').length, 4);
    await assert.rejects(server.updateMember(group.id, invited.id, { busy: ['0-0'] }), denied(403));
    await assert.rejects(other.deleteGroup(group.id), denied(403));
    await assert.rejects(server.deleteMember(group.id, group.members[0]!.id), denied(400));
    await server.deleteMember(group.id, member.id);
    assert.equal((await server.availability(group.id)).total, 3);
    const secondGroup = await server.createGroup('초대 거절 검증', []);
    try {
      const pending = await server.invite(secondGroup.id, guestEmail);
      await other.declineInvite(pending.id);
      assert.ok(!(await other.invites()).some(item => item.memberId === pending.id));
    } finally { await server.deleteGroup(secondGroup.id); }
    await server.updateMe('건우 수정');
    assert.equal((await server.group(group.id)).members.find(item => item.userId === signed.user.id)?.name, '건우 수정');
    const places = await server.places();
    const rooms = await server.rooms();
    assert.deepEqual(rooms.map(item => item.id).sort(), ['J01','J02','J03','J04','J05','J06','J07','J08','J09','J12','J13']);
    assert.equal((await server.place(places.find(item => item.id === rooms[0]!.placeId)!.id)).id, rooms[0]!.placeId);
    const from = kstDateAt(1), to = kstDateAt(6);
    assert.ok((await server.roomAvailability(from, group.id)).every(room => room.slots.length === 10 && room.slots.every(slot => ['past','occupied','available'].includes(slot.state))));
    await assert.rejects(server.roomAvailability(kstDateAt(7)), denied(422));
    assert.equal((await server.conditions(group.id, '[확인 질문] 조용한 공간')).type, 'question');
    const response = await server.conditions(group.id, '[확인 질문] 조용한 공간\n답변: 3명');
    const recommendations = await server.recommendations(group.id, response.conditions, from, to);
    assert.ok(recommendations.candidates.length > 0);
    assert.ok(recommendations.candidates.every(item => item.score >= 0 && item.score <= 100 && item.reason));
    assert.deepEqual((await server.recommendations(group.id, { ...response.conditions, capacity: 100 }, from, to)).candidates, []);
    await assert.rejects(server.recommendations(group.id, response.conditions, to, from), denied(422));
    const clipped = await server.recommendations(group.id, response.conditions, kstDateAt(-2), kstDateAt(15));
    assert.ok(clipped.candidates.length > 0 && clipped.candidates.every(item => item.date >= kstDateAt() && item.date <= kstDateAt(6)));
    const assignment = await server.createAssignment(group.id, '발표 준비', '중간 점검 후 발표를 준비하세요.');
    assert.ok((await server.assignments(group.id)).some(item => item.id === assignment.id));
    assert.equal((await server.assignment(group.id, assignment.id)).stages.length, 3);
    const updated = await server.updateDeadline(group.id, assignment.id, kstDateAt(15));
    assert.equal(updated.deadlineSource, 'user'); assert.ok(updated.stages.some(stage => stage.windowStart && stage.windowEnd));
    console.log('PASS: authenticated CRUD, invited/joined counts, accept/decline, own/owner permissions, 11 rooms, 7-day clipping, recommendations, assignments');
  } finally { await server.deleteGroup(group.id); }
  await assert.rejects(server.group(group.id), denied(404));
  await server.requestPasswordReset(email);
  const mailbox = await fetch(base + '/__test__/reset-code?email=' + encodeURIComponent(email)).then(response => response.json()) as { code: string };
  assert.match(mailbox.code, /^\d{6}$/);
  await assert.rejects(server.confirmPasswordReset(email, 'invalid', password, password), denied(422));
  const reset = await server.confirmPasswordReset(email, mailbox.code, password + '-reset', password + '-reset');
  await assert.rejects(server.me(), denied(401));
  runtime.setToken(reset.accessToken);
  assert.equal((await server.me()).id, signed.user.id);
  await server.logout();
  await assert.rejects(server.me(), denied(401));
  const noAiRuntime = new AuthRuntime();
  const noAi = createApi(missingAiBase, noAiRuntime);
  const noAiSession = await noAi.signup(email, password, password, 'Claude 미설정');
  noAiRuntime.setToken(noAiSession.accessToken);
  const unavailable = await noAi.createGroup('Claude 미설정 검증', []);
  try { await assert.rejects(noAi.conditions(unavailable.id, '조용한 장소'), denied(503)); }
  finally { await noAi.deleteGroup(unavailable.id); await noAi.logout(); await other.logout(); }
  await assert.rejects(createApi('http://127.0.0.1:1').groups(), (error: unknown) => error instanceof ApiError && error.message.includes('서버에 연결할 수 없어요'));
  const now = new Date('2026-11-28T15:05:00Z');
  assert.equal(kstDateAt(0, now), '2026-11-29');
  assert.equal(recommendationRangeError(kstDateAt(0, now), kstDateAt(6, now), now), null);
  assert.ok(recommendationRangeError(kstDateAt(7, now), kstDateAt(8, now), now));
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(new Date(calendarTimes('2026-11-29', 18)!.start).toISOString(), '2026-11-29T09:00:00.000Z');
  console.log('PASS: reset code/confirmation, old token revocation, logout/401, delete/404, missing Claude/503, network, KST timestamps');
}
void run().catch(error => { console.error(error); process.exitCode = 1; });
