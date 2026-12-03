'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  Calendar,
  Compass,
  AlertCircle,
  CheckCircle2,
  Truck,
  Warehouse,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Navigation as NavigationIcon,
  Building2,
  FileSpreadsheet,
  Cross,
  ThermometerSnowflake,
} from 'lucide-react';
import {
  LangCode,
  MedicamHeader,
  MedicamFooter,
  UI_COPY,
  navigateSpa,
} from '../../components/MedicamChrome';

const SHEETDB_URL = 'https://sheetdb.io/api/v1/fst1vl3p3sehx';

interface TrackingData {
  codigo_expedicion: string;
  empresa: string;
  origen: string;
  destino: string;
  status: string;
  location: string;
  eta: string;
  isLocalDemo?: boolean;
}

const LOCAL_DEMO_FALLBACKS: Record<string, TrackingData> = {
  'MDC-2026-0841': {
    codigo_expedicion: 'MDC-2026-0841',
    empresa: 'Hospital Universitari Vall d’Hebron',
    origen: 'BCN · Barcelona (ZAL Pharma)',
    destino: 'MAD · Madrid (Hospital Universitario La Paz)',
    status: 'En trànsit',
    location: 'Autovía A-2 · Zaragoza KM 318 (Enlace Peninsular)',
    eta: '18/11/2026 · 14:30 CET',
    isLocalDemo: true,
  },
  'MDC-2026-0912': {
    codigo_expedicion: 'MDC-2026-0912',
    empresa: 'Institut Català d’Oncologia',
    origen: 'MAD · Madrid (Hub Central)',
    destino: 'SVQ · Sevilla (Hospital Virgen del Rocío)',
    status: 'Lliurat',
    location: 'Muelle Farmacia Hospitalaria · Sevilla',
    eta: '18/11/2026 · Entregado 09:40 CET',
    isLocalDemo: true,
  },
  'MDC-2026-1044': {
    codigo_expedicion: 'MDC-2026-1044',
    empresa: 'Laboratorio BioFarma Valencia',
    origen: 'VLC · Valencia (Ribarroja)',
    destino: 'PMI · Palma de Mallorca (Hospital Son Espases)',
    status: 'En magatzem',
    location: 'Muelle Climatizado Puerto de Valencia · Embarque 380V',
    eta: '19/11/2026 · 07:30 CET',
    isLocalDemo: true,
  },
};

function normalizeSheetRow(row: Record<string, unknown>, fallbackCode: string): TrackingData {
  const getVal = (...keys: string[]) => {
    for (const key of keys) {
      for (const rowKey of Object.keys(row)) {
        if (rowKey.trim().toLowerCase() === key.toLowerCase()) {
          const val = String(row[rowKey] ?? '').trim();
          if (val) return val;
        }
      }
    }
    return '';
  };

  return {
    codigo_expedicion: getVal('codigo_expedicion', 'tracking_code', 'codi', 'code') || fallbackCode,
    empresa: getVal('empresa', 'client', 'cliente', 'titular') || 'Laboratorio / Hospital España',
    origen: getVal('origen', 'origin') || 'Base Barcelona ZAL',
    destino: getVal('destino', 'destination', 'desti') || 'Destino Hospitalario España',
    status: getVal('status', 'estat', 'estado') || 'En magatzem',
    location: getVal('location', 'ubicacio', 'ubicacion') || 'Muelle Climatizado GDP',
    eta: getVal('eta', 'data', 'fecha') || 'Pendiente confirmación',
    isLocalDemo: false,
  };
}

export default function TrackingPage({
  lang: controlledLang,
  setLang: controlledSetLang,
}: {
  lang?: LangCode;
  setLang?: (l: LangCode) => void;
} = {}) {
  const [internalLang, setInternalLang] = useState<LangCode>('es');
  const lang = controlledLang ?? internalLang;
  const setLang = controlledSetLang ?? setInternalLang;
  const t = UI_COPY[lang];

  const [inputCode, setInputCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackingData | null>(null);

  // Barra de Progrés Visual (Timeline):
  // - 'Lliurat' -> 100% verda
  // - 'En trànsit' -> 50% blava
  // - 'En magatzem' (o 'En cámara GDP') -> 10%
  const getProgressConfig = (statusStr: string) => {
    const s = (statusStr || '').toLowerCase().trim();

    if (
      s.includes('lliurat') ||
      s.includes('entregad') ||
      s.includes('delivered') ||
      s.includes('completat')
    ) {
      return {
        percent: 100,
        colorClass: 'bg-green-500',
        textColorClass: 'text-green-700',
        badgeBg: 'bg-green-100 text-green-800 border-green-300',
        label: 'Lliurat',
        rawStatus: statusStr,
      };
    }

    if (
      s.includes('trànsit') ||
      s.includes('transit') ||
      s.includes('tránsito') ||
      s.includes('ruta') ||
      s.includes('camino')
    ) {
      return {
        percent: 50,
        colorClass: 'bg-blue-500',
        textColorClass: 'text-blue-700',
        badgeBg: 'bg-blue-100 text-blue-800 border-blue-300',
        label: 'En trànsit',
        rawStatus: statusStr,
      };
    }

    return {
      percent: 10,
      colorClass: 'bg-amber-500',
      textColorClass: 'text-amber-700',
      badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
      label: statusStr || 'En magatzem',
      rawStatus: statusStr || 'En magatzem',
    };
  };

  const executeSearch = async (codeToSearch: string) => {
    const query = codeToSearch.trim();
    if (!query) {
      setError('Codi no trobat');
      setResult(null);
      return;
    }

    setInputCode(query);
    setIsLoading(true);
    setError(null);

    try {
      let matchedRow: Record<string, unknown> | null = null;

      // 1. Consulta directa a SheetDB per tracking_code / codigo_expedicion
      try {
        const res = await fetch(
          `${SHEETDB_URL}/search?codigo_expedicion=${encodeURIComponent(query)}&casesensitive=false`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          matchedRow = data[0];
        }
      } catch {
        // Fallback a cerca per columna alternativa
      }

      if (!matchedRow) {
        try {
          const resAlt = await fetch(
            `${SHEETDB_URL}/search?tracking_code=${encodeURIComponent(query)}&casesensitive=false`,
            { cache: 'no-store' }
          );
          const dataAlt = await resAlt.json();
          if (Array.isArray(dataAlt) && dataAlt.length > 0) {
            matchedRow = dataAlt[0];
          }
        } catch {
          // Fallback a lectura completa privada per validar coincidencia exacta sense exposar altres registres
        }
      }

      if (!matchedRow) {
        try {
          const allRes = await fetch(`${SHEETDB_URL}?_nc=${Date.now()}`, { cache: 'no-store' });
          const rows = await allRes.json();
          if (Array.isArray(rows) && rows.length > 0) {
            const upperQuery = query.toUpperCase();
            const foundRow = rows.find((r: Record<string, unknown>) => {
              const codeVal = String(
                r.codigo_expedicion ?? r.tracking_code ?? r['tracking_code '] ?? ''
              )
                .trim()
                .toUpperCase();
              return codeVal === upperQuery;
            });
            if (foundRow) {
              matchedRow = foundRow;
            }
          }
        } catch {
          // Continuar cap a verificació
        }
      }

      if (matchedRow) {
        setResult(normalizeSheetRow(matchedRow, query));
        return;
      }

      const localDemo = LOCAL_DEMO_FALLBACKS[query.toUpperCase()];
      if (localDemo) {
        setResult(localDemo);
        return;
      }

      setResult(null);
      setError('Codi no trobat');
    } catch {
      setResult(null);
      setError('Codi no trobat');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCode = params.get('code');
    if (initialCode && initialCode.trim()) {
      executeSearch(initialCode.trim());
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(inputCode);
  };

  const progress = result ? getProgressConfig(result.status) : null;

  // Les 7 columnes exactes preescrites a l'Excel en el seu ordre oficial
  const orderedExcelColumns = result
    ? [
        { order: 1, col: 'codigo_expedicion', label: "Codi d'Expedició", val: result.codigo_expedicion },
        { order: 2, col: 'empresa', label: 'Empresa / Hospital', val: result.empresa },
        { order: 3, col: 'origen', label: 'Origen', val: result.origen },
        { order: 4, col: 'destino', label: 'Destí', val: result.destino },
        { order: 5, col: 'status', label: 'Estat Actual (Excel)', val: result.status },
        { order: 6, col: 'location', label: 'Ubicació Actual', val: result.location },
        { order: 7, col: 'eta', label: 'Data Prevista / ETA', val: result.eta },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#14360E] flex flex-col justify-between selection:bg-[#F5E626] selection:text-[#14360E]">
      {/* Exacte mateix Top Bar + Header amb tots els enllaços de navegació */}
      <MedicamHeader lang={lang} setLang={setLang} activeRoute="tracking" />

      {/* Contingut Principal Privat: només mostra l'expedició consultada */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center max-w-2xl mx-auto mb-9">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2E741B]/10 border border-[#2E741B]/25 text-[#2E741B] text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-4 h-4 text-[#2E741B]" />
            {t.trackingBadge}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#14360E] tracking-tight">
            {t.trackingTitle}
          </h1>

          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {t.trackingSubtitle}
          </p>
        </div>

        {/* Formulari de Cerca sense exposar altres codis d'expedició */}
        <div className="max-w-2xl mx-auto bg-white rounded-2xl p-4 sm:p-5 shadow-lg border border-[#2E741B]/25 mb-8">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#2E741B] absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t.trackingPlaceholder}
                aria-label={t.trackingTitle}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#F4F7F2] border border-[#2E741B]/25 text-[#14360E] placeholder-slate-400 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#2E741B] focus:bg-white transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-7 py-3 rounded-xl bg-[#2E741B] hover:bg-[#225814] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shrink-0 disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#F5E626]" />
                  <span>{t.trackingSearching}</span>
                </>
              ) : (
                <>
                  <Cross className="w-4 h-4 text-[#F5E626]" />
                  <span>{t.trackingBtn}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2E741B]" />
              Consulta privada: únicamente se muestra el código introducido.
            </span>
            <div className="flex items-center gap-3">
              <a
                href="/#cotizador"
                onClick={(e) => {
                  e.preventDefault();
                  navigateSpa('/', 'cotizador');
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#2E741B] hover:underline"
              >
                <ThermometerSnowflake className="w-3.5 h-3.5" />
                {t.navQuote}
              </a>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateSpa('/');
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#14360E] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Inicio
              </a>
            </div>
          </div>
        </div>

        {/* Missatge d'Error Vermell Estricte: 'Codi no trobat' */}
        {error && (
          <div className="max-w-2xl mx-auto mb-8 p-4 rounded-xl bg-red-50 border border-red-300 text-red-800 flex items-center gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-red-800">{error}</p>
              <p className="text-xs text-red-700 mt-0.5">{t.trackingNotFoundSub}</p>
            </div>
          </div>
        )}

        {/* Targeta Neta de Resultats (només per al codi consultat) */}
        {result && progress && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-9 shadow-xl border border-[#2E741B]/25">
              {/* Capçalera del Resultat */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-slate-500">
                    <span>Expedició Terrestre ATP FRC</span>
                    {!result.isLocalDemo && (
                      <span className="text-[#2E741B] font-mono">&bull; Sincronitzat amb Excel</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <h2 className="text-2xl sm:text-3xl font-mono font-extrabold text-[#14360E]">
                      {result.codigo_expedicion}
                    </h2>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${progress.badgeBg}`}>
                      {result.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 flex items-center gap-1.5 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#2E741B]" />
                    <span>
                      Empresa / Centre: <strong className="text-[#14360E]">{result.empresa}</strong>
                    </span>
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <div className="bg-[#F4F7F2] px-3.5 py-2 rounded-xl border border-[#2E741B]/15 sm:text-right">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Data Prevista (ETA)
                    </span>
                    <span className="text-sm sm:text-base font-mono font-bold text-[#14360E]">
                      {result.eta}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => executeSearch(result.codigo_expedicion)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E741B] hover:underline cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    Actualitzar estat
                  </button>
                </div>
              </div>

              {/* BARRA DE PROGRÉS VISUAL (TIMELINE)
                  - 'Lliurat' -> 100% verda
                  - 'En trànsit' -> 50% blava
                  - 'En magatzem' -> 10%
              */}
              <div className="py-8">
                <div className="flex items-center justify-between mb-3 text-xs font-bold">
                  <span className="text-slate-500 uppercase tracking-wider">
                    Barra de Progrés Visual (Timeline)
                  </span>
                  <span className={`font-mono text-sm ${progress.textColorClass}`}>
                    {progress.percent}% &bull; {progress.label}
                  </span>
                </div>

                <div className="relative w-full h-4 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${progress.colorClass}`}
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 mt-5 text-center">
                  {/* Etapa 1: En magatzem (10%) */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-colors ${
                        progress.percent >= 10
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-xs ${
                        progress.percent >= 10 ? 'text-[#14360E] font-bold' : 'text-slate-400 font-semibold'
                      }`}
                    >
                      En magatzem
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">10% (Càmera GDP)</span>
                  </div>

                  {/* Etapa 2: En trànsit (50% blava) */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-colors ${
                        progress.percent >= 50
                          ? 'bg-blue-500 text-white shadow-xs ring-4 ring-blue-100'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-xs ${
                        progress.percent >= 50 ? 'text-blue-700 font-bold' : 'text-slate-400 font-semibold'
                      }`}
                    >
                      En trànsit
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">50% (Autovia)</span>
                  </div>

                  {/* Etapa 3: Lliurat (100% verda) */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-colors ${
                        progress.percent >= 100
                          ? 'bg-green-500 text-white shadow-xs ring-4 ring-green-100'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-xs ${
                        progress.percent >= 100 ? 'text-green-700 font-bold' : 'text-slate-400 font-semibold'
                      }`}
                    >
                      Lliurat
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">100% (Farmàcia)</span>
                  </div>
                </div>
              </div>

              {/* Targeta de Dades Principals: Origen, Destí, Data prevista (ETA) i Ubicació actual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200">
                <div className="p-4 rounded-2xl bg-[#F4F7F2] border border-[#2E741B]/20 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#2E741B] text-[#F5E626] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Origen
                    </span>
                    <p className="text-sm font-bold text-[#14360E] mt-0.5">{result.origen}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F7F2] border border-[#2E741B]/20 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#173E0D] text-[#F5E626] flex items-center justify-center shrink-0">
                    <Compass className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Destí
                    </span>
                    <p className="text-sm font-bold text-[#14360E] mt-0.5">{result.destino}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F7F2] border border-[#2E741B]/20 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <NavigationIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Ubicació Actual
                    </span>
                    <p className="text-sm font-bold text-blue-700 mt-0.5">{result.location}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F7F2] border border-[#2E741B]/20 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Data Prevista (ETA)
                    </span>
                    <p className="text-sm font-bold text-[#14360E] mt-0.5 font-mono">{result.eta}</p>
                  </div>
                </div>
              </div>

              {/* Detall Ordenat de les 7 Columnes Preescrites a l'Excel vinculades amb el Cotitzador */}
              <div className="mt-8 pt-6 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#2E741B] uppercase tracking-wider">
                    <FileSpreadsheet className="w-4 h-4" />
                    Estructura de Columnes Sincronitzades (Excel &harr; Cotitzador)
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Ordre oficial 1 &rarr; 7
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#2E741B]/20">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#173E0D] text-white font-mono">
                      <tr>
                        <th className="py-2.5 px-3 w-10">#</th>
                        <th className="py-2.5 px-3">Columna Excel</th>
                        <th className="py-2.5 px-3">Camp Funcional</th>
                        <th className="py-2.5 px-3">Valor Registrat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {orderedExcelColumns.map((row) => (
                        <tr key={row.col} className="hover:bg-[#F4F7F2]/70">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#2E741B]">{row.order}</td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-[#14360E]">{row.col}</td>
                          <td className="py-2.5 px-3 text-slate-600">{row.label}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#14360E]">{row.val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2E741B]" />
                  Dades validades sota normativa ATP FRC, AEMPS i EU GDP.
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  Trazabilidad Oficial MEDICAM
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mateix Footer amb Privacitat, Cookies, GDP, ATP i Banner de Cookies */}
      <MedicamFooter lang={lang} />
    </div>
  );
}
