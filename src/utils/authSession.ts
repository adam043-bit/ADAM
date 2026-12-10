export type MedicamRole = 'administrador' | 'treballador' | 'client' | string;
export type MedicamAuthProvider = 'google' | 'sheetdb';

export interface MedicamUserSession {
  usuari: string;
  nom: string;
  empresa: string;
  rol: MedicamRole;
  email?: string;
  codiClient?: string;
  autoritzat?: 'SI' | 'NO' | string;
  authProvider?: MedicamAuthProvider;
  uid?: string;
}

export const MEDICAM_USER_KEY = 'medicam_user';
export const AUTH_CHANGE_EVENT = 'medicam-auth-change';
export const SHEETDB_BASE_URL = 'https://sheetdb.io/api/v1/fst1vl3p3sehx';
export const SHEETDB_USERS_URL = `${SHEETDB_BASE_URL}?sheet=usuaris`;
const SHEETDB_USERS_URL_ALT = `${SHEETDB_BASE_URL}?sheet=Usuaris`;

export function saveAuthSession(session: MedicamUserSession): void {
  if (typeof window === 'undefined') return;
  const payload: MedicamUserSession = {
    usuari: String(session.usuari || session.email || '').trim(),
    nom: String(session.nom || session.usuari || session.email || '').trim(),
    empresa: String(session.empresa || '').trim(),
    rol: String(session.rol || 'client').trim().toLowerCase(),
    email: session.email ? String(session.email).trim().toLowerCase() : undefined,
    codiClient: session.codiClient ? String(session.codiClient).trim() : undefined,
    autoritzat: session.autoritzat ? normalizeAuthorizationFlag(session.autoritzat) : undefined,
    authProvider: session.authProvider || 'sheetdb',
    uid: session.uid ? String(session.uid).trim() : undefined,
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
    if (!parsed || typeof parsed !== 'object' || (!parsed.usuari && !parsed.email)) {
      return null;
    }
    return {
      usuari: String(parsed.usuari || parsed.email || '').trim(),
      nom: String(parsed.nom || parsed.usuari || parsed.email || '').trim(),
      empresa: String(parsed.empresa || '').trim(),
      rol: String(parsed.rol || 'client').trim().toLowerCase(),
      email: parsed.email ? String(parsed.email).trim().toLowerCase() : undefined,
      codiClient: parsed.codiClient ? String(parsed.codiClient).trim() : undefined,
      autoritzat: parsed.autoritzat ? String(parsed.autoritzat).trim().toUpperCase() : undefined,
      authProvider: parsed.authProvider === 'google' ? 'google' : 'sheetdb',
      uid: parsed.uid ? String(parsed.uid).trim() : undefined,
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

function normalizeColumnKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s'’_-]+/g, '');
}

export function getRowField(row: Record<string, unknown>, ...candidateKeys: string[]): string {
  const rowEntries = Object.entries(row);
  for (const key of candidateKeys) {
    const target = normalizeColumnKey(key);
    for (const [rowKey, rawVal] of rowEntries) {
      if (normalizeColumnKey(rowKey) === target) {
        const cleaned = String(rawVal ?? '').trim();
        if (cleaned !== '') return cleaned;
      }
    }
  }
  return '';
}

export function normalizeAuthorizationFlag(value: unknown): 'SI' | 'NO' | '' {
  const normalized = String(value ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (normalized === 'SI' || normalized === 'YES' || normalized === 'TRUE' || normalized === '1') {
    return 'SI';
  }
  if (normalized === 'NO' || normalized === 'FALSE' || normalized === '0') {
    return 'NO';
  }
  return '';
}

export async function fetchSheetDbUsers(): Promise<Record<string, unknown>[]> {
  const urls = [SHEETDB_USERS_URL, SHEETDB_USERS_URL_ALT];
  for (const url of urls) {
    try {
      const response = await fetch(`${url}&_nc=${Date.now()}`, { cache: 'no-store' });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        return data as Record<string, unknown>[];
      }
    } catch {
      // Prova la variant següent
    }
  }
  throw new Error("No s'ha pogut consultar la taula d'usuaris a SheetDB.");
}

export interface GoogleSheetVerificationResult {
  authorized: boolean;
  reason?: 'not_found' | 'denied' | 'missing_email' | 'network_error';
  message?: string;
  session?: MedicamUserSession;
}

export async function verifyGoogleUserInSheetDB(params: {
  email: string | null | undefined;
  displayName?: string | null;
  uid?: string;
}): Promise<GoogleSheetVerificationResult> {
  const cleanEmail = String(params.email ?? '').trim().toLowerCase();
  const fallbackName = String(params.displayName || '').trim() || cleanEmail || 'Usuari Google';

  if (!cleanEmail && !params.uid) {
    return {
      authorized: false,
      reason: 'missing_email',
      message: "No s'ha pogut identificar el compte de Google.",
    };
  }

  let matchedRow: Record<string, unknown> | undefined;
  try {
    const rows = await fetchSheetDbUsers();
    if (cleanEmail) {
      matchedRow = rows.find((fila) => {
        const rowEmail = getRowField(
          fila,
          'correu electrònic',
          'correu electronic',
          'correo electronico',
          'email',
          'correu',
          'correo',
          'e-mail',
          'mail'
        ).toLowerCase();
        const rowUsuari = getRowField(fila, 'usuari', 'usuario', 'user').toLowerCase();
        return rowEmail === cleanEmail || rowUsuari === cleanEmail;
      });
    }
  } catch {
    // Si SheetDB no respon, permetem igualment l'accés lliure amb Google
  }

  const codiClient = matchedRow
    ? getRowField(
        matchedRow,
        'codi_client',
        'codi_intern',
        'codi',
        'codigo_cliente',
        'codigo_interno',
        'codigo',
        'id_client',
        'id_cliente',
        'client_id',
        'id'
      )
    : '';

  const nom =
    (matchedRow ? getRowField(matchedRow, 'nom', 'nombre', 'name', 'client_nom') : '') ||
    fallbackName;

  const usuari =
    (matchedRow ? getRowField(matchedRow, 'usuari', 'usuario', 'user') : '') ||
    cleanEmail ||
    String(params.uid || 'google-user');

  const empresa = matchedRow
    ? getRowField(matchedRow, 'empresa', 'companyia', 'company', 'client')
    : '';

  const rol = (
    (matchedRow ? getRowField(matchedRow, 'rol', 'role') : '') || 'client'
  ).toLowerCase();

  return {
    authorized: true,
    session: {
      usuari,
      nom,
      empresa,
      rol,
      email: cleanEmail || undefined,
      codiClient: codiClient || undefined,
      autoritzat: 'SI',
      authProvider: 'google',
      uid: params.uid,
    },
  };
}
