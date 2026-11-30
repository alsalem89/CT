import React, { useMemo, useState } from 'react';
import { BookOpen, Search, SlidersHorizontal } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { EducationalResource, ResourceType, StageId } from '../types/domain';
import {
  GRADE_NAMES,
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
  SEMESTER_LABELS,
  STAGES,
  STAGE_LABELS,
  toArabicDigits,
} from '../utils/arabic';
import { GoogleColorMark } from './BrandEmblems';
import { ResourceDetailView } from './ResourceDetailView';

export function ExploreResourcesView() {
  const { user, publishedResources, subjects, units, lessons, signInWithGoogle } =
    usePlatform();

  const [selectedStage, setSelectedStage] = useState<StageId | ''>('');
  const [selectedGrade, setSelectedGrade] = useState<number | ''>('');
  const [selectedSemester, setSelectedSemester] = useState<1 | 2 | ''>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [selectedType, setSelectedType] = useState<ResourceType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeResource, setActiveResource] =
    useState<EducationalResource | null>(null);

  const availableGrades = useMemo(() => {
    if (!selectedStage) return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    return STAGES.find((s) => s.id === selectedStage)?.grades ?? [];
  }, [selectedStage]);

  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          (!selectedStage || s.stageId === selectedStage) &&
          (!selectedGrade || s.gradeNumber === selectedGrade) &&
          (!selectedSemester || s.semester === selectedSemester)
      ),
    [subjects, selectedStage, selectedGrade, selectedSemester]
  );

  const filteredUnits = useMemo(
    () =>
      units.filter(
        (u) => !selectedSubjectId || u.subjectId === selectedSubjectId
      ),
    [units, selectedSubjectId]
  );

  const filteredLessons = useMemo(
    () =>
      lessons.filter(
        (l) =>
          (!selectedSubjectId || l.subjectId === selectedSubjectId) &&
          (!selectedUnitId || l.unitId === selectedUnitId)
      ),
    [lessons, selectedSubjectId, selectedUnitId]
  );

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedResources.filter((r) => {
      if (selectedStage && r.stageId !== selectedStage) return false;
      if (selectedGrade && r.gradeNumber !== selectedGrade) return false;
      if (selectedSemester && r.semester !== selectedSemester) return false;
      if (selectedSubjectId && r.subjectId !== selectedSubjectId) return false;
      if (selectedUnitId && r.unitId !== selectedUnitId) return false;
      if (selectedLessonId && r.lessonId !== selectedLessonId) return false;
      if (selectedType !== 'all' && r.resourceType !== selectedType) return false;
      if (q) {
        const haystack = [
          r.title,
          r.description,
          r.lessonTitle,
          r.subjectName,
          r.authorName,
          ...r.keywords,
          ...r.toolsUsed,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    publishedResources,
    selectedStage,
    selectedGrade,
    selectedSemester,
    selectedSubjectId,
    selectedUnitId,
    selectedLessonId,
    selectedType,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSelectedStage('');
    setSelectedGrade('');
    setSelectedSemester('');
    setSelectedSubjectId('');
    setSelectedUnitId('');
    setSelectedLessonId('');
    setSelectedType('all');
    setSearchQuery('');
  };

  if (!user) {
    return (
      <div className="max-w-[780px] mx-auto px-4 py-16 text-center space-y-4">
        <BookOpen className="w-12 h-12 text-[#1A73E8] mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
          سجّل الدخول لاستعراض الموارد المعتمدة
        </h2>
        <p className="text-sm text-slate-600">
          تُعرض الموارد التعليمية المعتمدة للأعضاء المسجلين من معلمي دولة الكويت.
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

  if (activeResource) {
    const latest =
      publishedResources.find((r) => r.id === activeResource.id) || activeResource;
    return (
      <ResourceDetailView
        resource={latest}
        onBack={() => setActiveResource(null)}
      />
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            استكشاف الموارد التعليمية المعتمدة
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            تصفح الموارد المنشورة عبر القوائم المتسلسلة للمناهج أو ابحث بعنوان الدرس والكلمات المفتاحية.
          </p>
        </div>
        <div className="text-xs font-bold text-slate-600 tabular-nums">
          النتائج المعروضة: {toArabicDigits(filteredResources.length)} مورد معتمد
        </div>
      </div>

      {/* Cascading Curriculum Filter Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
            <SlidersHorizontal className="w-4 h-4 text-[#0D9488]" />
            <span>التصفح المتسلسل للمنهج والبحث</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-bold text-[#0D9488] hover:underline cursor-pointer"
          >
            إعادة تعيين الفلاتر
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم الدرس (مثل: ١-١)، عنوان المورد، الأداة، أو الكلمات المفتاحية..."
            className="w-full pr-10 pl-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={selectedStage}
            onChange={(e) => {
              setSelectedStage(e.target.value as StageId | '');
              setSelectedGrade('');
              setSelectedSubjectId('');
              setSelectedUnitId('');
              setSelectedLessonId('');
            }}
            aria-label="المرحلة التعليمية"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كل المراحل</option>
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={selectedGrade}
            onChange={(e) => {
              setSelectedGrade(e.target.value ? Number(e.target.value) : '');
              setSelectedSubjectId('');
              setSelectedUnitId('');
              setSelectedLessonId('');
            }}
            aria-label="الصف الدراسي"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كل الصفوف (١–١٢)</option>
            {availableGrades.map((g) => (
              <option key={g} value={g}>
                {GRADE_NAMES[g]}
              </option>
            ))}
          </select>

          <select
            value={selectedSemester}
            onChange={(e) => {
              setSelectedSemester(
                e.target.value ? (Number(e.target.value) as 1 | 2) : ''
              );
              setSelectedSubjectId('');
              setSelectedUnitId('');
              setSelectedLessonId('');
            }}
            aria-label="الفصل الدراسي"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كلا الفصلين</option>
            <option value="1">{SEMESTER_LABELS[1]}</option>
            <option value="2">{SEMESTER_LABELS[2]}</option>
          </select>

          <select
            value={selectedSubjectId}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setSelectedUnitId('');
              setSelectedLessonId('');
            }}
            aria-label="المادة الدراسية"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كل المواد</option>
            {filteredSubjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name} ({GRADE_NAMES[subj.gradeNumber]})
              </option>
            ))}
          </select>

          <select
            value={selectedUnitId}
            onChange={(e) => {
              setSelectedUnitId(e.target.value);
              setSelectedLessonId('');
            }}
            aria-label="الوحدة الدراسية"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كل الوحدات</option>
            {filteredUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.title}
              </option>
            ))}
          </select>

          <select
            value={selectedLessonId}
            onChange={(e) => setSelectedLessonId(e.target.value)}
            aria-label="الدرس"
            className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-medium text-[#0F172A]"
          >
            <option value="">كل الدروس</option>
            {filteredLessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </div>

        {/* Resource Type Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedType('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedType === 'all'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-[#F8FAFC] text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            الكل
          </button>
          {RESOURCE_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedType(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedType === t.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-[#F8FAFC] text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filteredResources.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-[#0B1F3A]">
            لا توجد موارد منشورة مطابقة للبحث الحالي
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            تظهر هنا الموارد التي أكملت المراجعة الثنائية فقط. يمكنك تعديل خيارات الفلترة أو مشاركة مورد جديد ليدخل دورة الاعتماد.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredResources.map((r) => {
            const avg =
              r.ratingCount > 0 ? (r.ratingSum / r.ratingCount).toFixed(1) : '—';
            return (
              <article
                key={r.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#0D9488] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-slate-500 truncate">
                    <span className="font-bold text-[#0D9488]">
                      {RESOURCE_TYPE_LABELS[r.resourceType]}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{r.subjectName}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{GRADE_NAMES[r.gradeNumber]}</span>
                  </div>

                  <h3 className="text-lg font-bold text-[#0B1F3A] line-clamp-2">
                    {r.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {r.description}
                  </p>

                  <div className="text-xs text-slate-500 truncate">
                    {STAGE_LABELS[r.stageId]} · {r.lessonTitle}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 truncate">
                    <span className="font-semibold text-[#0B1F3A]">
                      {r.authorName}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {toArabicDigits(r.uniqueDownloadsCount)} تحميل
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums text-[#C69214] font-bold">
                      ★ {avg === '—' ? 'جديد' : toArabicDigits(avg)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveResource(r)}
                    className="px-3.5 py-1.5 text-xs font-bold text-[#0B1F3A] bg-[#F8FAFC] border border-slate-300 rounded-lg hover:bg-[#0B1F3A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    معاينة وتحميل
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
