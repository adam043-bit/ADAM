'use client';

import React, { useEffect, useState } from 'react';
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
  MedicamUserSession,
} from '../../utils/authSession';

const SHEETDB_USERS_URL = 'https://sheetdb.io/api/v1/fst1vl3p3sehx?sheet=usuaris';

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
  const [error, setError] = useState<string | null>(null);
  const [existingSession, setExistingSession] = useState<MedicamUserSession | null>(null);

  useEffect(() => {
    setExistingSession(getAuthSession());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const usuariIntroduit = usuari.trim();
    const passwordIntroduida = contrasenya.trim();

    if (!usuariIntroduit || !passwordIntroduida) {
      setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(SHEETDB_USERS_URL, { cache: 'no-store' });
      const data = await response.json();

      if (!response.ok || !Array.isArray(data)) {
        setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
        return;
      }

      const matchedRow = data.find((fila: Record<string, unknown>) => {
        const filaUsuari = String(fila.usuari ?? '').trim();
        const filaPassword = String(fila.password ?? fila.contrasenya ?? '').trim();
        return filaUsuari === usuariIntroduit && filaPassword === passwordIntroduida;
      });

      if (!matchedRow) {
        setError("Dades incorrectes. Revisa l'usuari i la contrasenya.");
        return;
      }

      const sessionObj: MedicamUserSession = {
        usuari: String(matchedRow.usuari ?? usuariIntroduit).trim(),
        nom: String(matchedRow.nom ?? matchedRow.usuari ?? usuariIntroduit).trim(),
        empresa: String(matchedRow.empresa ?? '').trim(),
        rol: String(matchedRow.rol ?? 'client').trim().toLowerCase(),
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
                <strong className="text-[#14360E] text-sm">{existingSession.nom || existingSession.usuari}</strong>
                {existingSession.empresa && (
                  <span className="text-[#2E741B] font-medium block">
                    {existingSession.empresa} ({existingSession.rol})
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
                Introdueix el teu usuari i contrasenya registrats a MEDICAM per accedir al teu tauler d&apos;expedicions.
              </p>
            </div>

            {/* Formulari de Login */}
            <form onSubmit={handleSubmit} className="p-7 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 flex items-center gap-2.5 text-sm font-bold"
                >
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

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
                      if (error) setError(null);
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
                      if (error) setError(null);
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
                disabled={isLoading}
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

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#2E741B]" />
                  <span>Connexió directa SheetDB (usuaris)</span>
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
            </form>
          </div>
        </div>
      </main>

      <MedicamFooter lang={lang} />
    </div>
  );
}
