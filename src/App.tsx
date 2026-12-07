import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicPortal } from './components/PublicPortal';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_APPS,
  DEFAULT_GALLERY,
  DEFAULT_SITE_CONFIG,
} from './data/defaults';
import { auth, googleProvider } from './firebase';
import { useSeoHead } from './hooks/useSeoHead';
import { checkIsAdmin, fetchPublicPortalData } from './services/portalService';
import type { ActivityPost, AppRelease, GalleryPhoto, SiteConfig } from './types/portal';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return window.location.hash === '#admin' || params.get('view') === 'admin';
}

function PortalApp() {
  const [viewAdmin, setViewAdmin] = useState<boolean>(() => isAdminLocation());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [apps, setApps] = useState<AppRelease[]>(DEFAULT_APPS);
  const [activities, setActivities] = useState<ActivityPost[]>(DEFAULT_ACTIVITIES);
  const [gallery, setGallery] = useState<GalleryPhoto[]>(DEFAULT_GALLERY);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useSeoHead(config, apps, activities, viewAdmin);

  const loadPublicData = useCallback(async () => {
    try {
      const data = await fetchPublicPortalData();
      setConfig(data.config);
      setApps(data.apps);
      setActivities(data.activities);
      setGallery(data.gallery);
    } catch {
      // Keep curated default institutional content visible if rules are still propagating or offline
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminOk = await checkIsAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(adminOk);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onHashChange = () => setViewAdmin(isAdminLocation());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = () => {
    setViewAdmin(true);
    window.location.hash = 'admin';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const exitAdmin = () => {
    setViewAdmin(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignIn = async () => {
    setAuthMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthMessage(
          'Gagal membuka jendela login Google. Pastikan pop-up browser diizinkan untuk situs ini.'
        );
        window.setTimeout(() => setAuthMessage(null), 5000);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleAppDownloadCountBump = (appId: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, downloadCount: a.downloadCount + 1 } : a))
    );
  };

  return (
    <>
      {viewAdmin ? (
        <AdminDashboard
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onExitAdmin={exitAdmin}
          onDataMutated={loadPublicData}
        />
      ) : (
        <PublicPortal
          config={config}
          apps={apps}
          activities={activities}
          gallery={gallery}
          loading={loadingPublic}
          user={user}
          isAdmin={isAdmin}
          onSignIn={handleSignIn}
          onOpenAdmin={openAdmin}
          onAppDownloadCountBump={handleAppDownloadCountBump}
        />
      )}

      {authMessage && (
        <div
          role="alert"
          className="fixed bottom-5 left-5 z-50 bg-[#991B1B] text-white text-xs px-4 py-3 max-w-sm"
        >
          {authMessage}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
