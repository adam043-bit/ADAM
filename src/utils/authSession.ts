export interface MedicamUserSession {
  usuari: string;
  empresa: string;
  email?: string;
  rol?: string;
  loggedInAt: string;
}

export const MEDICAM_USER_KEY = 'medicam_user';
export const MEDICAM_EMPRESA_KEY = 'medicam_empresa';
export const MEDICAM_SESSION_KEY = 'medicam_auth_session';
export const AUTH_CHANGE_EVENT = 'medicam-auth-change';

export function saveAuthSession(session: MedicamUserSession): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(MEDICAM_USER_KEY, session.usuari);
  window.localStorage.setItem(MEDICAM_EMPRESA_KEY, session.empresa);
  window.localStorage.setItem(MEDICAM_SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getAuthSession(): MedicamUserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MEDICAM_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MedicamUserSession>;
      if (parsed && parsed.usuari) {
        return {
          usuari: String(parsed.usuari),
          empresa: String(parsed.empresa || ''),
          email: parsed.email ? String(parsed.email) : undefined,
          rol: parsed.rol ? String(parsed.rol) : undefined,
          loggedInAt: String(parsed.loggedInAt || ''),
        };
      }
    }
    const usuari = window.localStorage.getItem(MEDICAM_USER_KEY);
    const empresa = window.localStorage.getItem(MEDICAM_EMPRESA_KEY);
    if (usuari) {
      return {
        usuari,
        empresa: empresa || '',
        loggedInAt: '',
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(MEDICAM_USER_KEY);
  window.localStorage.removeItem(MEDICAM_EMPRESA_KEY);
  window.localStorage.removeItem(MEDICAM_SESSION_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}
