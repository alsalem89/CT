import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  ExternalLink,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import {
  GegLogo,
  GoogleFourColorBar,
  MinistryOfEducationLogo,
} from './BrandEmblems';
import { downloadMinistryProposalPdf } from '../utils/pdfDownload';

interface MinistryProposalModalProps {
  open: boolean;
  onClose: () => void;
}

export function MinistryProposalModal({
  open,
  onClose,
}: MinistryProposalModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<'success' | 'info'>('info');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = async () => {
    setDownloading(true);
    setStatusMessage(null);
    const result = await downloadMinistryProposalPdf();
    setDownloading(false);
    if (result.ok) {
      setStatusKind('success');
      setStatusMessage(
        'تم بدء تنزيل الملف (Creative-Teacher-MOE-Kuwait.pdf). إذا لم يبدأ في نافذة المعاينة، اضغط «فتح في تبويب جديد» أو «طباعة / حفظ كـ PDF».'
      );
    } else {
      setStatusKind('info');
      setStatusMessage(
        result.error ||
          'يمكنك استخدام زر «فتح في تبويب جديد» أو «طباعة / حفظ كـ PDF».'
      );
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-proposal');
    const cleanup = () => {
      document.body.classList.remove('printing-proposal');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const content = (
    <div
      id="ministry-proposal-portal"
      className="fixed inset-0 z-50 bg-slate-900/65 overflow-y-auto p-3 sm:p-6 flex justify-center items-start"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ministry-modal-title"
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Sticky Action Toolbar */}
        <div className="no-print sticky top-0 z-10 bg-white border-b border-slate-200">
          <GoogleFourColorBar />
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#1A73E8]" />
              <div>
                <h2
                  id="ministry-modal-title"
                  className="text-sm sm:text-base font-extrabold text-[#0B1F3A]"
                >
                  ملف العرض الرسمي لوزارة التربية (PDF)
                </h2>
                <p className="text-[11px] text-slate-500">
                  وثيقة تقديم مشروع «المعلم المبدع» · ٤ صفحات معتمدة بالعربية
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1A73E8] text-white text-xs font-bold rounded-lg hover:bg-[#1557B0] disabled:opacity-60 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'جارٍ التحضير...' : 'تنزيل PDF'}</span>
              </button>

              <a
                href="/api/ministry-proposal.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-[#0B1F3A] text-xs font-bold rounded-lg hover:bg-slate-50"
              >
                <ExternalLink className="w-4 h-4 text-[#34A853]" />
                <span>فتح في تبويب جديد</span>
              </a>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F8FAFC] border border-slate-300 text-[#0B1F3A] text-xs font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#0B1F3A]" />
                <span>طباعة / حفظ كـ PDF</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="p-2 text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`px-4 sm:px-6 py-2.5 text-xs border-t ${
                statusKind === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-blue-50 text-[#0B1F3A] border-blue-200'
              }`}
            >
              {statusMessage}
            </div>
          )}
        </div>

        {/* Full Printable 4-Section Document Body */}
        <div
          id="ministry-proposal-printable"
          className="p-5 sm:p-8 space-y-8 text-[#0F172A] bg-white"
        >
          {/* Header Card */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <GoogleFourColorBar />
            <div className="px-5 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <MinistryOfEducationLogo />
              <GegLogo />
            </div>
            <div className="p-6 bg-[#0B1F3A] text-white space-y-2.5">
              <div className="text-xs font-bold text-slate-300">
                ملف عرض ومقترح مشروع تربوي تقني مقدم إلى وزارة التربية — دولة الكويت
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                منصة «المعلم المبدع»{' '}
                <span dir="ltr" className="inline-block text-xl font-bold text-slate-200">
                  (Creative Teacher)
                </span>
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                منصة إلكترونية متكاملة وموثوقة لتبادل الموارد والإبداعات التعليمية الرقمية بين معلمي وزارة التربية بدولة الكويت، مصممة وفق مناهج الكويت من الصف الأول حتى الثاني عشر، ومدعومة بنظام مراجعة ثنائية صارم وحوكمة نقاط تحفيزية عادلة.
              </p>
              <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-3 text-xs font-bold">
                <span className="text-[#60A5FA]">أبدِع</span>
                <span>•</span>
                <span className="text-[#4ADE80]">شارِك</span>
                <span>•</span>
                <span className="text-[#FBBF24]">ألهِم</span>
                <span className="text-slate-400 font-normal mr-2">
                  | التاريخ: ٢٩ نوفمبر ٢٠٢٦ م
                </span>
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#F8FAFC]">
              <div className="h-1 bg-[#4285F4]" />
              <div className="p-3.5">
                <div className="text-[11px] text-slate-500">التغطية المنهجية</div>
                <div className="text-lg font-extrabold text-[#0B1F3A] mt-0.5">١ – ١٢</div>
                <div className="text-[11px] font-bold text-[#1A73E8] mt-1">ابتدائي · متوسط · ثانوي</div>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#F8FAFC]">
              <div className="h-1 bg-[#34A853]" />
              <div className="p-3.5">
                <div className="text-[11px] text-slate-500">ضمان الجودة التربوية</div>
                <div className="text-lg font-extrabold text-[#0B1F3A] mt-0.5">مراجعة ثنائية</div>
                <div className="text-[11px] font-bold text-[#137333] mt-1">مراجعان مستقلان قبل النشر</div>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#F8FAFC]">
              <div className="h-1 bg-[#FBBC05]" />
              <div className="p-3.5">
                <div className="text-[11px] text-slate-500">نظام الحوافز العادل</div>
                <div className="text-lg font-extrabold text-[#0B1F3A] mt-0.5" dir="ltr">
                  +١٠ / +٢
                </div>
                <div className="text-[11px] font-bold text-[#B06000] mt-1">نشر معتمد وتحميل فريد</div>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#F8FAFC]">
              <div className="h-1 bg-[#EA4335]" />
              <div className="p-3.5">
                <div className="text-[11px] text-slate-500">الهوية والعضوية</div>
                <div className="text-lg font-extrabold text-[#0B1F3A] mt-0.5">نطاق رسمي</div>
                <div className="text-[11px] font-bold text-[#C5221F] mt-1">تسجيل Google مقيّد للوزارة</div>
              </div>
            </div>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B1F3A] border-b border-slate-200 pb-2">
              <span className="text-[#1A73E8] ml-1.5">١.</span>الملخص التنفيذي والرؤية التربوية
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              ينتج معلمو دولة الكويت يوميًا مئات العروض التقديمية، وأوراق العمل، والألعاب التفاعلية، والاختبارات الرقمية باستخدام أدوات Google Workspace (مثل Slides و Docs و Forms و Drive و Vids) وغيرها من الأدوات الحديثة مثل Canva و Wordwall و GeoGebra. وتجمع منصة <strong>«المعلم المبدع»</strong> هذه الإبداعات في بيئة سحابية آمنة موحدة مصنفة حسب المرحلة والصف والفصل والمادة والوحدة والدرس، ولا تسمح بنشر أي مورد إلا بعد اجتياز موافقة مراجعَين تربويَّين مختلفَين.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#0B1F3A]">الأهداف التربوية للمبادرة</h4>
                <ul className="list-disc pr-5 text-xs text-slate-700 space-y-1.5">
                  <li>الحد من تكرار الجهد وتوفير مكتبة رقمية معتمدة تخدم معلمي جميع المناطق التعليمية.</li>
                  <li>رفع جودة الوسائل الرقمية عبر فحص علمي وتربوي مزدوج قبل النشر.</li>
                  <li>تشجيع توظيف أدوات Google Workspace والابتكار الرقمي في الغرفة الصفية.</li>
                  <li>تكريم المعلمين الأكثر إسهامًا وتأثيرًا عبر لوحة شرف فصلية وتراكمية.</li>
                </ul>
              </div>
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#0B1F3A]">أنواع الموارد والأدوات المدعومة</h4>
                <ul className="list-disc pr-5 text-xs text-slate-700 space-y-1.5">
                  <li><strong>أنواع الموارد:</strong> عروض تقديمية، صور تعليمية، فيديو، ألعاب تفاعلية، أوراق عمل، اختبارات، وأنشطة.</li>
                  <li><strong>طرق المشاركة:</strong> رفع ملف مباشر (PDF, PPTX, DOCX, PNG, JPG) أو رابط Google / تعليمي آمن.</li>
                  <li><strong>إقرار الحقوق:</strong> إلزام المعلم بإقرار ملكية الحقوق التعليمية وخلو المحتوى من بيانات الطلبة.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B1F3A] border-b border-slate-200 pb-2">
              <span className="text-[#1A73E8] ml-1.5">٢.</span>هيكلة المناهج والتصنيف الهرمي للمحتوى
            </h3>
            <div className="border border-slate-200 rounded-xl bg-[#F8FAFC] px-4 py-3 text-center text-xs sm:text-sm font-bold text-[#0B1F3A]">
              المرحلة (ابتدائي / متوسط / ثانوي) ← الصف (١–١٢) ← الفصل (١ / ٢) ← المادة ← الوحدة ← الدرس ← المورد
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#0B1F3A]">إدارة شجرة المناهج من لوحة الإدارة</h4>
                <ul className="list-disc pr-5 text-xs text-slate-700 space-y-1.5">
                  <li>إضافة وتعديل وحذف المواد والوحدات والدروس بصلاحية المسؤولين فقط.</li>
                  <li>استيراد جماعي لهيكل المناهج عبر ملفات الجداول (CSV) لتسريع إدخال مناهج الصفوف الاثني عشر.</li>
                  <li>تجهيز بيانات اختبار فورية للمراحل الثلاث لتجربة اللجان التربوية.</li>
                </ul>
              </div>
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#0B1F3A]">تجربة المعلم في البحث والمشاركة</h4>
                <ul className="list-disc pr-5 text-xs text-slate-700 space-y-1.5">
                  <li>فلاتر متدرجة للوصول الدقيق من المرحلة حتى الدرس، مع تصفية حسب نوع المورد.</li>
                  <li>مساعد صياغة اختياري بالذكاء الاصطناعي لاقتراح العنوان والوصف والكلمات المفتاحية.</li>
                  <li>ملف شخصي للمعلم يعرض المدرسة، التخصص، المرحلة، المشاركات، النقاط، والترتيب.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B1F3A] border-b border-slate-200 pb-2">
              <span className="text-[#1A73E8] ml-1.5">٣.</span>حوكمة الجودة: نظام المراجعة الثنائية الإلزامية
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#1A73E8] text-white text-xs font-bold px-3 py-2">١. إرسال المورد</div>
                <p className="p-3 text-xs text-slate-700 leading-relaxed">
                  يرفع المعلم مشاركته وتُحفظ تلقائيًا بحالة «بانتظار المراجعة». يُمنع المؤلف من نشر مورده مباشرة.
                </p>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#B06000] text-white text-xs font-bold px-3 py-2">٢. الموافقة الأولى</div>
                <p className="p-3 text-xs text-slate-700 leading-relaxed">
                  يفحص المراجع الأول دقة المحتوى ومواءمته للدرس ويمنح الموافقة الأولى مع بقاء المورد محجوبًا.
                </p>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#137333] text-white text-xs font-bold px-3 py-2">٣. الموافقة الثانية والنشر</div>
                <p className="p-3 text-xs text-slate-700 leading-relaxed">
                  يعتمد مراجع ثانٍ مختلف المورد نهائيًا؛ فيُنشر في المكتبة وتُضاف ١٠ نقاط للمؤلف تلقائيًا.
                </p>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#C5221F] text-white text-xs font-bold px-3 py-2">٤. طلب تعديل / رفض</div>
                <p className="p-3 text-xs text-slate-700 leading-relaxed">
                  تصل للمؤلف ملاحظات المراجع عبر الإشعارات، وعند إعادة الرفع تُصفَّر الموافقات وتبدأ المراجعة من جديد.
                </p>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl bg-[#F8FAFC] p-3.5 text-xs text-slate-700">
              <strong className="text-[#0B1F3A]">ضمان النزاهة على مستوى الخادم (Firestore Rules):</strong>{' '}
              تتحقق قواعد الأمان من أن{' '}
              <code dir="ltr" className="bg-slate-200/70 px-1 rounded">reviewer1Id != authorId</code>، و{' '}
              <code dir="ltr" className="bg-slate-200/70 px-1 rounded">reviewer2Id != reviewer1Id</code>، و{' '}
              <code dir="ltr" className="bg-slate-200/70 px-1 rounded">reviewer2Id != authorId</code>.
            </div>
          </section>

          {/* Section 4 & 5 */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B1F3A] border-b border-slate-200 pb-2">
              <span className="text-[#1A73E8] ml-1.5">٤.</span>نظام النقاط ومنع التكرار ومصفوفة الصلاحيات
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white">
                    <th className="p-2.5 text-right border border-[#0B1F3A]">الحدث التربوي</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">النقاط</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">آلية الضبط ومنع التكرار</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">نشر مورد معتمد</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#137333]" dir="ltr">+١٠</td>
                    <td className="p-2.5 border border-slate-200">تُمنح مرة واحدة عند الاعتماد الثاني عبر معاملة ذرية.</td>
                  </tr>
                  <tr className="bg-[#F8FAFC]">
                    <td className="p-2.5 border border-slate-200 font-bold">أول تحميل من زميل آخر</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#1A73E8]" dir="ltr">+٢</td>
                    <td className="p-2.5 border border-slate-200">تُسجَّل مرة واحدة لكل زميل مختلف بمفتاح فريد.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">التحميل المتكرر أو الذاتي</td>
                    <td className="p-2.5 border border-slate-200 font-bold">لا نقاط (٠)</td>
                    <td className="p-2.5 border border-slate-200">يُفتح المورد للتصفح دون احتساب أي نقاط إضافية.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white">
                    <th className="p-2.5 text-right border border-[#0B1F3A]">الدور</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">الصلاحيات المتاحة</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">القيود الأمنية</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">معلم (Teacher)</td>
                    <td className="p-2.5 border border-slate-200">استكشاف الموارد، تحميلها وتقييمها، إرسال مشاركات، ومتابعة نقاطه.</td>
                    <td className="p-2.5 border border-slate-200">لا يرى غير المنشور لغيره ولا يعدّل دوره أو نقاطه.</td>
                  </tr>
                  <tr className="bg-[#F8FAFC]">
                    <td className="p-2.5 border border-slate-200 font-bold">مراجع (Reviewer)</td>
                    <td className="p-2.5 border border-slate-200">الموافقة الأولى أو الثانية، طلب التعديل، وسجل المراجعة.</td>
                    <td className="p-2.5 border border-slate-200">ممنوع من مراجعة مورده أو منح موافقتين للمورد نفسه.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">مسؤول (Admin)</td>
                    <td className="p-2.5 border border-slate-200">إدارة المناهج و CSV، ترقية الأدوار، وتصدير التقارير.</td>
                    <td className="p-2.5 border border-slate-200">تُسجَّل قراراته في سجل التدقيق دون تعديل صلاحية المشرف العام.</td>
                  </tr>
                  <tr className="bg-[#F8FAFC]">
                    <td className="p-2.5 border border-slate-200 font-bold">مشرف عام (Super Admin)</td>
                    <td className="p-2.5 border border-slate-200">تحديد نطاقات البريد الرسمية للوزارة، حدود الرفع، وتصفير الفصل.</td>
                    <td className="p-2.5 border border-slate-200">يخضع لنفس قواعد النقاط والمراجعة الثنائية دون استثناءات.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 6: Readiness */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B1F3A] border-b border-slate-200 pb-2">
              <span className="text-[#1A73E8] ml-1.5">٥.</span>الموقف التشغيلي الحالي وخطة التجربة الميدانية
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white">
                    <th className="p-2.5 text-right border border-[#0B1F3A]">المكوّن / المتطلب</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">الحالة الراهنة</th>
                    <th className="p-2.5 text-right border border-[#0B1F3A]">التفاصيل والإجراء المطلوب للاعتماد</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">واجهة المنصة وتصفح المناهج</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#137333]">جاهز ويعمل</td>
                    <td className="p-2.5 border border-slate-200">واجهة عربية RTL، شجرة مناهج واستيراد CSV، وبحث وفلاتر فعالة.</td>
                  </tr>
                  <tr className="bg-[#F8FAFC]">
                    <td className="p-2.5 border border-slate-200 font-bold">المراجعة الثنائية والنقاط والأمن</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#137333]">جاهز ومفحوص</td>
                    <td className="p-2.5 border border-slate-200">قواعد Firestore منشورة وتمنع النشر المباشر والمراجعة الذاتية وتكرار النقاط.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">مشاركة روابط Google التعليمية</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#137333]">جاهز ويعمل</td>
                    <td className="p-2.5 border border-slate-200">إرفاق روابط Drive / Slides / Forms مباشرة عبر مسار المراجعة الثنائية.</td>
                  </tr>
                  <tr className="bg-[#F8FAFC]">
                    <td className="p-2.5 border border-slate-200 font-bold">رفع الملفات المباشر (Cloud Storage)</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#B06000]">يتطلب تفعيلًا</td>
                    <td className="p-2.5 border border-slate-200">تفعيل Storage من لوحة التحكم السحابية ونشر ملف storage.rules المرفق.</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 border border-slate-200 font-bold">النطاق الرسمي لبريد الوزارة والاعتماد</td>
                    <td className="p-2.5 border border-slate-200 font-bold text-[#1A73E8]">يُضبط إداريًا</td>
                    <td className="p-2.5 border border-slate-200">إدخال نطاقات البريد الرسمية في الإعدادات واعتماد الشعار الرسمي وتشكيل لجنة المراجعين.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="border border-slate-200 rounded-xl bg-[#F8FAFC] p-4 text-xs text-slate-700 leading-relaxed">
              <strong className="text-[#0B1F3A]">خطة التجربة الميدانية المقترحة (٤ أسابيع):</strong>{' '}
              ١) الأسبوع الأول: اعتماد ٤ حسابات اختبارية واستيراد عينة دروس لمادتين · ٢) الأسبوعان الثاني والثالث: تجربة رفع ومراجعة ١٥–٢٠ موردًا من مدارس مختارة · ٣) الأسبوع الرابع: تفعيل النطاق الرسمي وتعميم المنصة تدريجيًا.
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
