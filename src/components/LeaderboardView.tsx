import React, { useMemo, useState } from 'react';
import { Award, Trophy } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { STAGE_LABELS, toArabicDigits } from '../utils/arabic';
import { GoogleColorMark, GoogleFourColorBar } from './BrandEmblems';

export function LeaderboardView() {
  const { user, profile, settings, teachers, signInWithGoogle } = usePlatform();
  const [mode, setMode] = useState<'term' | 'total'>('term');

  const ranked = useMemo(() => {
    const copy = [...teachers];
    copy.sort((a, b) => {
      const diff =
        mode === 'term'
          ? b.termPoints - a.termPoints
          : b.totalPoints - a.totalPoints;
      if (diff !== 0) return diff;
      return b.sharesCount - a.sharesCount;
    });
    return copy;
  }, [teachers, mode]);

  const top10 = ranked.slice(0, 10);
  const myRank = profile
    ? ranked.findIndex((t) => t.uid === profile.uid) + 1
    : 0;

  if (!user) {
    return (
      <div className="max-w-[780px] mx-auto px-4 py-16 text-center space-y-4">
        <Trophy className="w-12 h-12 text-[#C69214] mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
          لوحة المعلمين المتميزين
        </h2>
        <p className="text-sm text-slate-600">
          سجّل الدخول للاطلاع على ترتيب أفضل ١٠ معلمين ونقاط التميز الفصلية والتراكمية.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#1A73E8] text-white text-sm font-bold rounded-lg hover:bg-[#1557B0] cursor-pointer"
        >
          <span className="p-1 bg-white rounded inline-flex items-center justify-center">
            <GoogleColorMark className="w-4 h-4" />
          </span>
          <span>تسجيل الدخول بحساب Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            المعلمون المتميزون
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ترتيب المعلمين وفق نقاط الفصل الحالي ({settings?.activeTermName || 'الفصل الحالي'}) أو الرصيد التراكمي.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('term')}
            className={`px-4 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'term'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600'
            }`}
          >
            نقاط الفصل الحالي
          </button>
          <button
            type="button"
            onClick={() => setMode('total')}
            className={`px-4 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'total'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600'
            }`}
          >
            النقاط التراكمية
          </button>
        </div>
      </div>

      {/* Personal Rank Summary */}
      {profile && (
        <div className="bg-[#0B1F3A] text-white rounded-xl overflow-hidden">
          <GoogleFourColorBar />
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-[#FBBC05]" />
              <div>
                <div className="text-xs text-slate-300">مركزك الحالي في الترتيب</div>
                <div className="text-xl font-extrabold tabular-nums">
                  {myRank > 0
                    ? `المركز ${toArabicDigits(myRank)} من أصل ${toArabicDigits(ranked.length)}`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <div>
                <div className="text-slate-300">نقاط الفصل</div>
                <div className="text-lg font-extrabold text-[#FBBC05] tabular-nums">
                  {toArabicDigits(profile.termPoints)}
                </div>
              </div>
              <div>
                <div className="text-slate-300">الرصيد التراكمي</div>
                <div className="text-lg font-extrabold text-white tabular-nums">
                  {toArabicDigits(profile.totalPoints)}
                </div>
              </div>
              <div>
                <div className="text-slate-300">المشاركات المعتمدة</div>
                <div className="text-lg font-extrabold text-[#34A853] tabular-nums">
                  {toArabicDigits(profile.sharesCount)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top 3 Cards */}
      {top10.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top10.slice(0, 3).map((t, idx) => {
            const pts = mode === 'term' ? t.termPoints : t.totalPoints;
            const rankBarColors = ['bg-[#FBBC05]', 'bg-[#4285F4]', 'bg-[#34A853]'];
            const rankTextColors = ['text-[#B06000]', 'text-[#1A73E8]', 'text-[#137333]'];
            return (
              <div
                key={t.uid}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div className={`h-1 ${rankBarColors[idx] || 'bg-[#4285F4]'}`} />
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-extrabold ${rankTextColors[idx] || 'text-[#B06000]'}`}>
                      المركز {toArabicDigits(idx + 1)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {STAGE_LABELS[t.stage]}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg font-extrabold text-[#0B1F3A]">
                      {t.displayName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {t.school || 'مدرسة غير محددة'} · {t.specialty || 'تخصص عام'}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600 tabular-nums">
                      {toArabicDigits(t.sharesCount)} مشاركة ·{' '}
                      {toArabicDigits(t.uniqueDownloadsCount)} تحميل فريد
                    </span>
                    <span className="text-base font-extrabold text-[#0B1F3A] tabular-nums">
                      {toArabicDigits(pts)} نقطة
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Top 10 Ranked Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0B1F3A]">قائمة أفضل ١٠ معلمين</h2>
          <span className="text-xs text-slate-500">
            ١٠ نقاط للنشر · نقطتان لكل تحميل فريد
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-bold">الترتيب</th>
                <th className="py-3 px-4 font-bold">المعلم</th>
                <th className="py-3 px-4 font-bold">المدرسة</th>
                <th className="py-3 px-4 font-bold">التخصص</th>
                <th className="py-3 px-4 font-bold">المشاركات المعتمدة</th>
                <th className="py-3 px-4 font-bold">التحميلات الفريدة</th>
                <th className="py-3 px-4 font-bold">
                  {mode === 'term' ? 'نقاط الفصل' : 'المجموع التراكمي'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {top10.map((t, index) => (
                <tr
                  key={t.uid}
                  className={
                    t.uid === profile?.uid ? 'bg-[#0D9488]/5' : 'hover:bg-slate-50'
                  }
                >
                  <td className="py-3 px-4 font-extrabold text-[#0B1F3A] tabular-nums">
                    {toArabicDigits(index + 1)}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#0B1F3A]">
                    {t.displayName}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{t.school || '—'}</td>
                  <td className="py-3 px-4 text-slate-600">{t.specialty || '—'}</td>
                  <td className="py-3 px-4 tabular-nums">
                    {toArabicDigits(t.sharesCount)}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {toArabicDigits(t.uniqueDownloadsCount)}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-[#C69214] tabular-nums">
                    {toArabicDigits(mode === 'term' ? t.termPoints : t.totalPoints)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
