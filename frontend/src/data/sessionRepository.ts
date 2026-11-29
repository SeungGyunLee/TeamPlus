import { AuthSession, validSession } from '../domain/auth';

export interface SecureStorage {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export class SessionRepository {
  private queue: Promise<unknown> = Promise.resolve();
  readonly key: string;
  readonly server: string;
  constructor(private storage: SecureStorage, server: string) {
    this.server = server.trim().replace(/\/+$/, '');
    // Injective encoding uses only characters accepted by SecureStore.
    this.key = 'kwmeet.session.v1.' + [...this.server].map(c => c.codePointAt(0)!.toString(16).padStart(6, '0')).join('');
  }
  private serialize<T>(action: () => Promise<T>) {
    const result = this.queue.then(action);
    this.queue = result.catch(() => {});
    return result;
  }
  async read(now = Date.now()): Promise<AuthSession | null> {
    await this.queue;
    const raw = await this.storage.getItemAsync(this.key);
    if (raw === null) return null;
    let saved;
    try { saved = JSON.parse(raw); } catch { throw new Error('저장된 로그인 정보를 읽지 못했어요. 이 기기에서 로그아웃한 뒤 다시 로그인해 주세요.'); }
    if (saved?.version !== 1 || saved.server !== this.server || !validSession(saved.session)) {
      throw new Error('저장된 로그인 정보가 올바르지 않아요. 이 기기에서 로그아웃한 뒤 다시 로그인해 주세요.');
    }
    if (Date.parse(saved.session.expiresAt) <= now) return null;
    return saved.session;
  }
  write(session: AuthSession) {
    if (!validSession(session)) return Promise.reject(new Error('로그인 응답을 확인하지 못했어요.'));
    return this.serialize(() => this.storage.setItemAsync(this.key, JSON.stringify({ version: 1, server: this.server, session })));
  }
  clear() { return this.serialize(() => this.storage.deleteItemAsync(this.key)); }
}
