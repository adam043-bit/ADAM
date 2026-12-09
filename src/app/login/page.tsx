'use client';

import React, { useEffect, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  User,
  Lock,
  LogIn,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  RefreshCw,
  ArrowRight,
  Building2,
  ShieldAlert,
} from 'lucide-react';
import {
  LangCode,
  MedicamHeader,
  MedicamFooter,
  navigateSpa,
} from '../../components/MedicamChrome';
import {
  getAuthSession,
  saveAuthSession,
  clearAuthSession,
  fetchSheetDbUsers,
  getRowField,
  normalizeAuthorizationFlag,
  verifyGoogleUserInSheetDB,
  MedicamUserSession,
} from '../../utils/authSession';
import { auth, googleProvider } from '../../firebase';

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function LoginPage({
  lang: controlledLang,
  setLang: controlledSetLang,
}: {
  lang?: LangCode;
  setLang?: (l: LangCode) => void;
} = {}) {
  const [internalLang, setInternalLang] = useState<LangCode>('ca');
  const lang = controlledLang ?? internalLang;
  const setLang = controlledSetLang ?? setInternalLang;

  const [usuari, setUsuari] = useState('');
  const [contrasenya, setContrasenya] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeniedError, setIsDeniedError] = useState(false);
  const [existingSession, setExistingSession] = useState<MedicamUserSession | null>(null);

  useEffect(() => {
    setExistingSession(getAuthSession());
  }, []);

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setError(null);
    setIsDeniedError(false);

    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;

      const verification = await verifyGoogleUserInSheetDB({
        email: user.email,
        displayName: user.displayName,
        uid: user.uid,
      });

      if (!verification.authorized || !verification.session) {
        // Cas B: Usuari no registrat o bloquejat (NO) -> Tanca sessió i mostra Accés denegat
        try {
          await signOut(auth);
        } catch {
          // Ignorar error de tancament
        }
        clearAuthSession();
        setExistingSession(null);
        setIsDeniedError(true);
        setError(
          verification.message ||
            'Accés denegat: el teu compte de Google no consta com a client autoritzat.'
        );
        return;
      }

      // Cas A: Usuari autoritzat (SI) -> Desa sessió amb codi intern i redirigeix a /dashboard
      saveAuthSession(verification.session);
      navigateSpa('/dashboard');
    } catch (err: unknown) {
      try {
        await signOut(auth);
      } catch {
        // Ignorar
      }
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError("S'ha cancel·lat l'inici de sessió amb Google.");
      } else if (code === 'auth/popup-blocked') {
        setError('El navegador ha bloquejat la finestra emergent de Google. Permet els pop-ups per continuar.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          "Aquest domini encara no està autoritzat a Firebase Authentication (afegeix el domini a Authorized domains)."
        );
      } else {
        setError("No s'ha pogut completar l'autenticació amb Google.");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const usuariIntroduit = usuari.trim();
    const passwordIntroduida = contrasenya.trim();

    if (!usuariIntroduit || !passwordIntroduida) {
      setIsDeniedError(false);
      setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsDeniedError(false);

    try {
      const data = await fetchSheetDbUsers();

      const matchedRow = data.find((fila) => {
        const filaUsuari = getRowField(fila, 'usuari', 'usuario', 'user');
        const filaEmail = getRowField(fila, 'correu electrònic', 'email', 'correu', 'correo');
        const filaPassword = getRowField(fila, 'password', 'contrasenya', 'clave');
        const userMatches =
          filaUsuari === usuariIntroduit ||
          (filaEmail !== '' && filaEmail.toLowerCase() === usuariIntroduit.toLowerCase());
        return userMatches && filaPassword === passwordIntroduida;
      });

      if (!matchedRow) {
        setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
        return;
      }

      const rawAutoritzat = getRowField(
        matchedRow,
        "control d'estat",
        'autoritzat',
        'autorizado',
        'authorized',
        'acces',
        'actiu'
      );
      const authFlag = normalizeAuthorizationFlag(rawAutoritzat);
      if (rawAutoritzat !== '' && authFlag !== 'SI') {
        clearAuthSession();
        setIsDeniedError(true);
        setError('Accés denegat: aquest usuari consta com a bloquejat (NO) a la base de dades.');
        return;
      }

      const codiClient = getRowField(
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
      );
      const email = getRowField(matchedRow, 'correu electrònic', 'email', 'correu', 'correo');

      const sessionObj: MedicamUserSession = {
        usuari: getRowField(matchedRow, 'usuari', 'usuario', 'user') || usuariIntroduit,
        nom: getRowField(matchedRow, 'nom', 'nombre', 'name') || usuariIntroduit,
        empresa: getRowField(matchedRow, 'empresa', 'companyia', 'client'),
        rol: (getRowField(matchedRow, 'rol', 'role') || 'client').toLowerCase(),
        email: email ? email.toLowerCase() : undefined,
        codiClient: codiClient || undefined,
        autoritzat: authFlag || 'SI',
        authProvider: 'sheetdb',
      };

      saveAuthSession(sessionObj);
      navigateSpa('/dashboard');
    } catch {
      setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#14360E] flex flex-col justify-between selection:bg-[#F5E626] selection:text-[#14360E]">
      <MedicamHeader lang={lang} setLang={setLang} activeRoute="login" />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="w-full max-w-md space-y-5">
          {existingSession && (
            <div className="bg-white border border-[#2E741B]/30 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-slate-500 block">Sessió iniciada actualment</span>
                <strong className="text-[#14360E] text-sm">
                  {existingSession.nom || existingSession.usuari}
                </strong>
                {(existingSession.codiClient || existingSession.empresa) && (
                  <span className="text-[#2E741B] font-medium block">
                    {existingSession.codiClient ? `${existingSession.codiClient} · ` : ''}
                    {existingSession.empresa || existingSession.rol}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigateSpa('/dashboard')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                <span>Anar al Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F5E626]" />
              </button>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#2E741B]/25 shadow-xl overflow-hidden">
            {/* Capçalera institucional */}
            <div className="bg-[#173E0D] clinical-grid-bg text-white px-7 py-6 border-b border-[#2E741B]">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#2E741B] border border-[#A3E635]/40 text-[#F5E626] text-[11px] font-bold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                Portal d&apos;Accés Corporatiu
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Accés a la Zona Privada
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                Identifica&apos;t amb el teu compte de Google autoritzat o amb les credencials corporatives de MEDICAM.
              </p>
            </div>

            <div className="p-7 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-red-50 border-2 border-red-400 text-red-900 flex items-start gap-3 text-sm font-bold shadow-xs"
                >
                  {isDeniedError ? (
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    {isDeniedError && (
                      <span className="block text-xs uppercase tracking-wider font-extrabold text-red-700">
                        Accés denegat
                      </span>
                    )}
                    <span className="block font-semibold text-xs sm:text-sm leading-snug">
                      {error}
                    </span>
                  </div>
                </div>
              )}

              {/* Accés Corporatiu amb Google (Firebase Auth + Validació SheetDB) */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading || isLoading}
                  className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-[#F4F7F2] border-2 border-[#2E741B]/30 hover:border-[#2E741B] text-[#14360E] font-extrabold text-sm transition-all flex items-center justify-center gap-3 shadow-xs disabled:opacity-70 cursor-pointer"
                >
                  {isGoogleLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#2E741B]" />
                      <span>Verificant autorització a Google Sheets...</span>
                    </>
                  ) : (
                    <>
                      <GoogleLogoIcon />
                      <span>Iniciar sessió amb Google</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  Es comprovarà automàticament si el teu correu consta com a client autoritzat (<strong className="text-[#2E741B]">SI</strong>) a la base de dades corporativa.
                </p>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  o accés amb usuari
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              {/* Formulari tradicional d'Usuari i Contrasenya */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-usuari"
                    className="block text-xs font-bold uppercase tracking-wider text-[#14360E] mb-2"
                  >
                    Usuari
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#2E741B] absolute left-3.5 top-3.5" />
                    <input
                      id="login-usuari"
                      name="usuari"
                      type="text"
                      autoComplete="username"
                      required
                      value={usuari}
                      onChange={(e) => {
                        setUsuari(e.target.value);
                        if (error) {
                          setError(null);
                          setIsDeniedError(false);
                        }
                      }}
                      placeholder="Introdueix el teu usuari..."
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F4F7F2] border border-[#2E741B]/25 text-sm text-[#14360E] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E741B] focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-contrasenya"
                    className="block text-xs font-bold uppercase tracking-wider text-[#14360E] mb-2"
                  >
                    Contrasenya
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#2E741B] absolute left-3.5 top-3.5" />
                    <input
                      id="login-contrasenya"
                      name="contrasenya"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={contrasenya}
                      onChange={(e) => {
                        setContrasenya(e.target.value);
                        if (error) {
                          setError(null);
                          setIsDeniedError(false);
                        }
                      }}
                      placeholder="Introdueix la contrasenya..."
                      className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#F4F7F2] border border-[#2E741B]/25 text-sm text-[#14360E] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E741B] focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Amagar contrasenya' : 'Mostrar contrasenya'}
                      className="absolute right-3 top-3 p-1 text-slate-500 hover:text-[#14360E] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#2E741B] hover:bg-[#225814] text-white font-extrabold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#F5E626]" />
                      <span>Verificant a SheetDB...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-[#F5E626]" />
                      <span>Entrar</span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#2E741B]" />
                  <span>Firebase Auth + SheetDB (usuaris)</span>
                </span>
                <a
                  href="/tracking"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateSpa('/tracking');
                  }}
                  className="font-semibold text-[#2E741B] hover:underline"
                >
                  Anar a Seguiment &rarr;
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MedicamFooter lang={lang} />
    </div>
  );
}
