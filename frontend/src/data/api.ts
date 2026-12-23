import type { Day, Group, Member, Place, SlotKey } from '../domain/model';
import type { AuthSession, AuthUser, Invite } from '../domain/auth';
import { cafes, campusPlaces, placeInfo } from './cafes';
import { authRuntime } from './authRuntime';

export interface AvailabilityBlock {
  key: SlotKey;
  day: Day;
  period: number;
  periodLabel: string;
  count: number;
  total: number;
  level: 'full' | 'partial' | 'none';
  availableMemberIds: string[];
  unavailableMemberIds: string[];
}

export interface AvailabilityResponse {
  groupId: string;
  total: number;
  fullCount: number;
  blocks: AvailabilityBlock[];
}

export interface ApiRoom {
  id: string;
  placeId: string;
  fullName: string;
  name: string;
  capacity: number;
  hasOutlet: boolean;
  noiseLevel: 'quiet' | 'normal';
  laptopSpace: boolean;
}

export interface RoomAvailability {
  roomId: string;
  roomName: string;
  capacity: number;
  fitsGroup: boolean | null;
  slots: { hour: number; label: string; state: 'past' | 'occupied' | 'available'; selectable: boolean }[];
}

export interface Conditions {
  capacity: number | null;
  noiseLevel: 'quiet' | 'normal' | '무관' | null;
  needsOutlet: boolean | null;
  needsLaptopSpace: boolean | null;
  roomType: 'study_room' | 'reading_room' | '무관' | null;
  timePreference: string | null;
  clarifyingQuestion: string | null;
}

export interface ConditionsResponse {
  type: 'question' | 'conditions';
  conditions: Conditions;
  question: string | null;
}

export interface Candidate {
  candidateId: string;
  room: ApiRoom;
  date: string;
  hour: number;
  label: string;
  score: number;
  status: 'green' | 'orange';
  availableMemberIds: string[];
  unavailableMemberIds: string[];
  conditionsMet: string[];
  conflicts: string[];
  reason: string | null;
}

export interface RecommendationResponse {
  candidates: Candidate[];
  excludedRooms: { roomId: string; roomName: string; reasons: string[] }[];
  excludedWindows: Record<string, number>;
  reasonsSource: 'ai' | 'partial' | 'fallback' | 'none';
  timePreferenceApplied: boolean;
}

export interface Assignment {
  id: number;
  title: string | null;
  finalDeadline: string | null;
  deadlineSource: 'user' | 'ai' | null;
  deadlineStatus: 'ok' | 'missing' | 'past';
  deliverableType: string;
  milestones: { name: string; date: string | null }[];
  stages: {
    position: number;
    name: string;
    purpose: string;
    priority: 'must' | 'optional';
    windowStart: string | null;
    windowEnd: string | null;
    anchoredTo: string | null;
    dropped: boolean;
  }[];
}

export interface GoogleCalendarEvent {
  kind: 'meeting' | 'reservation';
  location: string;
  start: string;
  end: string;
}

export interface GoogleCalendarRequest {
  id: string;
  authorizationUrl: string;
}

export interface GoogleCalendarResult {
  status: 'pending' | 'processing' | 'saved' | 'cancelled' | 'failed' | 'expired';
  eventUrl: string | null;
  message: string | null;
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '요청을 처리하지 못했어요.';
}

function detailMessage(payload: unknown): string | undefined {
  if (typeof payload !== 'object' || !payload || !('detail' in payload)) return;
  if (typeof payload.detail === 'string') return payload.detail;
  if (Array.isArray(payload.detail)) return '입력한 값과 날짜 범위를 확인해 주세요.';
}

type RequestOptions = { method?: string; body?: object; signal?: AbortSignal; publicAuth?: boolean };
type MemberInput = { name?: string; busy?: SlotKey[] };
const segment = encodeURIComponent;

export function createApi(baseUrl: string, auth?: { getToken: () => string | null; unauthorized?: (token: string) => void }) {
  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (!/^https?:\/\//i.test(baseUrl)) throw new ApiError('EXPO_PUBLIC_API_URL에 http 또는 https 서버 주소를 설정해 주세요.');
    const controller = new AbortController();
    const token = options.publicAuth ? null : auth?.getToken();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort, { once: true });
    if (options.signal?.aborted) abort();
    const directoryRequest = /^\/(places|rooms)(?:\/|$)/.test(path);
    const timeout = setTimeout(abort, path.endsWith('/conditions') || options.method === 'POST' && /\/(recommendations|assignments)$/.test(path) ? 110_000 : directoryRequest ? 35_000 : 15_000);
    try {
      const response = await fetch(baseUrl.replace(/\/+$/, '') + '/api' + path, {
        method: options.method ?? 'GET',
        headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
      if (response.status === 204) return undefined as T;
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401 && token) auth?.unauthorized?.(token);
        throw new ApiError(detailMessage(payload) ?? `서버 요청에 실패했어요. (HTTP ${response.status})`, response.status);
      }
      if (payload === null) throw new ApiError('서버 응답 형식을 읽을 수 없어요.');
      return payload as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (options.signal?.aborted) throw error;
      if (controller.signal.aborted) throw new ApiError('응답 시간이 길어 요청을 종료했어요. 결과를 확인한 뒤 다시 시도해 주세요.');
      throw new ApiError('TeamPlus 서버에 연결할 수 없어요. 서버 실행 상태와 네트워크를 확인해 주세요.');
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener('abort', abort);
    }
  }

  const group = (id: string) => '/groups/' + segment(id);
  const member = (groupId: string, id: string) => group(groupId) + '/members/' + segment(id);
  const assignment = (groupId: string, id: number) => group(groupId) + '/assignments/' + id;
  return {
    checkEmail: (email: string) => request<{ email: string; exists: boolean }>('/auth/check-email', { method: 'POST', body: { email }, publicAuth: true }),
    signup: (email: string, password: string, passwordConfirm: string, nickname: string) => request<AuthSession>('/auth/signup', { method: 'POST', body: { email, password, passwordConfirm, nickname }, publicAuth: true }),
    login: (email: string, password: string) => request<AuthSession>('/auth/login', { method: 'POST', body: { email, password }, publicAuth: true }),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
    me: () => request<AuthUser>('/auth/me'),
    updateMe: (nickname: string) => request<AuthUser>('/auth/me', { method: 'PATCH', body: { nickname } }),
    requestPasswordReset: (email: string) => request<{ message: string }>('/auth/password-reset/request', { method: 'POST', body: { email }, publicAuth: true }),
    confirmPasswordReset: (email: string, code: string, newPassword: string, newPasswordConfirm: string) => request<AuthSession>('/auth/password-reset/confirm', { method: 'POST', body: { email, code, newPassword, newPasswordConfirm }, publicAuth: true }),
    invites: (signal?: AbortSignal) => request<Invite[]>('/invites', { signal }),
    invite: (id: string, email: string) => request<Member>(group(id) + '/invites', { method: 'POST', body: { email } }),
    acceptInvite: (memberId: string) => request<Group>('/invites/' + segment(memberId) + '/accept', { method: 'POST' }),
    declineInvite: (memberId: string) => request<void>('/invites/' + segment(memberId) + '/decline', { method: 'POST' }),
    groups: (signal?: AbortSignal) => request<Group[]>('/groups', { signal }),
    group: (id: string, signal?: AbortSignal) => request<Group>(group(id), { signal }),
    createGroup: (name: string, memberNames: readonly string[]) => request<Group>('/groups', { method: 'POST', body: { name, memberNames } }),
    renameGroup: (id: string, name: string) => request<Group>(group(id), { method: 'PATCH', body: { name } }),
    deleteGroup: (id: string) => request<void>(group(id), { method: 'DELETE' }),
    addMember: (id: string, name: string) => request<Member>(group(id) + '/members', { method: 'POST', body: { name } }),
    updateMember: (groupId: string, id: string, body: MemberInput) => request<Member>(member(groupId, id), { method: 'PATCH', body }),
    deleteMember: (groupId: string, id: string) => request<void>(member(groupId, id), { method: 'DELETE' }),
    availability: (id: string, signal?: AbortSignal) => request<AvailabilityResponse>(group(id) + '/availability', { signal }),
    places: (signal?: AbortSignal) => request<Place[]>('/places', { signal }).then(campusPlaces),
    place: (id: string, signal?: AbortSignal) => {
      const cafe = cafes.find(item => item.id === id);
      if (cafe) return Promise.resolve(cafe);
      if (id === 'cafe') return Promise.reject(new ApiError('카페 목록에서 매장을 다시 선택해 주세요.'));
      return request<Place>('/places/' + segment(id), { signal }).then(placeInfo);
    },
    rooms: (signal?: AbortSignal) => request<ApiRoom[]>('/rooms', { signal }),
    beginGoogleCalendarSave: (event: GoogleCalendarEvent) =>
      request<GoogleCalendarRequest>('/calendar/google', { method: 'POST', body: event }),
    googleCalendarSaveStatus: (id: string, signal?: AbortSignal) =>
      request<GoogleCalendarResult>('/calendar/google/' + segment(id), { signal }),
    roomAvailability: (date: string, groupId?: string, signal?: AbortSignal) => {
      const query = new URLSearchParams({ date });
      if (groupId) query.set('groupId', groupId);
      return request<RoomAvailability[]>('/rooms/availability?' + query.toString(), { signal });
    },
    conditions: (id: string, text: string) => request<ConditionsResponse>(group(id) + '/conditions', { method: 'POST', body: { text } }),
    recommendations: (id: string, conditions: Conditions, dateFrom: string, dateTo: string) =>
      request<RecommendationResponse>(group(id) + '/recommendations', { method: 'POST', body: { conditions, dateFrom, dateTo } }),
    assignments: (id: string, signal?: AbortSignal) => request<Assignment[]>(group(id) + '/assignments', { signal }),
    assignment: (groupId: string, id: number, signal?: AbortSignal) => request<Assignment>(assignment(groupId, id), { signal }),
    createAssignment: (id: string, title: string, noticeText: string) =>
      request<Assignment>(group(id) + '/assignments', { method: 'POST', body: { title: title || null, noticeText } }),
    updateDeadline: (groupId: string, id: number, finalDeadline: string) =>
      request<Assignment>(assignment(groupId, id) + '/deadline', { method: 'PUT', body: { finalDeadline } }),
  };
}

export const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
export const api = apiUrl ? createApi(apiUrl, authRuntime) : null;
export const liveRooms = !!api && process.env.EXPO_PUBLIC_LIVE_ROOMS === '1';
export const usesTestAi = !!api && process.env.EXPO_PUBLIC_TEST_AI === '1';
export const usesGoogleCalendarSave = !!api && process.env.EXPO_PUBLIC_GOOGLE_CALENDAR_SAVE === '1';
