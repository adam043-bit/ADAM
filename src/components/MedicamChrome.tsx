import React, { useEffect, useState } from 'react';
import {
  HeartPulse,
  Mail,
  Phone,
  GraduationCap,
  Globe,
  Cross,
  Menu,
  X,
  MapPin,
  Cookie,
  ShieldCheck,
  User,
  LogIn,
} from 'lucide-react';
import { HUB_NETWORK } from '../data/pharmaData';
import { AUTH_CHANGE_EVENT, getAuthSession, MedicamUserSession } from '../utils/authSession';

export type LangCode = 'es' | 'ca' | 'en';
export type LegalModalType = 'gdp' | 'atp' | 'privacidad' | 'cookies' | null;

export const UI_COPY = {
  es: {
    deskStatus: 'Centro Operativo España activo',
    operacionesLabel: 'Tráfico:',
    navServices: 'Servicios',
    navCorridors: 'Rutas España',
    navSpectrum: 'Cadena de Frío',
    navFleet: 'Flota',
    navQuote: 'Cotizador',
    navTracking: 'Seguimiento',
    trackCta: 'Rastrear Camión',
    heroEyebrow: 'medicam.cat · Red Oficial de Transporte Sanitario en España · ATP FRC & AEMPS',
    heroTitle: 'ENTREGA DE MEDICAMENTOS HOSPITALARIOS EN CAMIÓN FRIGORÍFICO',
    heroHighlight: 'Servicio Continuo Península y Baleares · -196 °C a +25 °C',
    heroPrimaryCta: 'Cotizar Envío en Camión',
    heroSecondaryCta: 'Rastrear Expedición',
    academicNotice: 'Web Académica · Proyecto educativo',
    trackingBadge: 'Trazabilidad Farmacéutica · Cadena de Frío',
    trackingTitle: 'Localitza el teu enviament',
    trackingSubtitle:
      'Introduce el código de expedición facilitado por MEDICAM para consultar en tiempo real el origen, destino, ubicación actual y el estado de entrega del camión frigorífico.',
    trackingPlaceholder: 'Introduce tu código de expedición...',
    trackingBtn: 'Cercar',
    trackingSearching: 'Cercant...',
    trackingNotFound: 'Codi no trobat',
    trackingNotFoundSub:
      'Verifica que el código introducido coincida exactamente con tu comprobante de expedición.',
  },
  ca: {
    deskStatus: 'Centre Operatiu Espanya actiu',
    operacionesLabel: 'Tràfic:',
    navServices: 'Serveis',
    navCorridors: 'Rutes Espanya',
    navSpectrum: 'Cadena de Fred',
    navFleet: 'Flota',
    navQuote: 'Cotitzador',
    navTracking: 'Seguiment',
    trackCta: 'Rastrejar Camió',
    heroEyebrow: 'medicam.cat · Xarxa Oficial de Transport Sanitari a Espanya · ATP FRC & AEMPS',
    heroTitle: 'LLIURAMENT DE MEDICAMENTS HOSPITALARIS EN CAMIÓ FRIGORÍFIC',
    heroHighlight: 'Servei Continu Península i Balears · -196 °C a +25 °C',
    heroPrimaryCta: 'Demanar Cotització',
    heroSecondaryCta: 'Rastrejar Expedició',
    academicNotice: 'Web Acadèmica · Projecte educatiu',
    trackingBadge: 'Traçabilitat Farmacèutica · Cadena de Fred',
    trackingTitle: 'Localitza el teu enviament',
    trackingSubtitle:
      "Introdueix el codi d'expedició facilitat per MEDICAM per consultar en temps real l'origen, destí, ubicació actual i l'estat de lliurament del camió frigorífic.",
    trackingPlaceholder: "Escriu el teu codi d'expedició...",
    trackingBtn: 'Cercar',
    trackingSearching: 'Cercant...',
    trackingNotFound: 'Codi no trobat',
    trackingNotFoundSub:
      "Verifica que el codi introduït coincideixi exactament amb el teu comprovant d'expedició.",
  },
  en: {
    deskStatus: 'Spain Pharma Operations Desk active',
    operacionesLabel: 'Traffic:',
    navServices: 'Services',
    navCorridors: 'Spain Routes',
    navSpectrum: 'Cold Chain',
    navFleet: 'Fleet',
    navQuote: 'Quote',
    navTracking: 'Tracking',
    trackCta: 'Track Truck',
    heroEyebrow: 'medicam.cat · Official Spanish Pharma Road Network · ATP FRC & AEMPS',
    heroTitle: 'HOSPITAL MEDICATION DELIVERY BY REFRIGERATED PHARMA TRUCK',
    heroHighlight: '24h Iberian & Balearic Coverage · -196 °C to +25 °C',
    heroPrimaryCta: 'Request Road Quote',
    heroSecondaryCta: 'Track Shipment',
    academicNotice: 'Academic Website · Educational project',
    trackingBadge: 'Pharmaceutical Traceability · Cold Chain',
    trackingTitle: 'Localitza el teu enviament',
    trackingSubtitle:
      'Enter your MEDICAM tracking code to check real-time origin, destination, current road location, and delivery progress.',
    trackingPlaceholder: 'Enter your tracking code...',
    trackingBtn: 'Cercar',
    trackingSearching: 'Searching...',
    trackingNotFound: 'Codi no trobat',
    trackingNotFoundSub:
      'Please verify that the code matches your shipment confirmation exactly.',
  },
} as const;

export function navigateSpa(path: string, hashId?: string) {
  if (typeof window === 'undefined') return;
  const currentPath = window.location.pathname;
  const cleanTargetPath = path.split('?')[0];
  const isCurrentHome =
    !currentPath.startsWith('/tracking') &&
    !currentPath.startsWith('/login') &&
    !currentPath.startsWith('/dashboard');
  const isSamePath =
    cleanTargetPath === '/'
      ? isCurrentHome
      : currentPath === cleanTargetPath && !path.includes('?');

  if (!isSamePath) {
    if (window.history?.pushState) {
      window.history.pushState({}, '', hashId ? `${path}#${hashId}` : path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = hashId ? `${path}#${hashId}` : path;
      return;
    }
  }

  if (hashId) {
    setTimeout(() => {
      document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth' });
    }, isSamePath ? 0 : 90);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function PharmacyChaliceEmblem({ dark = false }: { dark?: boolean }) {
  const strokeColor = dark ? '#FFFFFF' : '#14360E';
  const accentColor = dark ? '#F5E626' : '#2E741B';
  return (
    <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 shrink-0" aria-hidden="true">
      <circle cx="22" cy="24" r="14" stroke={strokeColor} strokeWidth="2.3" />
      <circle cx="22" cy="24" r="6" stroke={strokeColor} strokeWidth="2" />
      <path d="M16 32V24C16 20.7 18.7 18 22 18C25.3 18 28 20.7 28 24V32" stroke={strokeColor} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M14.5 11.5H29.5C28.5 15.5 25.5 17.8 22 17.8C18.5 17.8 15.5 15.5 14.5 11.5Z" stroke={strokeColor} strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M22 11.5V6.5C22 4.8 23.6 3.8 25.4 4.3C27 4.7 27.6 6.2 26.8 7.6C25.9 9 23.2 9.4 22 11.5Z" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="24" r="2.2" fill={accentColor} />
    </svg>
  );
}

interface HeaderProps {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  activeRoute?: 'home' | 'tracking' | 'login' | 'dashboard';
}

export function MedicamHeader({ lang, setLang, activeRoute = 'home' }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [session, setSession] = useState<MedicamUserSession | null>(() => getAuthSession());
  const t = UI_COPY[lang];

  useEffect(() => {
    const syncAuth = () => setSession(getAuthSession());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleSectionNav = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigateSpa('/', sectionId);
  };

  const handleTrackingNav = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigateSpa('/tracking');
  };

  const handleAuthNav = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigateSpa(session ? '/dashboard' : '/login');
  };

  const authBtnLabel = session
    ? session.codiClient || session.nom || session.usuari
    : lang === 'en'
      ? 'Login'
      : 'Entrar';

  return (
    <>
      {/* BARRA SUPERIOR OPERATIVA EN UNA SOLA LÍNEA HORIZONTAL */}
      <div className="bg-[#173E0D] text-white border-b border-[#2E741B] text-[11px] xl:text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3 flex-nowrap whitespace-nowrap overflow-x-auto">
          <div className="flex items-center gap-2.5 lg:gap-3.5 flex-nowrap whitespace-nowrap shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[#F5E626] font-semibold whitespace-nowrap">
              <HeartPulse className="w-3.5 h-3.5 text-[#F5E626] shrink-0" />
              <span>{t.deskStatus}</span>
            </span>
            <span aria-hidden="true" className="text-white/30">|</span>
            <a
              href="mailto:operacions@medicam.cat"
              className="inline-flex items-center gap-1.5 text-white/90 hover:text-[#F5E626] transition-colors font-mono whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
              <span>operacions@medicam.cat</span>
            </a>
            <span aria-hidden="true" className="text-white/30 hidden md:inline">|</span>
            <a
              href="tel:+34932458800"
              className="hidden md:inline-flex items-center gap-1.5 text-white/90 hover:text-[#F5E626] transition-colors font-mono whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
              <span className="font-sans text-white/80">{t.operacionesLabel}</span>
              <strong className="text-white">+34 932 45 88 00</strong>
            </a>
          </div>

          <div className="flex items-center gap-2.5 lg:gap-3.5 flex-nowrap whitespace-nowrap shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[#F5E626] font-semibold whitespace-nowrap">
              <GraduationCap className="w-3.5 h-3.5 text-[#F5E626] shrink-0" />
              <span>{t.academicNotice}</span>
            </span>
            <div className="inline-flex items-center gap-1 bg-[#102C09] border border-[#2E741B] rounded-md p-0.5 shrink-0">
              <Globe className="w-3.5 h-3.5 text-[#A3E635] ml-1.5 mr-0.5 shrink-0" />
              {(['ca', 'es', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded transition-colors cursor-pointer whitespace-nowrap ${
                    lang === code ? 'bg-[#F5E626] text-[#14360E]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CABECERA BLANCA INSTITUCIONAL CON EMBLEMA COPA DE HIGÍA */}
      <header className="sticky top-0 z-40 bg-white border-b-2 border-[#2E741B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="/"
            onClick={(e) => handleSectionNav(e, 'inicio')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <PharmacyChaliceEmblem />
            <span className="text-xl font-extrabold tracking-tight text-[#14360E]">
              MEDICAM
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#2E5426]">
            <a
              href="/#servicios"
              onClick={(e) => handleSectionNav(e, 'servicios')}
              className="hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navServices}
            </a>
            <a
              href="/#corredores"
              onClick={(e) => handleSectionNav(e, 'corredores')}
              className="hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCorridors}
            </a>
            <a
              href="/#espectro"
              onClick={(e) => handleSectionNav(e, 'espectro')}
              className="hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navSpectrum}
            </a>
            <a
              href="/#flota"
              onClick={(e) => handleSectionNav(e, 'flota')}
              className="hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navFleet}
            </a>
            <a
              href="/#cotizador"
              onClick={(e) => handleSectionNav(e, 'cotizador')}
              className="hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navQuote}
            </a>
            <a
              href="/tracking"
              onClick={handleTrackingNav}
              className={`hover:text-[#2E741B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeRoute === 'tracking' ? 'text-[#2E741B] font-extrabold underline underline-offset-4' : ''
              }`}
            >
              {t.navTracking}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={session ? '/dashboard' : '/login'}
              onClick={handleAuthNav}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                activeRoute === 'login' || activeRoute === 'dashboard'
                  ? 'bg-[#F4F7F2] border-[#2E741B] text-[#14360E]'
                  : 'border-[#2E741B]/35 text-[#14360E] hover:bg-[#F4F7F2]'
              }`}
            >
              {session ? (
                <User className="w-3.5 h-3.5 text-[#2E741B]" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-[#2E741B]" />
              )}
              <span className="max-w-[96px] truncate">{authBtnLabel}</span>
            </a>

            <a
              href="/tracking"
              onClick={handleTrackingNav}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Cross className="w-4 h-4 text-[#F5E626]" />
              {t.trackCta}
            </a>

            <button
              type="button"
              aria-label="Abrir menú"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-[#14360E] hover:bg-[#F4F7F2] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2">
            {[
              { id: 'servicios', label: t.navServices },
              { id: 'corredores', label: t.navCorridors },
              { id: 'espectro', label: t.navSpectrum },
              { id: 'flota', label: t.navFleet },
              { id: 'cotizador', label: t.navQuote },
              { id: 'contacto', label: t.navTracking === 'Seguiment' ? 'Contacte' : t.navTracking === 'Tracking' ? 'Contact' : 'Contacto' },
            ].map((item) => (
              <a
                key={item.id}
                href={`/#${item.id}`}
                onClick={(e) => handleSectionNav(e, item.id)}
                className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-[#14360E] hover:bg-[#F4F7F2]"
              >
                {item.label}
              </a>
            ))}
            <a
              href={session ? '/dashboard' : '/login'}
              onClick={handleAuthNav}
              className="block px-3 py-2.5 rounded-lg text-sm font-bold text-[#14360E] bg-[#F4F7F2] border border-[#2E741B]/25"
            >
              {session ? `Perfil (${session.usuari})` : 'Entrar / Accés Usuaris'}
            </a>
            <a
              href="/tracking"
              onClick={handleTrackingNav}
              className="block px-3 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2E741B]"
            >
              {t.navTracking} · {t.trackCta}
            </a>
          </div>
        )}
      </header>
    </>
  );
}

export function MedicamFooter({ lang }: { lang: LangCode }) {
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [cookieChoice, setCookieChoice] = useState<string | null>(() => {
    if (typeof window === 'undefined') return 'pending';
    return window.localStorage.getItem('medicam_cookies_consent');
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCookieChoice(window.localStorage.getItem('medicam_cookies_consent'));
    }
  }, []);

  const acceptCookies = (choice: 'all' | 'essential') => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('medicam_cookies_consent', choice);
    }
    setCookieChoice(choice);
  };

  const t = UI_COPY[lang];

  return (
    <>
      <footer className="bg-[#173E0D] text-white/90 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <PharmacyChaliceEmblem dark />
                <span className="text-xl font-extrabold text-white tracking-tight">MEDICAM</span>
                <span className="text-xs font-mono text-[#F5E626] ml-1 font-bold">medicam.cat</span>
              </div>
              <p className="text-xs text-white/80 leading-relaxed">
                Operador español de transporte en camión frigorífico ATP Clase FRC especializado exclusivamente en logística farmacéutica y hospitalaria en toda España.
              </p>

              <div className="pt-2 space-y-2 text-xs font-mono bg-[#215314] p-4 rounded-xl border border-white/15">
                <div className="text-white flex items-center justify-between gap-2">
                  <span className="font-sans text-white/80">Atención General:</span>
                  <a href="mailto:info@medicam.cat" className="text-[#F5E626] hover:underline">info@medicam.cat</a>
                </div>
                <div className="text-white flex items-center justify-between gap-2">
                  <span className="font-sans text-white/80">Operaciones y Tráfico:</span>
                  <a href="mailto:operacions@medicam.cat" className="text-[#F5E626] hover:underline">operacions@medicam.cat</a>
                </div>
                <div className="text-white flex items-center justify-between gap-2">
                  <span className="font-sans text-white/80">Cotizaciones y Ventas:</span>
                  <a href="mailto:comercial@medicam.cat" className="text-[#A3E635] hover:underline">comercial@medicam.cat</a>
                </div>
                <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                  <span className="font-sans text-white/80">Teléfono Central:</span>
                  <strong className="text-white">+34 932 45 88 00</strong>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {HUB_NETWORK.map((hub) => (
                <div key={hub.region}>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#F5E626]" />
                    {hub.region}
                  </h4>
                  <p className="text-xs font-mono text-[#F5E626] mb-1.5">{hub.ciudades}</p>
                  <p className="text-xs text-white/80 leading-relaxed">{hub.detalle}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75">
            <div className="flex flex-wrap items-center gap-3">
              <span>&copy; 2026 MEDICAM (medicam.cat).</span>
              <span aria-hidden="true">·</span>
              <strong className="text-[#F5E626]">{t.academicNotice}</strong>
              <span aria-hidden="true">·</span>
              <span>Transporte Farmacéutico España · ATP FRC · AEMPS · EU GDP</span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <a
                href="/tracking"
                onClick={(e) => {
                  e.preventDefault();
                  navigateSpa('/tracking');
                }}
                className="font-bold text-[#F5E626] hover:underline"
              >
                {t.navTracking}
              </a>
              <button type="button" onClick={() => setLegalModal('privacidad')} className="hover:text-[#F5E626] transition-colors cursor-pointer">
                Política de Privacidad
              </button>
              <button type="button" onClick={() => setLegalModal('cookies')} className="hover:text-[#F5E626] transition-colors cursor-pointer">
                Política de Cookies
              </button>
              <button type="button" onClick={() => setLegalModal('gdp')} className="hover:text-[#F5E626] transition-colors cursor-pointer">
                Manual Calidad GDP
              </button>
              <button type="button" onClick={() => setLegalModal('atp')} className="hover:text-[#F5E626] transition-colors cursor-pointer">
                Condiciones ATP FRC
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Modal Legal (Privacidad, Cookies, GDP, ATP FRC) */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-[#173E0D]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#2E741B]/30 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#14360E] flex items-center gap-2">
                {legalModal === 'cookies' && <Cookie className="w-4 h-4 text-[#2E741B]" />}
                {legalModal === 'privacidad' && <ShieldCheck className="w-4 h-4 text-[#2E741B]" />}
                <span>
                  {legalModal === 'gdp' && 'Manual de Calidad GDP Carretera (AEMPS / 2013/C 343/01)'}
                  {legalModal === 'atp' && 'Condiciones Generales de Transporte Terrestre ATP FRC'}
                  {legalModal === 'privacidad' && 'Política de Privacidad y Protección de Datos'}
                  {legalModal === 'cookies' && 'Política de Cookies (medicam.cat)'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 text-xs text-slate-600 space-y-3 leading-relaxed">
              {legalModal === 'privacidad' && (
                <>
                  <p>
                    <strong>Responsable del proyecto:</strong> MEDICAM (medicam.cat) — Web académica educativa sin actividad comercial real ni prestación efectiva de transporte sanitario.
                  </p>
                  <p>
                    <strong>Finalidad y tratamiento (RGPD / LOPDGDD):</strong> Los datos introducidos en el Cotizador y en el Formulario de Contacto (nombre, centro/empresa, correo electrónico y consulta) se utilizan exclusivamente para simular solicitudes de logística farmacéutica mediante Formspree y registrar el estado de seguimiento educativo en SheetDB.
                  </p>
                  <p>
                    <strong>Conservación y derechos:</strong> No se ceden datos a terceros comerciales ni se realizan transferencias publicitarias. Puedes solicitar la supresión de cualquier registro de prueba escribiendo a <strong>info@medicam.cat</strong>.
                  </p>
                </>
              )}
              {legalModal === 'cookies' && (
                <>
                  <p>
                    <strong>¿Qué cookies utiliza esta web?</strong> MEDICAM utiliza únicamente almacenamiento técnico esencial en el navegador (<code>localStorage</code>) para recordar tu preferencia de consentimiento de cookies y mantener una navegación fluida entre secciones y el módulo de seguimiento.
                  </p>
                  <p>
                    <strong>Cookies analíticas o publicitarias:</strong> Esta web académica <strong>no instala</strong> cookies publicitarias, de rastreo comercial ni perfiles de terceros.
                  </p>
                  <p>
                    <strong>Gestión del consentimiento:</strong> Puedes aceptar o limitar al mínimo técnico el uso de cookies en el banner inferior o eliminando los datos del sitio desde la configuración de tu navegador.
                  </p>
                </>
              )}
              {legalModal === 'gdp' && (
                <p>
                  Toda la flota simulada de camiones frigoríficos de MEDICAM (medicam.cat) en España sigue las directrices europeas y nacionales de Buenas Prácticas de Distribución de medicamentos supervisadas por la AEMPS y Persona Cualificada (QP).
                </p>
              )}
              {legalModal === 'atp' && (
                <p>
                  Los transportes nacionales por carretera descritos en este proyecto académico operan bajo el estándar ATP Clase FRC, LOTT y seguridad TAPA TSR-1. Buzón operativo simulado: operacions@medicam.cat.
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              {legalModal === 'cookies' && (
                <button
                  type="button"
                  onClick={() => {
                    acceptCookies('all');
                    setLegalModal(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#F5E626] hover:bg-[#E5D618] text-[#14360E] text-xs font-extrabold cursor-pointer"
                >
                  Aceptar Cookies
                </button>
              )}
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg bg-[#2E741B] hover:bg-[#225814] text-white text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner de Aceptación de Cookies */}
      {cookieChoice === null && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto bg-[#173E0D] text-white border border-[#A3E635]/45 rounded-2xl p-4 sm:p-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#2E741B] border border-[#F5E626]/40 flex items-center justify-center shrink-0">
                <Cookie className="w-5 h-5 text-[#F5E626]" />
              </div>
              <div className="text-xs leading-relaxed">
                <strong className="text-white block text-sm">Uso de Cookies en MEDICAM (medicam.cat)</strong>
                <span className="text-white/85">
                  Utilizamos cookies técnicas necesarias para recordar tus preferencias en esta web académica educativa.{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('cookies')}
                    className="text-[#F5E626] font-bold underline cursor-pointer"
                  >
                    Ver Política de Cookies
                  </button>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => acceptCookies('essential')}
                className="px-3.5 py-2 rounded-lg border border-white/30 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                Solo esenciales
              </button>
              <button
                type="button"
                onClick={() => acceptCookies('all')}
                className="px-4 py-2 rounded-lg bg-[#F5E626] hover:bg-[#E5D618] text-[#14360E] text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                Aceptar cookies
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
