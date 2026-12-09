'use client';

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  User,
  Building2,
  LogOut,
  ShieldCheck,
  Truck,
  ArrowRight,
  ThermometerSnowflake,
  CheckCircle2,
  Search,
  MapPin,
  Warehouse,
  RefreshCw,
  ClipboardEdit,
  Plus,
  Save,
  X,
  BriefcaseMedical,
  AlertCircle,
  KeyRound,
  Mail,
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
  verifyGoogleUserInSheetDB,
  MedicamUserSession,
} from '../../utils/authSession';
import { auth } from '../../firebase';

const SHEETDB_BASE_URL = 'https://sheetdb.io/api/v1/fst1vl3p3sehx';
const SHEETDB_FULL2_URL = `${SHEETDB_BASE_URL}?sheet=Full%202`;

interface ShipmentRecord {
  codigo_expedicion: string;
  empresa: string;
  origen: string;
  destino: string;
  status: string;
  location: string;
  eta: string;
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
  const [accessConfirmed, setAccessConfirmed] = useState<boolean>(() => {
    const initial = getAuthSession();
    return Boolean(initial && initial.authProvider !== 'google');
  });
  const [activeSheetParam, setActiveSheetParam] = useState<'Full 2' | null>(null);
  const [shipments, setShipments] = useState<ShipmentRecord[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filtres i cerca
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('tots');

  // Edició d'estat (només administrador)
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('En trànsit');
  const [editLocation, setEditLocation] = useState('');
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Alta de nova expedició (només administrador)
  const [showAddForm, setShowAddForm] = useState(false);
  const [creatingRow, setCreatingRow] = useState(false);
  const [newRow, setNewRow] = useState<ShipmentRecord>({
    codigo_expedicion: '',
    empresa: '',
    origen: 'BCN · Barcelona (ZAL Pharma)',
    destino: 'MAD · Madrid (Hub Central)',
    status: 'En magatzem',
    location: 'Muelle Climatizado · Barcelona ZAL',
    eta: '8h trànsit carretera',
  });

  // Protecció estricta immediata: si NO existeix medicam_user al localStorage, redirigeix a /login sense mostrar res.
  // Si és sessió de Google, confirma abans amb Firebase Auth + SheetDB que autoritzat === 'SI'.
  useLayoutEffect(() => {
    const active = getAuthSession();
    if (!active || (!active.usuari && !active.email)) {
      setSession(null);
      setAccessConfirmed(false);
      navigateSpa('/login');
      return;
    }
    setSession(active);

    if (active.authProvider !== 'google') {
      setAccessConfirmed(true);
      return;
    }

    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return;
      if (!firebaseUser || !firebaseUser.email) {
        clearAuthSession();
        setSession(null);
        setAccessConfirmed(false);
        navigateSpa('/login');
        return;
      }

      const verification = await verifyGoogleUserInSheetDB({
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        uid: firebaseUser.uid,
      });

      if (cancelled) return;

      if (!verification.authorized || !verification.session) {
        try {
          await signOut(auth);
        } catch {
          // Ignorar error de tancament
        }
        clearAuthSession();
        setSession(null);
        setAccessConfirmed(false);
        navigateSpa('/login');
        return;
      }

      saveAuthSession(verification.session);
      setSession(verification.session);
      setAccessConfirmed(true);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const roleLower = (session?.rol || 'client').trim().toLowerCase();
  const isAdmin = roleLower === 'administrador' || roleLower === 'admin';
  const isStaff = isAdmin || roleLower === 'treballador';

  const loadShipments = async (activeSession: MedicamUserSession, staffMode: boolean) => {
    setLoadingShipments(true);
    setLoadError(null);
    try {
      let rows: unknown = null;
      let resolvedSheet: 'Full 2' | null = 'Full 2';

      // 1. Intentar llegir ?sheet=Full%202
      try {
        const resFull2 = await fetch(SHEETDB_FULL2_URL, { cache: 'no-store' });
        const jsonFull2 = await resFull2.json();
        if (resFull2.ok && Array.isArray(jsonFull2) && jsonFull2.length > 0) {
          rows = jsonFull2;
        }
      } catch {
        // Fallback a la pestanya principal
      }

      // 2. Fallback a la pestanya principal sense paràmetre ?sheet
      if (!Array.isArray(rows)) {
        resolvedSheet = null;
        const resMain = await fetch(SHEETDB_BASE_URL, { cache: 'no-store' });
        const jsonMain = await resMain.json();
        if (resMain.ok && Array.isArray(jsonMain)) {
          rows = jsonMain;
        }
      }

      if (!Array.isArray(rows)) {
        setShipments([]);
        setLoadError("No s'han pogut carregar les expedicions des de SheetDB.");
        return;
      }

      setActiveSheetParam(resolvedSheet);

      const normalized: ShipmentRecord[] = rows
        .filter((r: Record<string, unknown>) => String(r.codigo_expedicion ?? '').trim() !== '')
        .map((r: Record<string, unknown>) => ({
          codigo_expedicion: String(r.codigo_expedicion ?? '').trim(),
          empresa: String(r.empresa ?? '').trim(),
          origen: String(r.origen ?? '').trim(),
          destino: String(r.destino ?? '').trim(),
          status: String(r.status ?? '').trim(),
          location: String(r.location ?? '').trim(),
          eta: String(r.eta ?? '').trim(),
        }));

      if (staffMode) {
        // Administrador o Treballador: veuen TOTES les expedicions de l'Excel
        setShipments(normalized);
      } else {
        // Client: filtra ÚNICAMENT les expedicions on empresa coincideix (sense majúscules/minúscules)
        const userEmpresa = activeSession.empresa.trim().toLowerCase();
        setShipments(
          normalized.filter(
            (row) => row.empresa.trim().toLowerCase() === userEmpresa && userEmpresa !== ''
          )
        );
      }
    } catch {
      setLoadError('Error de connexió amb SheetDB.');
    } finally {
      setLoadingShipments(false);
    }
  };

  useEffect(() => {
    if (!session || !accessConfirmed) return;
    loadShipments(session, isStaff);
  }, [session, accessConfirmed, isStaff]);

  const handleSortir = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignorar si no hi havia sessió de Firebase activa
    }
    clearAuthSession();
    navigateSpa('/login');
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('lliur') || s.includes('entregad') || s.includes('delivered')) {
      return { percent: 100, bar: 'bg-green-500', badge: 'bg-green-100 text-green-800 border-green-300' };
    }
    if (s.includes('trànsit') || s.includes('transit') || s.includes('tránsito') || s.includes('ruta')) {
      return { percent: 50, bar: 'bg-blue-500', badge: 'bg-blue-100 text-blue-800 border-blue-300' };
    }
    return { percent: 10, bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800 border-amber-300' };
  };

  const uniqueStatuses = useMemo(() => {
    const set = new Set<string>();
    shipments.forEach((s) => {
      if (s.status) set.add(s.status);
    });
    return Array.from(set);
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return shipments.filter((item) => {
      if (statusFilter !== 'tots' && item.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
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

  const stats = useMemo(() => {
    let magatzem = 0;
    let transit = 0;
    let lliurat = 0;
    shipments.forEach((s) => {
      const pct = getStatusBadge(s.status).percent;
      if (pct === 100) lliurat++;
      else if (pct === 50) transit++;
      else magatzem++;
    });
    return { total: shipments.length, magatzem, transit, lliurat };
  }, [shipments]);

  const handleSaveAdminUpdate = async (codigo: string) => {
    if (!isAdmin) return;
    setSavingCode(codigo);
    setActionFeedback(null);
    const sheetQuery = activeSheetParam ? `?sheet=${encodeURIComponent(activeSheetParam)}` : '';
    try {
      const res = await fetch(
        `${SHEETDB_BASE_URL}/codigo_expedicion/${encodeURIComponent(codigo)}${sheetQuery}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            data: {
              status: editStatus,
              location: editLocation.trim() || 'En ruta · Xarxa MEDICAM',
            },
          }),
        }
      );
      if (!res.ok) throw new Error('Update failed');

      setShipments((prev) =>
        prev.map((row) =>
          row.codigo_expedicion === codigo
            ? { ...row, status: editStatus, location: editLocation.trim() || row.location }
            : row
        )
      );
      setEditingCode(null);
      setActionFeedback({ type: 'ok', text: `Expedició ${codigo} actualitzada correctament a SheetDB.` });
    } catch {
      setActionFeedback({ type: 'err', text: `Error en actualitzar l'expedició ${codigo}.` });
    } finally {
      setSavingCode(null);
    }
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const code = newRow.codigo_expedicion.trim() || `MDC-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const payload: ShipmentRecord = {
      codigo_expedicion: code,
      empresa: newRow.empresa.trim() || 'Hospital / Laboratori',
      origen: newRow.origen.trim(),
      destino: newRow.destino.trim(),
      status: newRow.status.trim(),
      location: newRow.location.trim(),
      eta: newRow.eta.trim(),
    };

    setCreatingRow(true);
    setActionFeedback(null);
    const sheetQuery = activeSheetParam ? `?sheet=${encodeURIComponent(activeSheetParam)}` : '';
    try {
      const res = await fetch(`${SHEETDB_BASE_URL}${sheetQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ data: [payload] }),
      });
      if (!res.ok) throw new Error('Create failed');

      setShipments((prev) => [payload, ...prev]);
      setShowAddForm(false);
      setNewRow({
        codigo_expedicion: '',
        empresa: '',
        origen: 'BCN · Barcelona (ZAL Pharma)',
        destino: 'MAD · Madrid (Hub Central)',
        status: 'En magatzem',
        location: 'Muelle Climatizado · Barcelona ZAL',
        eta: '8h trànsit carretera',
      });
      setActionFeedback({ type: 'ok', text: `Nova expedició ${code} afegida correctament a SheetDB.` });
    } catch {
      setActionFeedback({ type: 'err', text: `No s'ha pogut crear l'expedició ${code}.` });
    } finally {
      setCreatingRow(false);
    }
  };

  // Si no hi ha sessió a medicam_user, no renderitza cap contingut privat
  if (!session) {
    return null;
  }

  // No mostris res de la pantalla interna fins que la validació amb Firebase + Excel sigui confirmada
  if (!accessConfirmed) {
    return (
      <div className="min-h-screen bg-[#F4F7F2] text-[#14360E] flex flex-col justify-between selection:bg-[#F5E626] selection:text-[#14360E]">
        <MedicamHeader lang={lang} setLang={setLang} activeRoute="dashboard" />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="bg-white rounded-2xl border border-[#2E741B]/25 shadow-md px-7 py-6 flex items-center gap-3 text-sm font-bold text-[#14360E]">
            <RefreshCw className="w-5 h-5 animate-spin text-[#2E741B] shrink-0" />
            <span>Verificant l&apos;autorització corporativa a Google Sheets...</span>
          </div>
        </main>
        <MedicamFooter lang={lang} />
      </div>
    );
  }

  const displayName = session.nom || session.usuari;

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#14360E] flex flex-col justify-between selection:bg-[#F5E626] selection:text-[#14360E]">
      <MedicamHeader lang={lang} setLang={setLang} activeRoute="dashboard" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
        {/* Cabecera Personalizada Obligatoria amb Codi Intern de Client */}
        <section className="bg-[#173E0D] clinical-grid-bg text-white rounded-3xl p-6 sm:p-9 border border-[#2E741B] shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#2E741B] border-2 border-[#F5E626] flex items-center justify-center shrink-0">
                {isStaff ? (
                  <BriefcaseMedical className="w-8 h-8 text-[#F5E626]" />
                ) : (
                  <User className="w-8 h-8 text-[#F5E626]" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
                  {session.codiClient && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F5E626] text-[#14360E] font-extrabold shadow-xs">
                      <KeyRound className="w-3.5 h-3.5" />
                      Codi Intern Client: {session.codiClient}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2E741B] border border-[#A3E635]/40 text-[#F5E626] uppercase">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Rol: {session.rol}
                  </span>
                  {session.empresa && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#102C09] border border-white/20 text-white">
                      <Building2 className="w-3.5 h-3.5 text-[#A3E635]" />
                      {session.empresa}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mt-2.5">
                  Benvingut a la teva zona privada, {displayName}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-white/80">
                  <span>
                    Usuari autenticat:{' '}
                    <strong className="text-[#F5E626]">{session.usuari}</strong>
                  </span>
                  {session.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#A3E635]" />
                      <span>{session.email}</span>
                    </span>
                  )}
                  {session.autoritzat === 'SI' && (
                    <span className="inline-flex items-center gap-1 text-[#A3E635] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Client autoritzat
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5E626] hover:bg-[#E5D618] text-[#14360E] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Afegir Expedició</span>
                </button>
              )}

              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => navigateSpa('/', 'cotizador')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5E626] hover:bg-[#E5D618] text-[#14360E] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                >
                  <ThermometerSnowflake className="w-4 h-4" />
                  <span>Nova Cotització</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSortir}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sortir</span>
              </button>
            </div>
          </div>
        </section>

        {/* Formulari d'Alta d'Expedició (només Administrador) */}
        {isAdmin && showAddForm && (
          <section className="bg-white rounded-2xl border-2 border-[#2E741B] p-6 shadow-lg">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <h2 className="text-lg font-extrabold text-[#14360E] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#2E741B]" />
                Registrar Nova Expedició a SheetDB
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#14360E] mb-1">codigo_expedicion</label>
                <input
                  type="text"
                  value={newRow.codigo_expedicion}
                  onChange={(e) => setNewRow({ ...newRow, codigo_expedicion: e.target.value })}
                  placeholder="MDC-2026-9901 (o automàtic)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] font-mono text-[#14360E]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#14360E] mb-1">empresa *</label>
                <input
                  type="text"
                  required
                  value={newRow.empresa}
                  onChange={(e) => setNewRow({ ...newRow, empresa: e.target.value })}
                  placeholder="Hospital / Laboratori"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#14360E] mb-1">status *</label>
                <select
                  value={newRow.status}
                  onChange={(e) => setNewRow({ ...newRow, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E] font-semibold"
                >
                  <option value="En magatzem">En magatzem</option>
                  <option value="En trànsit">En trànsit</option>
                  <option value="Lliurat">Lliurat</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#14360E] mb-1">origen *</label>
                <input
                  type="text"
                  required
                  value={newRow.origen}
                  onChange={(e) => setNewRow({ ...newRow, origen: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#14360E] mb-1">destino *</label>
                <input
                  type="text"
                  required
                  value={newRow.destino}
                  onChange={(e) => setNewRow({ ...newRow, destino: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#14360E] mb-1">location *</label>
                <input
                  type="text"
                  required
                  value={newRow.location}
                  onChange={(e) => setNewRow({ ...newRow, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#14360E] mb-1">eta *</label>
                <input
                  type="text"
                  required
                  value={newRow.eta}
                  onChange={(e) => setNewRow({ ...newRow, eta: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F4F7F2] text-[#14360E]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creatingRow}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#F5E626]" />
                  <span>{creatingRow ? 'Guardant...' : 'Crear Expedició'}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Mètriques en temps real */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div className="bg-white rounded-2xl border border-[#2E741B]/20 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#2E741B]" />
              {isStaff ? 'Total Expedicions' : 'Expedicions Empresa'}
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-[#14360E]">{stats.total}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {isStaff ? 'Totes les empreses de MEDICAM' : session.empresa}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-amber-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <Warehouse className="w-4 h-4 text-amber-600" />
              En magatzem (10%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-amber-700">{stats.magatzem}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">Càmera GDP / Preparació</span>
          </div>

          <div className="bg-white rounded-2xl border border-blue-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" />
              En trànsit (50%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-blue-700">{stats.transit}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">Camions en ruta ATP FRC</span>
          </div>

          <div className="bg-white rounded-2xl border border-green-300/70 p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              Lliurats (100%)
            </span>
            <p className="mt-2 text-3xl font-mono font-extrabold text-green-700">{stats.lliurat}</p>
            <span className="text-[11px] text-slate-500 mt-1 block">Entregats a farmàcia</span>
          </div>
        </section>

        {/* Panell / Taula d'Expedicions filtrada segons Rol i Empresa */}
        <section className="bg-white rounded-3xl border border-[#2E741B]/20 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <span className="text-xs font-bold text-[#2E741B] uppercase tracking-wider">
                {isStaff
                  ? 'Panell Global d’Operacions MEDICAM'
                  : `Expedicions Exclusives de ${session.empresa}`}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#14360E] mt-1">
                {isStaff
                  ? 'Registre complet d’expedicions (SheetDB)'
                  : 'Estat en temps real dels teus enviaments'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => loadShipments(session, isStaff)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#2E741B]/25 text-xs font-bold text-[#2E741B] hover:bg-[#F4F7F2] transition-colors self-start md:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingShipments ? 'animate-spin' : ''}`} />
              <span>Recarregar dades</span>
            </button>
          </div>

          {actionFeedback && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                actionFeedback.type === 'ok'
                  ? 'bg-[#2E741B]/10 border-[#2E741B]/30 text-[#14360E]'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {actionFeedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-[#2E741B] shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{actionFeedback.text}</span>
            </div>
          )}

          {loadError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Buscador i Filtres per Estat */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#2E741B] absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isStaff
                    ? 'Cercar per codi, empresa, origen, destí o ubicació...'
                    : 'Cercar per codi, origen o destí...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F4F7F2] border border-[#2E741B]/20 text-xs sm:text-sm text-[#14360E] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E741B] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter('tots')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === 'tots'
                    ? 'bg-[#2E741B] text-white'
                    : 'bg-[#F4F7F2] text-[#14360E] hover:bg-slate-200/70'
                }`}
              >
                Tots
              </button>
              {uniqueStatuses.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter.toLowerCase() === st.toLowerCase()
                      ? 'bg-[#2E741B] text-white'
                      : 'bg-[#F4F7F2] text-[#14360E] hover:bg-slate-200/70'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loadingShipments ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Consultant expedicions en viu a SheetDB...
            </div>
          ) : filteredShipments.length === 0 ? (
            <div className="py-10 text-center space-y-3 bg-[#F4F7F2] rounded-2xl border border-dashed border-[#2E741B]/30 p-6">
              <p className="text-sm text-slate-600">
                {shipments.length === 0
                  ? isStaff
                    ? 'No hi ha expedicions registrades a SheetDB.'
                    : `No s’han trobat expedicions per a l’empresa "${session.empresa}".`
                  : 'Cap expedició coincideix amb els criteris de cerca o filtre.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#2E741B]/20">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#173E0D] text-white font-mono">
                  <tr>
                    <th className="py-3 px-4">Codi</th>
                    <th className="py-3 px-4">Empresa</th>
                    <th className="py-3 px-4">Ruta (Origen &rarr; Destí)</th>
                    <th className="py-3 px-4">Ubicació Actual</th>
                    <th className="py-3 px-4">Estat</th>
                    <th className="py-3 px-4">ETA</th>
                    <th className="py-3 px-4 text-right">Accions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredShipments.map((item, idx) => {
                    const meta = getStatusBadge(item.status);
                    const isEditing = editingCode === item.codigo_expedicion;
                    return (
                      <tr key={item.codigo_expedicion + idx} className="hover:bg-[#F4F7F2]/60 align-top">
                        <td className="py-3.5 px-4 font-mono font-extrabold text-[#14360E] whitespace-nowrap">
                          {item.codigo_expedicion}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#14360E]">{item.empresa}</td>
                        <td className="py-3.5 px-4 text-slate-700 min-w-[200px]">
                          <div className="flex items-start gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#2E741B] shrink-0 mt-0.5" />
                            <span>
                              {item.origen} &rarr; {item.destino}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 min-w-[180px]">
                          {isAdmin && isEditing ? (
                            <input
                              type="text"
                              value={editLocation}
                              onChange={(e) => setEditLocation(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-md border border-[#2E741B] bg-[#F4F7F2] text-xs"
                            />
                          ) : (
                            item.location
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isAdmin && isEditing ? (
                            <select
                              value={editStatus}
                              onChange={(e) => setEditStatus(e.target.value)}
                              className="px-2.5 py-1.5 rounded-md border border-[#2E741B] bg-[#F4F7F2] text-xs font-bold"
                            >
                              <option value="En magatzem">En magatzem</option>
                              <option value="En trànsit">En trànsit</option>
                              <option value="Lliurat">Lliurat</option>
                            </select>
                          ) : (
                            <div className="space-y-1.5">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold border ${meta.badge}`}>
                                {item.status}
                              </span>
                              <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full ${meta.bar}`} style={{ width: `${meta.percent}%` }} />
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600 min-w-[150px]">{item.eta}</td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {isAdmin && isEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={savingCode === item.codigo_expedicion}
                                  onClick={() => handleSaveAdminUpdate(item.codigo_expedicion)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#2E741B] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5 text-[#F5E626]" />
                                  <span>{savingCode === item.codigo_expedicion ? '...' : 'Desar'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCode(null)}
                                  className="px-2 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                                >
                                  Cancel·lar
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateSpa(`/tracking?code=${encodeURIComponent(item.codigo_expedicion)}`)
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F4F7F2] hover:bg-[#2E741B] hover:text-white border border-[#2E741B]/25 text-[#2E741B] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <span>Tracking</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCode(item.codigo_expedicion);
                                      setEditStatus(item.status || 'En magatzem');
                                      setEditLocation(item.location || '');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#173E0D] hover:bg-[#2E741B] text-[#F5E626] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <ClipboardEdit className="w-3 h-3" />
                                    <span>Editar</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <MedicamFooter lang={lang} />
    </div>
  );
}
