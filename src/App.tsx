import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoreProvider } from './context/LoreContext';
import { AppShell } from './components/layout/AppShell';
import { CommandSearchModal } from './components/search/CommandSearchModal';
import { AddToLibraryModal } from './components/modals/AddToLibraryModal';
import { QuickCollectionModal } from './components/modals/QuickCollectionModal';
import { ToastContainer } from './components/common/ToastContainer';

const Board = lazy(() => import("./pages/Board"));
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DiscoverPage = lazy(() => import('./pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const MediaDetailsPage = lazy(() => import('./pages/MediaDetailsPage').then((m) => ({ default: m.MediaDetailsPage })));
const RankingsPage = lazy(() => import('./pages/RankingsPage').then((m) => ({ default: m.RankingsPage })));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage })));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage })));
const ProfileStudioPage = lazy(() => import('./pages/ProfileStudioPage').then((m) => ({ default: m.ProfileStudioPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#27272F] border-t-[#9D7CFF]" />
  </div>
);

const ShellRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AppShell>
    <Suspense fallback={<PageLoader />}>{children}</Suspense>
  </AppShell>
);

export function App() {
  return (
    <LoreProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/board" element={<ShellRoute><Board /></ShellRoute>} />
            <Route path="/b" element={<Board shared />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/discover" element={<ShellRoute><DiscoverPage /></ShellRoute>} />
            <Route path="/library" element={<ShellRoute><LibraryPage /></ShellRoute>} />
            <Route path="/media/:id" element={<ShellRoute><MediaDetailsPage /></ShellRoute>} />
            <Route path="/rankings" element={<ShellRoute><RankingsPage /></ShellRoute>} />
            <Route path="/collections" element={<ShellRoute><CollectionsPage /></ShellRoute>} />
            <Route path="/collections/:id" element={<ShellRoute><CollectionsPage /></ShellRoute>} />
            <Route path="/portfolio" element={<ShellRoute><PortfolioPage /></ShellRoute>} />
            <Route path="/u/:username" element={<ShellRoute><PortfolioPage /></ShellRoute>} />
            <Route path="/studio" element={<ShellRoute><ProfileStudioPage /></ShellRoute>} />
            <Route path="/settings" element={<ShellRoute><SettingsPage /></ShellRoute>} />
            <Route path="*" element={<Navigate to="/discover" replace />} />
          </Routes>
        </Suspense>

        <CommandSearchModal />
        <AddToLibraryModal />
        <QuickCollectionModal />
        <ToastContainer />
      </BrowserRouter>
    </LoreProvider>
  );
}

export default App;
