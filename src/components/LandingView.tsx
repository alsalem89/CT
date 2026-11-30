import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  FolderUp,
  ShieldCheck,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { toArabicDigits } from '../utils/arabic';
import {
  GegLogo,
  GoogleColorMark,
  GoogleFourColorBar,
  MinistryOfEducationLogo,
} from './BrandEmblems';
import { MinistryProposalModal } from './MinistryProposalModal';
import type { ActiveTab } from './Navbar';

interface LandingViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

export function LandingView({ onNavigate }: LandingViewProps) {
  const {
    user,
    profile,
    publishedResources,
    teachers,
    authError,
    signInWithGoogle,
  } = usePlatform();
  const [heroImgError, setHeroImgError] = useState(false);
  const [mathImgError, setMathImgError] = useState(false);
  const [deskImgError, setDeskImgError] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);

  const totalDownloads = publishedResources.reduce(
    (sum, r) => sum + (r.uniqueDownloadsCount || 0),
    0
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Two-Column Balanced Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              {/* Institutional Co-Branding Strip: Ministry of Education + GEG Kuwait */}
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-200">
                <MinistryOfEducationLogo />
                <span className="h-8 w-px bg-slate-200" aria-hidden="true" />
                <GegLogo />
              </div>

              <p className="text-sm font-extrabold tracking-wide flex items-center gap-2 text-[#0B1F3A]">
                <span className="text-[#1A73E8]">أبدِع</span>
                <span aria-hidden="true" className="text-[#EA4335]">•</span>
                <span className="text-[#137333]">شارِك</span>
                <span aria-hidden="true" className="text-[#FBBC05]">•</span>
                <span className="text-[#C5221F]">ألهِم</span>
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#0B1F3A] leading-tight text-balance">
                منصة المعلم المبدع لتبادل الموارد التعليمية الرقمية
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                بيئة تربوية موثوقة لمعلمي وزارة التربية بدولة الكويت ومجموعات معلمي Google لتصميم ومشاركة العروض التقديمية والألعاب التفاعلية وأوراق العمل، وفق منهجية مراجعة ثنائية تضمن الجودة والاعتماد التربوي.
              </p>

              {authError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {user && profile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('explore')}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A73E8] text-white text-sm font-bold rounded-lg hover:bg-[#1557B0] transition-colors cursor-pointer"
                    >
                      <span>استكشاف مكتبة الموارد</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('share')}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-white text-[#0B1F3A] border border-slate-300 text-sm font-bold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FolderUp className="w-4 h-4 text-[#34A853]" />
                      <span>شارك إبداعك</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-3 px-6 py-3.5 bg-[#1A73E8] text-white text-sm font-bold rounded-lg hover:bg-[#1557B0] transition-colors cursor-pointer"
                  >
                    <span className="p-1 bg-white rounded-md inline-flex items-center justify-center">
                      <GoogleColorMark className="w-4 h-4" />
                    </span>
                    <span>تسجيل الدخول بحساب Google</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProposalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#F8FAFC] text-[#0B1F3A] border border-slate-300 text-sm font-bold rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#1A73E8]" />
                  <span>عرض / تحميل ملف الوزارة (PDF)</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 pt-2">
                <span>مراحل الصفوف من الأول إلى الثاني عشر</span>
                <span aria-hidden="true">·</span>
                <span>مراجعة واعتماد من مراجعين اثنين</span>
                <span aria-hidden="true">·</span>
                <span>نقاط تميز للمشاركات والتحميلات الفريدة</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-[#0B1F3A] flex flex-col">
                <GoogleFourColorBar />
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_creative_classroom_1795184853176.jpg"
                    alt="استوديو تعليمي حديث لتصميم الموارد التعليمية الرقمية"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full flex-1 object-cover"
                  />
                ) : (
                  <div className="w-full flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0B1F3A] to-[#1A73E8] text-white">
                    <BookOpen className="w-12 h-12 mb-3 text-[#FBBC05]" />
                    <div className="text-lg font-bold">المعلم المبدع</div>
                    <div className="text-sm text-slate-200">أبدِع • شارِك • ألهِم</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column KPI Strip below hero split with Google 4-color accents */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-slate-200">
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden">
              <div className="h-1 bg-[#4285F4]" />
              <div className="p-4">
                <div className="text-xs text-slate-500 mb-1">الموارد المنشورة والمعتمدة</div>
                <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                  {user ? toArabicDigits(publishedResources.length) : '١٠٠٪'}
                </div>
                <div className="text-xs text-[#1A73E8] font-medium mt-1">
                  {user ? 'متاحة للتصفح والتحميل' : 'معتمدة بمراجعة ثنائية'}
                </div>
              </div>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden">
              <div className="h-1 bg-[#34A853]" />
              <div className="p-4">
                <div className="text-xs text-slate-500 mb-1">المعلمون المسجلون</div>
                <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                  {user ? toArabicDigits(teachers.length) : '١ – ١٢'}
                </div>
                <div className="text-xs text-[#137333] font-medium mt-1">
                  {user ? 'ضمن شبكة المعلمين النشطين' : 'تغطية الصفوف الدراسية'}
                </div>
              </div>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden">
              <div className="h-1 bg-[#FBBC05]" />
              <div className="p-4">
                <div className="text-xs text-slate-500 mb-1">إجمالي التحميلات الفريدة</div>
                <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                  {user ? toArabicDigits(totalDownloads) : '+١٠ / +٢'}
                </div>
                <div className="text-xs text-[#B06000] mt-1 font-medium">
                  {user ? 'دون احتساب التكرار' : 'نقاط النشر والتحميل الفريد'}
                </div>
              </div>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden">
              <div className="h-1 bg-[#EA4335]" />
              <div className="p-4">
                <div className="text-xs text-slate-500 mb-1">رصيد نقاطك الحالي</div>
                <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                  {profile ? toArabicDigits(profile.totalPoints) : '٠'}
                </div>
                <div className="text-xs text-[#C5221F] font-medium mt-1">
                  {profile
                    ? `نقاط الفصل: ${toArabicDigits(profile.termPoints)}`
                    : 'سجل الدخول لعرض رصيدك'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow & Standards Section */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
            آلية العمل والجودة التربوية
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            مسار منظم يضمن موثوقية المحتوى التعليمي وتكافؤ الفرص في نظام المكافآت.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100 overflow-hidden">
              {!mathImgError ? (
                <img
                  src="/src/assets/images/math_geometry_visual_1795184852704.jpg"
                  alt="تنظيم المناهج حسب المرحلة والصف والدرس"
                  referrerPolicy="no-referrer"
                  onError={() => setMathImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-100 text-[#0B1F3A]">
                  <BookOpen className="w-10 h-10" />
                </div>
              )}
            </div>
            <div className="p-5 space-y-2 flex-1">
              <div className="text-xs font-bold text-[#1A73E8]">٠١. هيكلة المناهج</div>
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                تصفح متسلسل من المرحلة حتى الدرس
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                تنقل مرن عبر المرحلة التعليمية والصف من الأول حتى الثاني عشر ثم المادة والفصل والوحدة والدرس، مع بحث فوري وفلترة حسب نوع المورد.
              </p>
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-44 bg-[#0B1F3A] flex flex-col justify-between text-white overflow-hidden">
              <GoogleFourColorBar />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <ShieldCheck className="w-9 h-9 text-[#34A853]" />
                <div>
                  <div className="text-xs text-slate-300">حوكمة الاعتماد</div>
                  <div className="text-lg font-bold mt-1">موافقة مراجع أول ← مراجع ثانٍ</div>
                </div>
              </div>
            </div>
            <div className="p-5 space-y-2 flex-1">
              <div className="text-xs font-bold text-[#137333]">٠٢. التحقق الثنائي</div>
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                حماية صارمة للمراجعة والنشر
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                يظل المورد محجوبًا عن المعلمين حتى يعتمده مراجعان مختلفان. يمنع النظام مراجعة المؤلف لمورده أو احتساب موافقتين من نفس المراجع على مستوى قاعدة البيانات.
              </p>
            </div>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100 overflow-hidden">
              {!deskImgError ? (
                <img
                  src="/src/assets/images/teacher_workspace_visual_1795184854027.jpg"
                  alt="بيئة المعلم المبدع ونقاط التميز"
                  referrerPolicy="no-referrer"
                  onError={() => setDeskImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-100 text-[#B06000]">
                  <Award className="w-10 h-10" />
                </div>
              )}
            </div>
            <div className="p-5 space-y-2 flex-1">
              <div className="text-xs font-bold text-[#B06000]">٠٣. التميز والمكافآت</div>
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                نقاط موثوقة وسجل معاملات شفاف
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                يحصل المعلم على ١٠ نقاط عند نشر مورده، ونقطتين عن كل تحميل فريد أول من زميل آخر، مع لوحة شرف فصلية وتراكمية لأفضل ١٠ معلمين.
              </p>
            </div>
          </article>
        </div>

        {/* Helpful sample scenario callout */}
        <div className="mt-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#34A853] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-[#0B1F3A]">
                بيئة الاختبار الأولية جاهزة للتجربة
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                تتضمن المنصة بيانات نموذجية للتحقق السريع: المرحلة المتوسطة · الصف السادس · الرياضيات · الفصل الدراسي الأول · الدرس ١-١.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setProposalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#1A73E8] rounded-lg hover:bg-[#1557B0] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>عرض وتحميل ملف الوزارة (PDF)</span>
            </button>
            <a
              href="/api/ministry-proposal.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-xs font-bold text-[#0B1F3A] bg-[#F8FAFC] border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              فتح في تبويب جديد
            </a>
            <button
              type="button"
              onClick={() => (user ? onNavigate('explore') : void signInWithGoogle())}
              className="px-4 py-2 text-xs font-bold text-[#0B1F3A] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'تصفح الموارد الآن' : 'ابدأ بتسجيل الدخول'}
            </button>
          </div>
        </div>
      </section>

      <MinistryProposalModal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
      />
    </div>
  );
}
