import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, apiUrl, errorMessage } from '../data/api';
import { authRuntime } from '../data/authRuntime';
import { SecureStorage, SessionRepository } from '../data/sessionRepository';
import { AuthSession, validSession } from '../domain/auth';

// Web previews keep tokens in memory; Android uses encrypted native storage.
const previewMemory = new Map<string, string>();
const previewStorage: SecureStorage = {
  async getItemAsync(key) { return previewMemory.get(key) ?? null; },
  async setItemAsync(key, value) { previewMemory.set(key, value); },
  async deleteItemAsync(key) { previewMemory.delete(key); },
};
const repository = new SessionRepository(Platform.OS === 'web' ? previewStorage : SecureStore, apiUrl ?? 'device');
type AuthContextValue = {
  session: AuthSession | null; ready: boolean; restoreError: string; notice: string;
  restore: () => Promise<void>; clearLocal: (notice?: string) => Promise<void>;
  authenticate: (request: () => Promise<AuthSession>) => Promise<void>;
  logout: () => Promise<void>; updateNickname: (nickname: string) => Promise<void>;
};
const Context = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(!api);
  const [restoreError, setRestoreError] = useState('');
  const [notice, setNotice] = useState('');
  const current = useRef<AuthSession | null>(null);
  const revision = useRef(0);
  const publish = useCallback((value: AuthSession | null) => {
    current.current = value;
    authRuntime.setToken(value?.accessToken ?? null);
    setSession(value);
  }, []);
  const clearLocal = useCallback(async (message = '') => {
    revision.current++;
    publish(null);
    setReady(true);
    setRestoreError('');
    setNotice(message);
    try { await repository.clear(); }
    catch { setNotice('이 기기의 로그인 정보 삭제를 완료하지 못했어요. 다시 시도해 주세요.'); }
  }, [publish]);
  const restore = useCallback(async () => {
    if (!api) return;
    const version = ++revision.current;
    setReady(false);
    setRestoreError('');
    try {
      const saved = await repository.read();
      if (version !== revision.current) return;
      if (!saved) {
        await repository.clear();
        if (version !== revision.current) return;
        publish(null); setReady(true); return;
      }
      current.current = saved;
      authRuntime.setToken(saved.accessToken);
      const user = await api.me();
      if (version !== revision.current) return;
      const refreshed = { ...saved, user };
      await repository.write(refreshed);
      if (version !== revision.current) return;
      publish(refreshed);
      setReady(true);
    } catch (error) {
      if (version === revision.current) setRestoreError(errorMessage(error));
    }
  }, [publish]);
  useEffect(() => {
    const unsubscribe = authRuntime.subscribe(token => {
      if (current.current?.accessToken === token) void clearLocal('로그인이 만료됐어요. 다시 로그인해 주세요.');
    });
    void restore();
    return () => { revision.current++; unsubscribe(); authRuntime.setToken(null); };
  }, [restore, clearLocal]);
  useEffect(() => {
    const checkExpiry = () => {
      if (current.current && Date.parse(current.current.expiresAt) <= Date.now()) void clearLocal('로그인이 만료됐어요. 다시 로그인해 주세요.');
    };
    const timer = setInterval(checkExpiry, 60_000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') checkExpiry(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [clearLocal]);
  async function authenticate(request: () => Promise<AuthSession>) {
    const version = ++revision.current;
    const value = await request();
    if (version !== revision.current) return;
    if (!validSession(value) || Date.parse(value.expiresAt) <= Date.now()) throw new Error('로그인 응답을 확인하지 못했어요. 다시 시도해 주세요.');
    try { await repository.write(value); }
    catch { throw new Error('로그인 정보를 안전하게 저장하지 못했어요. 다시 시도해 주세요.'); }
    if (version !== revision.current) return;
    publish(value);
    setNotice('');
    setRestoreError('');
    setReady(true);
  }
  async function logout() {
    const token = current.current?.accessToken;
    let message = '';
    try { if (token && api) await api.logout(); }
    catch { message = '이 기기에서 로그아웃했어요. 네트워크 문제로 서버의 로그인 종료는 확인하지 못했어요.'; }
    if (current.current?.accessToken === token) await clearLocal(message);
  }
  async function updateNickname(nickname: string) {
    const value = current.current;
    if (!value || !api) return;
    const user = await api.updateMe(nickname);
    if (current.current?.accessToken !== value.accessToken) return;
    const updated = { ...value, user };
    await repository.write(updated);
    if (current.current?.accessToken === value.accessToken) publish(updated);
  }
  return <Context.Provider value={{ session, ready, restoreError, notice, restore, clearLocal, authenticate, logout, updateNickname }}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider가 필요합니다.');
  return value;
}
