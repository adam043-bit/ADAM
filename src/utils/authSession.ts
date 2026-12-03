export type MedicamRole = 'administrador' | 'treballador' | 'client' | string;

export interface MedicamUserSession {
  usuari: string;
  nom: string;
  empresa: string;
  rol: MedicamRole;
}

export const MEDICAM_USER_KEY = 'medicam_user';
export const AUTH_CHANGE_EVENT = 'medicam-auth-change';

export function saveAuthSession(session: MedicamUserSession): void {
  if (typeof window === 'undefined') return;
  const payload: MedicamUserSession = {
    usuari: String(session.usuari || '').trim(),
    nom: String(session.nom || session.usuari || '').trim(),
    empresa: String(session.empresa || '').trim(),
    rol: String(session.rol || 'client').trim().toLowerCase(),
  };
  window.localStorage.setItem(MEDICAM_USER_KEY, JSON.stringify(payload));
  window.localStorage.removeItem('medicam_empresa');
  window.localStorage.removeItem('medicam_auth_session');
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getAuthSession(): MedicamUserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MEDICAM_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MedicamUserSession>;
    if (!parsed || typeof parsed !== 'object' || !parsed.usuari) {
      return null;
    }
    return {
      usuari: String(parsed.usuari).trim(),
      nom: String(parsed.nom || parsed.usuari).trim(),
      empresa: String(parsed.empresa || '').trim(),
      rol: String(parsed.rol || 'client').trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(MEDICAM_USER_KEY);
  window.localStorage.removeItem('medicam_empresa');
  window.localStorage.removeItem('medicam_auth_session');
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}
