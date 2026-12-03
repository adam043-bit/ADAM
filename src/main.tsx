import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import TrackingPage from './app/tracking/page.tsx';
import LoginPage from './app/login/page.tsx';
import DashboardPage from './app/dashboard/page.tsx';
import { LangCode } from './components/MedicamChrome.tsx';
import './index.css';

function RootRouter() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [lang, setLang] = useState<LangCode>('es');

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (pathname.startsWith('/tracking')) {
    return <TrackingPage lang={lang} setLang={setLang} />;
  }

  if (pathname.startsWith('/login')) {
    return <LoginPage lang={lang} setLang={setLang} />;
  }

  if (pathname.startsWith('/dashboard')) {
    return <DashboardPage lang={lang} setLang={setLang} />;
  }

  return <App lang={lang} setLang={setLang} />;
}

createRoot(document.getElementById('root')!).render(<RootRouter />);
