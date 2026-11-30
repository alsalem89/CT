import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { fetchReviewLogs, submitReviewDecision } from '../firebase/services';
import type {
  EducationalResource,
  ReviewDecision,
  ReviewRecord,
} from '../types/domain';
import {
  formatArabicDate,
  GRADE_NAMES,
  RESOURCE_TYPE_LABELS,
  STATUS_LABELS,
  toArabicDigits,
} from '../utils/arabic';

export function ReviewerDashboard() {
  const { profile, settings, allResourcesForReviewers, teachers } = usePlatform();
  const [subTab, setSubTab] = useState<'queue' | 'logs' | 'stats'>('queue');
  const [selected, setSelected] = useState<EducationalResource | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reviewLogs, setReviewLogs] = useState<ReviewRecord[]>([]);

  const isReviewer =
    profile && ['Reviewer', 'Admin', 'Super Admin'].includes(profile.role);

  useEffect(() => {
    if (!profile || !isReviewer) return;
    void fetchReviewLogs(profile.uid, true).then(setReviewLogs).catch(() => {});
  }, [profile?.uid, isReviewer, allResourcesForReviewers.length]);

  const pendingQueue = useMemo(
    () =>
      allResourcesForReviewers.filter(
        (r) => r.status === 'pending_review' || r.status === 'first_approved'
      ),
    [allResourcesForReviewers]
  );

  const reviewerStats = useMemo(
    () =>
      teachers.filter((t) =>
        ['Reviewer', 'Admin', 'Super Admin'].includes(t.role)
      ),
    [teachers]
  );

  if (!profile || !isReviewer) {
    return (
      <div className="max-w-[780px] mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0B1F3A]">
          هذه الصفحة مخصصة لفريق المراجعين التربويين والمسؤولين فقط.
        </h2>
      </div>
    );
  }

  const activeResource = selected
    ? allResourcesForReviewers.find((r) => r.id === selected.id) || selected
    : pendingQueue[0] || null;

  const canActAsReviewer = (res: EducationalResource) => {
    if (res.authorId === profile.uid) {
      return { ok: false, reason: 'لا يمكنك مراجعة مشاركتك الشخصية.' };
    }
    if (res.status === 'first_approved' && res.reviewer1Id === profile.uid) {
      return {
        ok: false,
        reason: 'لقد منحت الموافقة الأولى لهذا المورد؛ بانتظار مراجع ثانٍ مختلف.',
      };
    }
    return { ok: true, reason: '' };
  };

  const handleDecision = async (decision: ReviewDecision) => {
    if (!activeResource) return;
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await submitReviewDecision({
        resource: activeResource,
        reviewerProfile: profile,
        decision,
        comment,
        activeTermId: settings?.activeTermId || 'term_2026_1',
      });
      setComment('');
      setFeedback('تم تنفيذ قرار المراجعة وتحديث السجل بنجاح.');
      const updatedLogs = await fetchReviewLogs(profile.uid, true);
      setReviewLogs(updatedLogs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ قرار المراجعة.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            لوحة المراجعين والاعتماد الثنائي
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            مراجعة المشاركات المعلقة: كل مورد يتطلب موافقة مراجعين مختلفين قبل نشره واحتساب النقاط.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`px-3.5 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              subTab === 'queue'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600'
            }`}
          >
            المشاركات المعلقة ({toArabicDigits(pendingQueue.length)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('logs')}
            className={`px-3.5 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'logs'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600'
            }`}
          >
            سجل القرارات
          </button>
          <button
            type="button"
            onClick={() => setSubTab('stats')}
            className={`px-3.5 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'stats'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600'
            }`}
          >
            إحصاءات المراجعين
          </button>
        </div>
      </div>

      {subTab === 'queue' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Queue List */}
          <div className="lg:col-span-5 space-y-3">
            {pendingQueue.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                لا توجد مشاركات معلقة بانتظار المراجعة حاليًا.
              </div>
            ) : (
              pendingQueue.map((item) => {
                const isSelected = activeResource?.id === item.id;
                const check = canActAsReviewer(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelected(item);
                      setErrorMsg(null);
                      setFeedback(null);
                    }}
                    className={`w-full text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#0D9488] shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-bold text-[#0D9488]">
                        {STATUS_LABELS[item.status]}
                      </span>
                      <span>النسخة {toArabicDigits(item.revisionNumber)}</span>
                    </div>
                    <div className="text-sm font-bold text-[#0B1F3A] mb-1">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.authorName} · {item.subjectName} · {GRADE_NAMES[item.gradeNumber]}
                    </div>
                    {!check.ok && (
                      <div className="text-[11px] text-amber-700 mt-1.5 font-medium">
                        {check.reason}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Selected Review Workspace */}
          <div className="lg:col-span-7">
            {activeResource ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      {RESOURCE_TYPE_LABELS[activeResource.resourceType]} ·{' '}
                      {activeResource.subjectName} · {GRADE_NAMES[activeResource.gradeNumber]} ·{' '}
                      {activeResource.lessonTitle}
                    </div>
                    <h2 className="text-xl font-extrabold text-[#0B1F3A]">
                      {activeResource.title}
                    </h2>
                    <div className="text-xs text-slate-500 mt-1">
                      المعلم: <strong>{activeResource.authorName}</strong> · الحالة:{' '}
                      <strong className="text-[#0D9488]">
                        {STATUS_LABELS[activeResource.status]}
                      </strong>
                    </div>
                  </div>

                  {(activeResource.fileUrl || activeResource.externalUrl) && (
                    <a
                      href={activeResource.fileUrl || activeResource.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#0B1F3A] hover:bg-slate-100 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح المورد للمعاينة</span>
                    </a>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed bg-[#F8FAFC] p-4 rounded-lg border border-slate-200">
                  {activeResource.description}
                </p>

                <div className="text-xs text-slate-600 flex flex-wrap gap-3">
                  <span>الأدوات: {activeResource.toolsUsed.join('، ') || '—'}</span>
                  {activeResource.reviewer1Name && (
                    <span>· المراجع الأول: {activeResource.reviewer1Name}</span>
                  )}
                </div>

                {feedback && (
                  <div className="p-3 bg-[#0D9488]/10 border border-[#0D9488]/30 rounded-lg text-xs font-medium text-[#0B1F3A]">
                    {feedback}
                  </div>
                )}
                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-800">
                    {errorMsg}
                  </div>
                )}

                {(() => {
                  const eligibility = canActAsReviewer(activeResource);
                  if (!eligibility.ok) {
                    return (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 font-medium">
                        {eligibility.reason}
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-4 pt-2 border-t border-slate-100">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          ملاحظات المراجع (إلزامية عند طلب التعديلات أو الرفض)
                        </label>
                        <textarea
                          rows={3}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="اكتب ملاحظاتك التربوية أو سبب الرفض/التعديل..."
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {activeResource.status === 'pending_review' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecision('approve_first')}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0D9488] text-white text-xs font-bold rounded-lg hover:bg-[#0B7C72] disabled:opacity-50 cursor-pointer"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            <span>اعتماد أولي (الموافقة الأولى)</span>
                          </button>
                        )}

                        {activeResource.status === 'first_approved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecision('approve_final')}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg hover:bg-[#132F54] disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#C69214]" />
                            <span>اعتماد نهائي ونشر (+١٠ نقاط للمعلم)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDecision('request_changes')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-50 text-amber-900 border border-amber-300 text-xs font-bold rounded-lg hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>طلب تعديلات</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDecision('reject')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-red-50 text-red-800 border border-red-200 text-xs font-bold rounded-lg hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>رفض مع ذكر السبب</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                اختر مشاركة من القائمة لمعاينتها واتخاذ قرار المراجعة.
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'logs' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">المورد</th>
                  <th className="py-3 px-4 font-bold">المراجع</th>
                  <th className="py-3 px-4 font-bold">القرار</th>
                  <th className="py-3 px-4 font-bold">النسخة</th>
                  <th className="py-3 px-4 font-bold">الملاحظة</th>
                  <th className="py-3 px-4 font-bold">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviewLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      لا توجد قرارات مراجعة مسجلة بعد.
                    </td>
                  </tr>
                ) : (
                  reviewLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-[#0B1F3A]">
                        {log.resourceTitle}
                      </td>
                      <td className="py-3 px-4">{log.reviewerName}</td>
                      <td className="py-3 px-4">
                        {log.decision === 'approve_first'
                          ? 'موافقة أولى'
                          : log.decision === 'approve_final'
                          ? 'اعتماد نهائي ونشر'
                          : log.decision === 'request_changes'
                          ? 'طلب تعديلات'
                          : 'رفض'}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {toArabicDigits(log.revisionNumber)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {log.comment || '—'}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-500">
                        {formatArabicDate(log.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'stats' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">المراجع</th>
                  <th className="py-3 px-4 font-bold">الدور</th>
                  <th className="py-3 px-4 font-bold">إجمالي المراجعات</th>
                  <th className="py-3 px-4 font-bold">الموافقات</th>
                  <th className="py-3 px-4 font-bold">طلبات التعديل</th>
                  <th className="py-3 px-4 font-bold">المرفوضات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviewerStats.map((rev) => (
                  <tr key={rev.uid} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#0B1F3A]">
                      {rev.displayName}
                    </td>
                    <td className="py-3 px-4">{rev.role}</td>
                    <td className="py-3 px-4 tabular-nums font-bold">
                      {toArabicDigits(rev.reviewedCount)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#0D9488]">
                      {toArabicDigits(rev.approvedReviewsCount)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-amber-700">
                      {toArabicDigits(rev.changesRequestedCount)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-red-700">
                      {toArabicDigits(rev.rejectedReviewsCount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
