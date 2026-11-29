// Request snapshots prevent an old request's 401 from clearing a newer login.
export class AuthRuntime {
  private token: string | null = null;
  private listeners = new Set<(token: string) => void>();
  getToken = () => this.token;
  setToken(token: string | null) { this.token = token; }
  unauthorized = (token: string) => {
    if (token !== this.token) return;
    this.token = null;
    this.listeners.forEach(listener => listener(token));
  };
  subscribe(listener: (token: string) => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
}
export const authRuntime = new AuthRuntime();
