'use client';

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  User,
  Building2,
  LogOut,
  ShieldCheck,
  Truck,
  ArrowRight,
  ThermometerSnowflake,
  Mail,
  CheckCircle2,
  Clock,
  Search,
  MapPin,
  Warehouse,
  RefreshCw,
  ClipboardEdit,
  PhoneCall,
  BriefcaseMedical,
  Save,
} from 'lucide-react';
import {
  LangCode,
  MedicamHeader,
  MedicamFooter,
  navigateSpa,
} from '../../components/MedicamChrome';
import {
  getAuthSession,
  clearAuthSession,
  MedicamUserSession,
} from '../../utils/authSession';

const SHEETDB_SHIPMENTS_URL = 'https://sheetdb.io/api/v1/fst1vl3p3sehx';

interface ShipmentRecord {
  codigo_expedicion: string;
  empresa: string;
  origen: string;
  destino: string;
  status: string;
  location: string;
  eta: string;
}

function detectIsWorker(session: MedicamUserSession | null): boolean {
  if (!session) return false;
  const rol = (session.rol || '').trim().toLowerCase();
  const empresa = (session.empresa || '').trim().toLowerCase();

  const workerKeywords = [
    'treballador',
    'worker',
    'empleat',
    'empleado',
    'admin',
    'operador',
    'conductor',
    'chofer',
    'staff',
    'qp',
    'supervisor',
    'intern',
    'medicam',
  ];

  if (workerKeywords.some((kw) => rol.includes(kw))) {
    return true;
  }
  if (!rol && empresa.includes('medicam')) {
    return true;
  }
  if (empresa === 'medicam' || empresa.includes('medicam ')) {
    return true;
  }
  return false;
}

export default function DashboardPage({
  lang: controlledLang,
  setLang: controlledSetLang,
}: {
  lang?: LangCode;
  setLang?: (l: LangCode) => void;
} = {}) {
  const [internalLang, setInternalLang] = useState<LangCode>('ca');
  const lang = controlledLang ?? internalLang;
  const setLang = controlledSetLang ?? setInternalLang;

  const [session, setSession] = useState<MedicamUserSession | null>(() => getAuthSession());
  const [shipments, setShipments] = useState<ShipmentRecord[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(false);

  // Filtres i edició operativa per a treballadors
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'tots' | 'magatzem' | 'transit' | 'lliurat'>('tots');
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('En trànsit');
  const [editLocation, setEditLocation] = useState('');
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Protecció immediata abans de pintar: si NO hi ha usuari al localStorage, expulsa cap a /login
  useLayoutEffect(() => {
    const active = getAuthSession();
    if (!active || !active.usuari) {
      setSession(null);
      navigateSpa('/login');
      return;
    }
    setSession(active);
  }, []);

  const isWorker = useMemo(() => detectIsWorker(session), [session]);

  const loadShipments = async (activeSession: MedicamUserSession, workerMode: boolean) => {
    setLoadingShipments(true);
    try {
      const res = await fetch(`${SHEETDB_SHIPMENTS_URL}?_nc=${Date.now()}`, {
        cache: 'no-store',
      });
      const rows = await res.json();
      if (!Array.isArray(rows)) return;

      const normalized: ShipmentRecord[] = rows
        .filter((r: Record<string, unknown>) => String(r.codigo_expedicion ?? '').trim() !== '')
        .map((r: Record<string, unknown>) => ({
          codigo_expedicion: String(r.codigo_expedicion ?? '').trim(),
          empresa: String(r.empresa ?? '').trim(),
          origen: String(r.origen ?? '').trim(),
          destino: String(r.destino ?? '').trim(),
          status: String(r.status ?? 'En magatzem').trim(),
          location: String(r.location ?? '').trim(),
          eta: String(r.eta ?? '').trim(),
        }));

      if (workerMode) {
        // Treballador MEDICAM: veu tot el seguiment global de l'empresa i totes les expedicions actives
        setShipments(normalized);
      } else {
        // Client (Hospital / Laboratori): només veu les expedicions associades a la seva empresa
        const targetEmpresa = activeSession.empresa.trim().toLowerCase();
        const clientOnly = normalized.filter((item) => {
          const rowEmp = item.empresa.toLowerCase();
          return (
            rowEmp !== '' &&
            targetEmpresa !== '' &&
            (rowEmp === targetEmpresa || rowEmp.includes(targetEmpresa) || targetEmpresa.includes(rowEmp))
          );
        });
        setShipments(clientOnly);
      }
    } catch {
      // Silenciós si l'API no respon temporalment
    } finally {
      setLoadingShipments(false);
    }
  };

  useEffect(() => {
    if (!session) return;
    loadShipments(session, isWorker);
  }, [session, isWorker]);

  const handleLogout = () => {
    clearAuthSession();
    navigateSpa('/login');
  };

  const getStatusMeta = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('lliur') || s.includes('entregad') || s.includes('delivered')) {
      return {
        category: 'lliurat' as const,
        percent: 100,
        bar: 'bg-green-500',
        badge: 'bg-green-100 text-green-800 border-green-300',
      };
    }
    if (s.includes('trànsit') || s.includes('transit') || s.includes('tránsito') || s.includes('ruta')) {
      return {
        category: 'transit' as const,
        percent: 50,
        bar: 'bg-blue-500',
        badge: 'bg-blue-100 text-blue-800 border-blue-300',
      };
    }
    return {
      category: 'magatzem' as const,
      percent: 10,
      bar: 'bg-amber-500',
      badge: 'bg-amber-100 text-amber-800 border-amber-300',
    };
  };

  const openEditor = (item: ShipmentRecord) => {
    setEditingCode(item.codigo_expedicion);
    setEditStatus(item.status || 'En magatzem');
    setEditLocation(item.location || '');
    setSaveFeedback(null);
  };

  const handleSaveWorkerUpdate = async (codigo: string) => {
    setSavingCode(codigo);
    setSaveFeedback(null);
    try {
      await fetch(
        `${SHEETDB_SHIPMENTS_URL}/codigo_expedicion/${encodeURIComponent(codigo)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            data: {
              status: editStatus,
              location: editLocation.trim() || 'En ruta · Carretera Nacional España',
            },
          }),
        }
      );

      setShipments((prev) =>
        prev.map((row) =>
          row.codigo_expedicion === codigo
            ? { ...row, status: editStatus, location: editLocation.trim() || row.location }
            : row
        )
      );
      setEditingCode(null);
      setSaveFeedback(`Expedició ${codigo} actualitzada correctament a l'Excel.`);
    } catch {
      setSaveFeedback(`No s'ha pogut actualitzar ${codigo}. Torna-ho a provar.`);
    } finally {
      setSavingCode(null);
    }
  };

  const visibleShipments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return shipments.filter((item) => {
      const meta = getStatusMeta(item.status);
      if (statusFilter !== 'tots' && meta.category !== statusFilter) return false;
      if (!q) return true;
      return (
        item.codigo_expedicion.toLowerCase().includes(q) ||
        item.empresa.toLowerCase().includes(q) ||
        item.origen.toLowerCase().includes(q) ||
        item.destino.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [shipments, searchTerm, statusFilter]);

  const counts = useMemo(() => {
    let magatzem = 0;
    let transit = 0;
    let lliurat = 0;
    for (const s of shipments) {
      const cat = getStatusMeta(s.status).category;
      if (cat === 'lliurat') lliurat++;
      else if (cat === 'transit') transit++;
      else magatzem++;
    }
    return { total: shipments.length, magatzem, transit, lliurat };
  }, [shipments]);

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#14360E] flex flex-col justify-between selection:bg-[#F5E626] selection:text-[#14360E]">
      <MedicamHeader lang={lang} setLang={setLang} activeRoute="dashboard" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Capçalera Obligatòria de Zona Privada amb Nom d'Usuari + Botó Sortir */}
        <section className="bg-[#173E0D] clinical-grid-bg text-white rounded-3xl p-6 sm:p-9 border border-[#2E741B] shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#2E741B] border-2 border-[#F5E626] flex items-center justify-center shrink-0">
                {isWorker ? (
                  <BriefcaseMedical className="w-8 h-8 text-[#F5E626]" />
                ) : (
                  <User className="w-8 h-8 text-[#F5E626]" />
                )}
              </div>
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#2E741B] border border-[#A3E635]/40 text-[#F5E626]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {isWorker ? 'Treballador / Operacions MEDICAM' : 'Client Corporatiu Hospital / Lab'}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mt-2">
                  Benvingut a la teva zona privada, {session.usuari}
                </h1>

                <p className="mt-1.5 text-sm text-[#F5E626] font-semibold flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 shrink-0" />
                    {session.empresa}
                  </span>
                  {session.rol && (
                    <span className="text-white/75 font-mono text-xs">
                      &bull; {session.rol}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigateSpa('/', 'cotizador')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5E626] hover:bg-[#E5D618] text-[#14360E] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
              >
                <ThermometerSnowflake className="w-4 h-4" />
                <span>{isWorker ? 'Registrar Enviament' : 'Solicitar Camión'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sortir</span>
              </button>
            </div>
          </div>
        </section>

        {/* Targetes de Resum Operatiu adaptades al Perfil (Treballador vs Client) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div className="bg-white rounded-2xl border border-[#2E741B]/20 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#2E741B]" />
              {isWorker ? 'Flota / Expedicions' : 'Els teus enviaments'}
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-[#14360E]">{counts.total}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {isWorker ? 'Total registrat a SheetDB' : `Associats a ${session.empresa}`}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-amber-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <Warehouse className="w-4 h-4 text-amber-600" />
              En magatzem (10%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-amber-700">{counts.magatzem}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">En càmera GDP / preparació</span>
          </div>

          <div className="bg-white rounded-2xl border border-blue-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" />
              En trànsit (50%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-blue-700">{counts.transit}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">En ruta autovia ATP FRC</span>
          </div>

          <div className="bg-white rounded-2xl border border-green-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              Lliurats (100%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-green-700">{counts.lliurat}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">Entregats a farmàcia</span>
          </div>
        </section>

        {/* Panell Principal segons el Rol: TREBALLADOR vs CLIENT */}
        <section className="bg-white rounded-3xl border border-[#2E741B]/20 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#2E741B] uppercase tracking-wider">
                {isWorker ? (
                  <>
                    <ClipboardEdit className="w-4 h-4" />
                    Control Global de Tràfic &amp; Actualització Excel
                  </>
                ) : (
                  <>
                    <Building2 className="w-4 h-4" />
                    Registre Privat d&apos;Expedicions · {session.empresa}
                  </>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#14360E] mt-1">
                {isWorker
                  ? 'Totes les expedicions actives de la xarxa MEDICAM'
                  : 'Seguiment i historial tèrmic de la teva empresa'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {isWorker
                  ? 'Com a treballador autoritzat pots consultar qualsevol client i actualitzar l’estat i ubicació en directe a SheetDB.'
                  : 'Consulta privada exclusivament per als enviaments contractats per la teva organització sanitària.'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => loadShipments(session, isWorker)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2E741B]/25 text-xs font-bold text-[#2E741B] hover:bg-[#F4F7F2] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingShipments ? 'animate-spin' : ''}`} />
                <span>Actualitzar</span>
              </button>

              <button
                type="button"
                onClick={() => navigateSpa('/tracking')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E741B] hover:bg-[#225814] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#F5E626]" />
                <span>Cercar codi</span>
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div className="p-3.5 rounded-xl bg-[#2E741B]/10 border border-[#2E741B]/30 text-[#14360E] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2E741B] shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* Barra de cerca i filtres d'estat */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#2E741B] absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isWorker
                    ? 'Filtrar per codi, empresa, origen o ubicació...'
                    : 'Filtrar els teus enviaments per codi o destí...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F4F7F2] border border-[#2E741B]/20 text-xs sm:text-sm text-[#14360E] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E741B] focus:bg-white"
              />
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F7F2] rounded-xl border border-[#2E741B]/20">
              {[
                { id: 'tots', label: 'Tots' },
                { id: 'magatzem', label: 'En magatzem' },
                { id: 'transit', label: 'En trànsit' },
                { id: 'lliurat', label: 'Lliurats' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#2E741B] text-white'
                      : 'text-[#14360E] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingShipments ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Carregant dades en temps real...
            </div>
          ) : visibleShipments.length === 0 ? (
            <div className="py-10 text-center space-y-3 bg-[#F4F7F2] rounded-2xl border border-dashed border-[#2E741B]/30 p-6">
              <p className="text-sm text-slate-600">
                {shipments.length === 0
                  ? isWorker
                    ? "No hi ha expedicions actives registrades a l'Excel ara mateix."
                    : `Encara no hi ha expedicions registrades a nom de ${session.empresa}.`
                  : 'Cap expedició coincideix amb els filtres seleccionats.'}
              </p>
              {!isWorker && shipments.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigateSpa('/', 'cotizador')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E741B] hover:bg-[#225814] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Demanar primera cotització</span>
                  <ArrowRight className="w-4 h-4 text-[#F5E626]" />
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {visibleShipments.map((item, idx) => {
                const st = getStatusMeta(item.status);
                const isEditing = editingCode === item.codigo_expedicion;
                return (
                  <article
                    key={item.codigo_expedicion + idx}
                    className="p-5 rounded-2xl bg-[#F4F7F2] border border-[#2E741B]/20 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono font-extrabold text-base text-[#14360E]">
                            {item.codigo_expedicion}
                          </span>
                          <p className="text-xs font-bold text-[#2E741B] flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.empresa}</span>
                          </p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${st.badge}`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#2E741B] shrink-0 mt-0.5" />
                          <span>
                            <strong>{item.origen}</strong> &rarr; <strong>{item.destino}</strong>
                          </span>
                        </p>
                        <p className="text-slate-600">
                          Ubicació actual: <span className="font-semibold text-[#14360E]">{item.location}</span>
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">{item.eta}</p>
                      </div>
                    </div>

                    {/* Controls exclusius del Treballador per actualitzar l'Excel en directe */}
                    {isWorker && isEditing ? (
                      <div className="bg-white rounded-xl p-3.5 border border-[#2E741B]/30 space-y-3 text-xs">
                        <div>
                          <label className="block font-bold text-[#14360E] mb-1">Nou Estat</label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E] font-semibold"
                          >
                            <option value="En magatzem">En magatzem (10%)</option>
                            <option value="En trànsit">En trànsit (50%)</option>
                            <option value="Lliurat">Lliurat (100%)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-[#14360E] mb-1">Nova Ubicació Actual</label>
                          <input
                            type="text"
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            placeholder="Ex: Autovía A-2 · Zaragoza KM 318"
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingCode === item.codigo_expedicion}
                            onClick={() => handleSaveWorkerUpdate(item.codigo_expedicion)}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5 text-[#F5E626]" />
                            <span>{savingCode === item.codigo_expedicion ? 'Desant...' : 'Desar a Excel'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCode(null)}
                            className="py-2 px-3 rounded-lg border border-slate-300 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel·lar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                          <span>Progrés lliurament</span>
                          <span className="font-bold text-[#14360E]">{st.percent}%</span>
                        </div>
                        <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                          <div className={`h-full rounded-full transition-all duration-500 ${st.bar}`} style={{ width: `${st.percent}%` }} />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigateSpa(`/tracking?code=${encodeURIComponent(item.codigo_expedicion)}`)}
                            className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-[#2E741B] hover:text-white border border-[#2E741B]/30 text-[#2E741B] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>Fitxa Tracking</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          {isWorker && (
                            <button
                              type="button"
                              onClick={() => openEditor(item)}
                              className="py-2 px-3 rounded-lg bg-[#173E0D] hover:bg-[#2E741B] text-[#F5E626] text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ClipboardEdit className="w-3.5 h-3.5" />
                              <span>Actualitzar estat</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Eines Ràpides i Perfil d'Empresa / Assistència QP */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#2E741B]/20 p-6 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#2E741B]" />
              Dades del Compte
            </span>
            <p className="text-sm font-bold text-[#14360E]">{session.usuari} &middot; {session.empresa}</p>
            {session.email ? (
              <p className="text-xs font-mono text-slate-600 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#2E741B]" />
                {session.email}
              </p>
            ) : (
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2E741B]" />
                Sessió verificada al navegador
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#2E741B]/20 p-6 flex flex-col justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ThermometerSnowflake className="w-4 h-4 text-[#2E741B]" />
                Reserva de Camió ATP FRC
              </span>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {isWorker
                  ? 'Crea noves ordres de transport i sincronitza-les directament a la fila 1 de SheetDB.'
                  : `El cotitzador s’omplirà automàticament amb el nom de ${session.empresa}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateSpa('/', 'cotizador')}
              className="text-xs font-extrabold text-[#2E741B] hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
            >
              Anar al Cotitzador <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#2E741B]/20 p-6 flex flex-col justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4 text-[#2E741B]" />
                Soporte QP &amp; Incidències 24h
              </span>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Contacta amb el centre operatiu d’Espanya o envia una consulta tècnica al departament de qualitat GDP.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateSpa('/', 'contacto')}
              className="text-xs font-extrabold text-[#2E741B] hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
            >
              Obrir Formulari de Contacte <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </main>

      <MedicamFooter lang={lang} />
    </div>
  );
}
