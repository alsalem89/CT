import React, { useState } from 'react';
import { Bell, LogOut, Menu, User, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { markNotificationRead } from '../firebase/services';
import { ROLE_LABELS, toArabicDigits } from '../utils/arabic';
import { GoogleColorMark, GoogleFourColorBar } from './BrandEmblems';

export type ActiveTab =
  | 'home'
  | 'explore'
  | 'share'
  | 'leaderboard'
  | 'reviewer'
  | 'admin'
  | 'profile';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function Navbar({ activeTab, onSelectTab }: NavbarProps) {
  const {
    user,
    profile,
    notifications,
    unreadCount,
    signInWithGoogle,
    signOutUser,
  } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isReviewer =
    profile && ['Reviewer', 'Admin', 'Super Admin'].includes(profile.role);
  const isAdmin = profile && ['Admin', 'Super Admin'].includes(profile.role);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'explore', label: 'الموارد' },
    { id: 'share', label: 'شارك إبداعك' },
    { id: 'leaderboard', label: 'المتميزون' },
    ...(isReviewer ? [{ id: 'reviewer' as ActiveTab, label: 'المراجعة' }] : []),
    ...(isAdmin ? [{ id: 'admin' as ActiveTab, label: 'الإدارة' }] : []),
  ];

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileOpen(false);
    setNotifOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <GoogleFourColorBar />
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-xl font-extrabold font-display tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
        >
          المعلم المبدع
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#4285F4] text-[#1A73E8] font-bold'
                    : 'border-transparent hover:text-[#0B1F3A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action / user menu */}
        <div className="flex items-center gap-3 shrink-0">
          {user && profile ? (
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="الإشعارات"
                className="relative p-2 text-slate-600 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA4335] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {toArabicDigits(unreadCount)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#1A73E8] rounded-lg hover:bg-[#1557B0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[140px] truncate">{profile.displayName}</span>
              </button>

              {notifOpen && (
                <div className="absolute left-0 top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-sm font-bold text-[#0B1F3A]">الإشعارات</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      لا توجد إشعارات جديدة حاليًا.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.read) void markNotificationRead(n.id);
                          }}
                          className={`w-full text-right py-2.5 px-2 rounded-lg transition-colors cursor-pointer ${
                            n.read ? 'bg-white' : 'bg-[#0D9488]/5'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#0B1F3A] mb-0.5">
                            {n.title}
                          </div>
                          <div className="text-xs text-slate-600 leading-relaxed">
                            {n.body}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0B1F3A] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GoogleColorMark className="w-4 h-4 shrink-0" />
              <span>تسجيل الدخول</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="القائمة"
            className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === item.id
                  ? 'bg-[#4285F4]/10 text-[#1A73E8] font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user && profile && (
            <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="text-sm font-bold text-[#0B1F3A] px-3 py-2"
              >
                {profile.displayName} · {ROLE_LABELS[profile.role]}
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 text-xs text-red-700 px-3 py-2"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
