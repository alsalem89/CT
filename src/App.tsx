import React, { useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreResourcesView } from './components/ExploreResourcesView';
import { LandingView } from './components/LandingView';
import { LeaderboardView } from './components/LeaderboardView';
import { ActiveTab, Navbar } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { ReviewerDashboard } from './components/ReviewerDashboard';
import { ShareResourceView } from './components/ShareResourceView';
import {
  GegLogo,
  GoogleFourColorBar,
  MinistryOfEducationLogo,
} from './components/BrandEmblems';
import { PlatformProvider, usePlatform } from './context/PlatformContext';

function PlatformShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const { authReady, loadingData } = usePlatform();

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1">
        {!authReady || loadingData ? (
          <div className="max-w-[1320px] mx-auto px-6 py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#0B1F3A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-600">جاري تحميل منصة المعلم المبدع...</p>
          </div>
        ) : activeTab === 'home' ? (
          <LandingView onNavigate={setActiveTab} />
        ) : activeTab === 'explore' ? (
          <ExploreResourcesView />
        ) : activeTab === 'share' ? (
          <ShareResourceView />
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardView />
        ) : activeTab === 'reviewer' ? (
          <ReviewerDashboard />
        ) : activeTab === 'admin' ? (
          <AdminDashboard />
        ) : (
          <ProfileView />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <GoogleFourColorBar />
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <MinistryOfEducationLogo compact />
            <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
            <GegLogo compact />
          </div>

          <div className="text-center md:text-left space-y-0.5">
            <div>
              <strong className="text-[#0B1F3A]">المعلم المبدع</strong> ·{' '}
              <span className="text-[#1A73E8] font-semibold">أبدِع</span> •{' '}
              <span className="text-[#137333] font-semibold">شارِك</span> •{' '}
              <span className="text-[#C5221F] font-semibold">ألهِم</span>
            </div>
            <div>
              منصة تبادل الموارد التعليمية الرقمية لمعلمي دولة الكويت · المراجعة الثنائية المعتمدة
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlatformProvider>
        <PlatformShell />
      </PlatformProvider>
    </ErrorBoundary>
  );
}
