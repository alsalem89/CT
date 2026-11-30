import React, { useEffect, useMemo, useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { fetchMyPointTransactions, updateOwnProfile } from '../firebase/services';
import type { PointTransaction, ProfileStageId } from '../types/domain';
import {
  formatArabicDate,
  ROLE_LABELS,
  STAGES,
  STAGE_LABELS,
  toArabicDigits,
} from '../utils/arabic';

export function ProfileView() {
  const { user, profile, teachers, signOutUser } = usePlatform();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [school, setSchool] = useState(profile?.school || '');
  const [specialty, setSpecialty] = useState(profile?.specialty || '');
  const [stage, setStage] = useState<ProfileStageId>(
    profile?.stage || 'unspecified'
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setSchool(profile.school);
    setSpecialty(profile.specialty);
    setStage(profile.stage);
    void fetchMyPointTransactions(profile.uid)
      .then(setTransactions)
      .catch(() => {});
  }, [profile?.uid]);

  const myRank = useMemo(() => {
    if (!profile) return 0;
    const sorted = [...teachers].sort((a, b) => b.totalPoints - a.totalPoints);
    return sorted.findIndex((t) => t.uid === profile.uid) + 1;
  }, [teachers, profile]);

  if (!user || !profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrMsg(null);
    try {
      await updateOwnProfile(profile.uid, {
        displayName,
        school,
        specialty,
        stage,
      });
      setSavedMsg('تم تحديث بيانات ملفك الشخصي بنجاح.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'تعذر حفظ التعديلات.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            الملف الشخصي للمعلم
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {user.email} · الصلاحية: {ROLE_LABELS[profile.role]}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOutUser()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">عدد المشاركات المعتمدة</div>
          <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
            {toArabicDigits(profile.sharesCount)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">التحميلات الفريدة</div>
          <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
            {toArabicDigits(profile.uniqueDownloadsCount)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">مجموع النقاط التراكمي</div>
          <div className="text-2xl font-extrabold text-[#C69214] tabular-nums mt-1">
            {toArabicDigits(profile.totalPoints)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">نقاط الفصل الحالي</div>
          <div className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">
            {toArabicDigits(profile.termPoints)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">الترتيب العام</div>
          <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
            {myRank > 0 ? `#${toArabicDigits(myRank)}` : '—'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Edit Profile Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0B1F3A]">
            تحديث البيانات التربوية
          </h2>

          {savedMsg && (
            <div className="p-3 bg-[#0D9488]/10 border border-[#0D9488]/30 rounded-lg text-xs text-[#0B1F3A]">
              {savedMsg}
            </div>
          )}
          {errMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {errMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الاسم الكامل
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              المدرسة
            </label>
            <input
              type="text"
              maxLength={150}
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="مثال: مدرسة عبد الله المبارك المتوسطة"
              className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              التخصص
            </label>
            <input
              type="text"
              maxLength={120}
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="مثال: الرياضيات"
              className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              المرحلة التعليمية
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as ProfileStageId)}
              className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
            >
              <option value="unspecified">{STAGE_LABELS.unspecified}</option>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg hover:bg-[#132F54] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ البيانات'}</span>
          </button>
        </form>

        {/* Points Ledger */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              سجل عمليات النقاط
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">السبب</th>
                  <th className="py-3 px-4 font-bold">النقاط</th>
                  <th className="py-3 px-4 font-bold">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      لا توجد معاملات نقاط مسجلة حتى الآن.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 px-4 text-[#0B1F3A] font-medium">
                        {tx.reason}
                      </td>
                      <td className="py-3 px-4 font-extrabold text-[#0D9488] tabular-nums">
                        +{toArabicDigits(tx.points)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 tabular-nums">
                        {formatArabicDate(tx.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
