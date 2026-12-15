import type { Group, Member } from './model';

export interface AuthUser { id: string; email: string; nickname: string; createdAt: string }
export interface AuthSession { accessToken: string; tokenType: 'bearer'; expiresAt: string; user: AuthUser }
export interface Invite { memberId: string; groupId: string; groupName: string; inviterName: string | null; memberCount: number }

export function validSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<AuthSession>;
  return typeof s.accessToken === 'string' && !!s.accessToken && s.tokenType === 'bearer'
    && typeof s.expiresAt === 'string' && Number.isFinite(Date.parse(s.expiresAt))
    && !!s.user && typeof s.user.id === 'string' && !!s.user.id
    && typeof s.user.email === 'string' && typeof s.user.nickname === 'string' && typeof s.user.createdAt === 'string';
}

export function emailError(value: string) {
  return value.trim().length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim()) ? '이메일 형식을 확인해 주세요.' : null;
}
export function passwordError(value: string, confirmation?: string) {
  if (value.length < 8 || value.length > 128) return '비밀번호는 8~128자로 입력해 주세요.';
  return confirmation !== undefined && confirmation !== value ? '비밀번호가 서로 달라요.' : null;
}
export function joinedMembers(group: Group) { return group.members.filter(member => member.status !== 'invited'); }
export function canEditMember(member: Member, userId?: string) {
  return member.status !== 'invited' && (!member.userId || member.userId === userId);
}
export function canRemoveMember(group: Group, member: Member, userId?: string) {
  if (member.userId === group.ownerId) return false;
  return !!userId && (!member.userId || group.ownerId === userId || member.userId === userId);
}
