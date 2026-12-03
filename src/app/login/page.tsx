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

function getRowField(row: Record<string, unknown>, ...candidates: string[]): string {
  for (const candidate of candidates) {
    for (const key of Object.keys(row)) {
      if (key.trim().toLowerCase() === candidate.toLowerCase()) {
        const val = String(row[key] ?? '').trim();
        if (val) return val;
      }
    }
  }
  return '';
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
  const [error, setError] = useState<string | null>(null);
  const [existingSession, setExistingSession] = useState<MedicamUserSession | null>(null);

  useEffect(() => {
    setExistingSession(getAuthSession());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = usuari.trim();
    const cleanPass = contrasenya;

    if (!cleanUser || !cleanPass) {
      setError('Dades incorrectes');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${SHEETDB_USERS_URL}&_nc=${Date.now()}`, {
        cache: 'no-store',
      });
      let data = await response.json();

      // Fallback suau per si la pestanya a Google Sheets comença amb majúscula ("Usuaris")
      if (!Array.isArray(data)) {
        const fallbackRes = await fetch(
          `https://sheetdb.io/api/v1/fst1vl3p3sehx?sheet=Usuaris&_nc=${Date.now()}`,
          { cache: 'no-store' }
        );
        data = await fallbackRes.json();
      }

      if (!Array.isArray(data)) {
        setError('Dades incorrectes');
        return;
      }

      const matchedRow = data.find((row: Record<string, unknown>) => {
        const rowUser = getRowField(
          row,
          'usuari',
          'usuario',
          'user',
          'username',
          'nom_usuari',
          'id_usuari',
          'nom',
          'name',
          'email'
        );
        const rowPass = getRowField(row, 'contrasenya', 'contraseña', 'password', 'pass', 'clau');
        return (
          rowUser.toLowerCase() === cleanUser.toLowerCase() &&
          rowPass === cleanPass.trim()
        );
      });

      if (!matchedRow) {
        setError('Dades incorrectes');
        return;
      }

      const resolvedUser =
        getRowField(matchedRow, 'usuari', 'usuario', 'user', 'username', 'nom_usuari', 'nom', 'name') || cleanUser;
      const resolvedEmpresa =
        getRowField(
          matchedRow,
          'empresa',
          'company',
          'centre',
          'hospital',
          'client',
          'organitzacio'
        ) || 'Empresa Associada MEDICAM';
      const resolvedEmail = getRowField(matchedRow, 'email', 'correu', 'mail');
      const resolvedRol = getRowField(matchedRow, 'rol', 'role', 'tipus', 'tipo', 'carrec', 'cargo', 'perfil');

      saveAuthSession({
        usuari: resolvedUser,
        empresa: resolvedEmpresa,
        email: resolvedEmail || undefined,
        rol: resolvedRol || undefined,
        loggedInAt: new Date().toISOString(),
      });

      navigateSpa('/dashboard');
    } catch {
      setError('Dades incorrectes');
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
                <strong className="text-[#14360E] text-sm">{existingSession.usuari}</strong>
                {existingSession.empresa && (
                  <span className="text-[#2E741B] font-medium block">{existingSession.empresa}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigateSpa('/dashboard')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                <span>Anar al Perfil</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F5E626]" />
              </button>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#2E741B]/25 shadow-xl overflow-hidden">
            {/* Capçalera de la targeta */}
            <div className="bg-[#173E0D] clinical-grid-bg text-white px-7 py-6 border-b border-[#2E741B]">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#2E741B] border border-[#A3E635]/40 text-[#F5E626] text-[11px] font-bold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                Portal d&apos;Accés Corporatiu
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Accés a Usuaris MEDICAM
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                Identifica&apos;t amb les teves credencials per consultar el teu perfil d&apos;empresa i les expedicions assignades.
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
                    <span>Verificant accés...</span>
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
                  <span>Validació segura · SheetDB</span>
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
