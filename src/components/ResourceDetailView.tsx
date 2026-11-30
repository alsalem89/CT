import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Star,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { recordUniqueDownload, submitResourceRating } from '../firebase/services';
import type { EducationalResource } from '../types/domain';
import {
  formatArabicDate,
  formatFileSizeArabic,
  GRADE_NAMES,
  RESOURCE_TYPE_LABELS,
  SEMESTER_LABELS,
  STAGE_LABELS,
  STATUS_LABELS,
  toArabicDigits,
} from '../utils/arabic';

interface ResourceDetailViewProps {
  resource: EducationalResource;
  onBack: () => void;
}

function getEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('docs.google.com')) {
      if (url.includes('/presentation/d/')) {
        return url.replace(/\/(edit|view).*$/, '/embed?start=false&loop=false&delayms=3000');
      }
      if (url.includes('/forms/d/')) {
        return url.includes('embedded=true')
          ? url
          : `${url.split('?')[0]}?embedded=true`;
      }
      return url.replace(/\/(edit|view).*$/, '/preview');
    }
    if (u.hostname.includes('drive.google.com') && url.includes('/file/d/')) {
      return url.replace(/\/(view|edit).*$/, '/preview');
    }
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function ResourceDetailView({ resource, onBack }: ResourceDetailViewProps) {
  const { user, settings, membershipAllowed } = usePlatform();
  const [showPreview, setShowPreview] = useState(true);
  const [busyDownload, setBusyDownload] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingMsg, setRatingMsg] = useState<string | null>(null);
  const [selectedStar, setSelectedStar] = useState(0);

  const avgRating =
    resource.ratingCount > 0
      ? (resource.ratingSum / resource.ratingCount).toFixed(1)
      : '—';

  const targetUrl =
    resource.deliveryMode === 'storage_file'
      ? resource.fileUrl
      : resource.externalUrl;

  const isImageFile =
    resource.deliveryMode === 'storage_file' &&
    resource.fileMimeType?.startsWith('image/');
  const isPdfFile =
    resource.deliveryMode === 'storage_file' &&
    resource.fileMimeType === 'application/pdf';
  const embedUrl =
    resource.deliveryMode === 'external_link'
      ? getEmbedUrl(resource.externalUrl)
      : null;

  const isAuthor = user?.uid === resource.authorId;

  const handleOpenOrDownload = async () => {
    if (!targetUrl) return;
    setBusyDownload(true);
    setDownloadMsg(null);
    try {
      if (
        user &&
        resource.status === 'published' &&
        !isAuthor &&
        membershipAllowed
      ) {
        const res = await recordUniqueDownload({
          resource,
          currentUserId: user.uid,
          activeTermId: settings?.activeTermId || 'term_2026_1',
        });
        if (res.awardedPoints) {
          setDownloadMsg('تم تسجيل تحميلك الفريد واحتساب نقطتين لصاحب المورد.');
        } else {
          setDownloadMsg('تم فتح المورد (تم احتساب تحميلك الأول مسبقًا).');
        }
      }
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setDownloadMsg(
        err instanceof Error ? err.message : 'تعذر تسجيل التحميل، تم فتح الرابط.'
      );
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setBusyDownload(false);
    }
  };

  const handleRate = async (stars: number) => {
    if (!user || isAuthor || resource.status !== 'published') return;
    setRatingBusy(true);
    setRatingMsg(null);
    setSelectedStar(stars);
    try {
      await submitResourceRating({
        resource,
        raterId: user.uid,
        rating: stars,
      });
      setRatingMsg('شكرًا لتقييمك هذا المورد التعليمي.');
    } catch (err) {
      setRatingMsg(
        err instanceof Error ? err.message : 'تعذر حفظ التقييم.'
      );
    } finally {
      setRatingBusy(false);
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-[#0B1F3A] hover:text-[#0D9488] transition-colors cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى قائمة الموارد</span>
      </button>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Curriculum breadcrumb & metadata */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-bold text-[#0D9488]">
            {RESOURCE_TYPE_LABELS[resource.resourceType]}
          </span>
          <span aria-hidden="true">·</span>
          <span>{STAGE_LABELS[resource.stageId]}</span>
          <span aria-hidden="true">·</span>
          <span>{GRADE_NAMES[resource.gradeNumber]}</span>
          <span aria-hidden="true">·</span>
          <span>{resource.subjectName}</span>
          <span aria-hidden="true">·</span>
          <span>{SEMESTER_LABELS[resource.semester]}</span>
          <span aria-hidden="true">·</span>
          <span>{resource.unitTitle}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-700">{resource.lessonTitle}</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-3 flex-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] text-balance">
              {resource.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {resource.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 pt-2">
              <span>
                إعداد المعلم:{' '}
                <strong className="text-[#0B1F3A]">{resource.authorName}</strong>
              </span>
              {resource.authorSchool && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{resource.authorSchool}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>الحالة: {STATUS_LABELS[resource.status]}</span>
              {resource.publishedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>تاريخ النشر: {formatArabicDate(resource.publishedAt)}</span>
                </>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 min-w-[220px]">
            <button
              type="button"
              onClick={() => void handleOpenOrDownload()}
              disabled={busyDownload || !targetUrl}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F3A] text-white text-sm font-bold rounded-lg hover:bg-[#132F54] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {resource.deliveryMode === 'storage_file' ? (
                <Download className="w-4 h-4" />
              ) : (
                <ExternalLink className="w-4 h-4" />
              )}
              <span>
                {busyDownload
                  ? 'جاري الفتح...'
                  : resource.deliveryMode === 'storage_file'
                  ? 'تحميل المورد'
                  : 'فتح الرابط التعليمي'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-[#0B1F3A] border border-slate-300 text-sm font-bold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#0D9488]" />
              <span>{showPreview ? 'إخفاء المعاينة' : 'معاينة المورد'}</span>
            </button>
          </div>
        </div>

        {downloadMsg && (
          <div className="p-3 bg-[#0D9488]/10 border border-[#0D9488]/30 rounded-lg text-xs font-medium text-[#0B1F3A]">
            {downloadMsg}
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-100">
          <div>
            <div className="text-xs text-slate-500">التحميلات الفريدة</div>
            <div className="text-lg font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
              {toArabicDigits(resource.uniqueDownloadsCount)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">التقييم العام</div>
            <div className="text-lg font-extrabold text-[#C69214] tabular-nums mt-0.5">
              {avgRating === '—' ? '—' : toArabicDigits(avgRating)} / ٥
              <span className="text-xs font-normal text-slate-500 mr-1.5">
                ({toArabicDigits(resource.ratingCount)})
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">الأدوات المستخدمة</div>
            <div className="text-xs font-semibold text-[#0B1F3A] mt-1">
              {resource.toolsUsed.join('، ') || '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">رقم النسخة</div>
            <div className="text-lg font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
              {toArabicDigits(resource.revisionNumber)}
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        {showPreview && (
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#F8FAFC]">
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span className="font-bold text-[#0B1F3A]">معاينة المحتوى</span>
              {resource.fileName && (
                <span>
                  {resource.fileName} · {formatFileSizeArabic(resource.fileSizeBytes)}
                </span>
              )}
            </div>

            {isImageFile && targetUrl ? (
              <div className="p-4 flex justify-center bg-slate-900/5">
                <img
                  src={targetUrl}
                  alt={resource.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[460px] rounded-lg object-contain"
                />
              </div>
            ) : isPdfFile && targetUrl ? (
              <iframe
                src={targetUrl}
                title={resource.title}
                className="w-full h-[520px] bg-white"
              />
            ) : embedUrl ? (
              <iframe
                src={embedUrl}
                title={resource.title}
                className="w-full h-[480px] bg-white"
                allowFullScreen
              />
            ) : (
              <div className="p-8 text-center space-y-3">
                <FileText className="w-10 h-10 text-[#0D9488] mx-auto" />
                <div className="text-sm font-bold text-[#0B1F3A]">
                  {resource.deliveryMode === 'storage_file'
                    ? `ملف ${resource.fileName || 'تعليمي'} جاهز للتحميل`
                    : 'رابط تعليمي تفاعلي جاهز للفتح'}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  بعض صيغ الملفات (مثل PPTX / DOCX) أو الروابط الخارجية التفاعلية تُعرض بشكل أفضل عند فتحها أو تحميلها مباشرة.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Dual-Approval Verification & Keywords + Rating */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-3">
            {resource.status === 'published' && (
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#0B1F3A]">
                    مورد معتمد عبر المراجعة الثنائية
                  </div>
                  <div className="mt-0.5">
                    المراجع الأول: {resource.reviewer1Name || '—'} · المراجع الثاني:{' '}
                    {resource.reviewer2Name || '—'}
                  </div>
                </div>
              </div>
            )}

            {resource.keywords.length > 0 && (
              <div className="text-xs text-slate-500">
                <span className="font-bold text-slate-700">الكلمات المفتاحية: </span>
                <span>{resource.keywords.join(' · ')}</span>
              </div>
            )}
          </div>

          {resource.status === 'published' && user && !isAuthor && membershipAllowed && (
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-[#0B1F3A]">
                قيّم جودة هذا المورد التربوي
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRate(star)}
                    aria-label={`تقييم ${star} من ٥`}
                    className="p-1.5 rounded-md hover:bg-amber-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= selectedStar
                          ? 'fill-[#C69214] text-[#C69214]'
                          : 'text-slate-400'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {ratingMsg && (
                <p className="text-xs text-[#0D9488] font-medium">{ratingMsg}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
