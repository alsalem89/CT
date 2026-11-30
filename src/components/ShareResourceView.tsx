import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FileUp,
  Link2,
  Send,
  Trash2,
  Wand2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  deleteResource,
  resubmitEditedResource,
  submitNewResource,
  uploadResourceFile,
  validateUploadFile,
} from '../firebase/services';
import type {
  DeliveryMode,
  EducationalResource,
  ResourceType,
  StageId,
} from '../types/domain';
import {
  formatArabicDate,
  formatFileSizeArabic,
  GRADE_NAMES,
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
  SEMESTER_LABELS,
  STAGES,
  STAGE_LABELS,
  STATUS_LABELS,
  toArabicDigits,
  TOOLS_OPTIONS,
} from '../utils/arabic';
import { GoogleColorMark } from './BrandEmblems';

export function ShareResourceView() {
  const {
    user,
    profile,
    settings,
    membershipAllowed,
    subjects,
    units,
    lessons,
    myResources,
    signInWithGoogle,
  } = usePlatform();

  const [subTab, setSubTab] = useState<'form' | 'mine'>('form');
  const [editingResource, setEditingResource] =
    useState<EducationalResource | null>(null);

  const [stageId, setStageId] = useState<StageId>('middle');
  const [gradeNumber, setGradeNumber] = useState<number>(6);
  const [semester, setSemester] = useState<1 | 2>(1);
  const [subjectId, setSubjectId] = useState<string>('');
  const [unitId, setUnitId] = useState<string>('');
  const [lessonId, setLessonId] = useState<string>('');

  const [resourceType, setResourceType] = useState<ResourceType>('presentation');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [toolsUsed, setToolsUsed] = useState<string[]>(['Google Slides']);

  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('external_link');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);

  const [aiIdea, setAiIdea] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const maxUploadSizeMb = settings?.maxUploadSizeMb ?? 20;

  const availableGrades = useMemo(
    () => STAGES.find((s) => s.id === stageId)?.grades ?? [],
    [stageId]
  );

  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          s.stageId === stageId &&
          s.gradeNumber === gradeNumber &&
          s.semester === semester
      ),
    [subjects, stageId, gradeNumber, semester]
  );

  const filteredUnits = useMemo(
    () => units.filter((u) => u.subjectId === subjectId),
    [units, subjectId]
  );

  const filteredLessons = useMemo(
    () => lessons.filter((l) => l.unitId === unitId),
    [lessons, unitId]
  );

  const toggleTool = (tool: string) => {
    setToolsUsed((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const handleStartResubmit = (res: EducationalResource) => {
    setEditingResource(res);
    setStageId(res.stageId);
    setGradeNumber(res.gradeNumber);
    setSemester(res.semester);
    setSubjectId(res.subjectId);
    setUnitId(res.unitId);
    setLessonId(res.lessonId);
    setResourceType(res.resourceType);
    setTitle(res.title);
    setDescription(res.description);
    setKeywordsText(res.keywords.join('، '));
    setToolsUsed(res.toolsUsed);
    setDeliveryMode(res.deliveryMode);
    setExternalUrl(res.externalUrl || '');
    setSelectedFile(null);
    setRightsConfirmed(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubTab('form');
  };

  const handleCancelEdit = () => {
    setEditingResource(null);
    setTitle('');
    setDescription('');
    setKeywordsText('');
    setExternalUrl('');
    setSelectedFile(null);
    setRightsConfirmed(false);
    setSubmitError(null);
  };

  const handleDeleteOwnResource = async (resId: string) => {
    setDeletingId(resId);
    setSubmitError(null);
    try {
      await deleteResource(resId);
      setConfirmDeleteId(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'تعذر حذف المشاركة.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleGeminiSuggest = async () => {
    if (!user) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const token = await user.getIdToken();
      const subj = subjects.find((s) => s.id === subjectId);
      const unit = units.find((u) => u.id === unitId);
      const lesson = lessons.find((l) => l.id === lessonId);

      const res = await fetch('/api/gemini/suggest-resource', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stageName: STAGE_LABELS[stageId],
          gradeNumber,
          subjectName: subj?.name || '',
          unitTitle: unit?.title || '',
          lessonTitle: lesson?.title || '',
          teacherIdea: aiIdea || title,
          selectedTools: toolsUsed,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        suggestion?: {
          suggestedTitle?: string;
          suggestedDescription?: string;
          suggestedKeywords?: string[];
          suggestedResourceType?: ResourceType;
        };
      };
      if (!res.ok || !data.suggestion) {
        throw new Error(data.error || 'تعذر الحصول على اقتراح ذكي.');
      }
      if (data.suggestion.suggestedTitle) setTitle(data.suggestion.suggestedTitle);
      if (data.suggestion.suggestedDescription) {
        setDescription(data.suggestion.suggestedDescription);
      }
      if (Array.isArray(data.suggestion.suggestedKeywords)) {
        setKeywordsText(data.suggestion.suggestedKeywords.join('، '));
      }
      if (data.suggestion.suggestedResourceType) {
        setResourceType(data.suggestion.suggestedResourceType);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد الذكي.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const subj = subjects.find((s) => s.id === subjectId);
    const unit = units.find((u) => u.id === unitId);
    const lesson = lessons.find((l) => l.id === lessonId);

    if (!editingResource && (!subj || !unit || !lesson)) {
      setSubmitError('يرجى اختيار المادة والوحدة والدرس قبل إرسال المشاركة.');
      return;
    }

    if (deliveryMode === 'external_link') {
      try {
        const parsed = new URL(externalUrl.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          throw new Error('invalid');
        }
      } catch {
        setSubmitError('يرجى إدخال رابط صحيح يبدأ بـ https://');
        return;
      }
    } else if (deliveryMode === 'storage_file') {
      if (!selectedFile && !editingResource?.fileUrl) {
        setSubmitError('يرجى اختيار ملف لرفعه إلى Cloud Storage.');
        return;
      }
      if (selectedFile) {
        const fileErr = validateUploadFile(selectedFile, maxUploadSizeMb);
        if (fileErr) {
          setSubmitError(fileErr);
          return;
        }
      }
    }

    const keywords = keywordsText
      .split(/[،,]/)
      .map((k) => k.trim())
      .filter(Boolean);

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const resourceId =
        editingResource?.id ||
        `res_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      let storageMeta:
        | {
            storagePath: string;
            fileName: string;
            fileMimeType: string;
            fileSizeBytes: number;
            fileUrl: string;
          }
        | undefined;

      if (deliveryMode === 'storage_file' && selectedFile) {
        storageMeta = await uploadResourceFile(
          user.uid,
          resourceId,
          selectedFile,
          maxUploadSizeMb,
          setUploadProgress
        );
      }

      if (editingResource) {
        await resubmitEditedResource({
          resource: editingResource,
          resourceType,
          title,
          description,
          toolsUsed,
          keywords,
          deliveryMode,
          storageMeta,
          externalUrl: deliveryMode === 'external_link' ? externalUrl.trim() : undefined,
        });
        setSubmitSuccess(
          'تمت إعادة إرسال النسخة المعدلة بنجاح. ستبدأ الآن دورة اعتماد ثنائية جديدة من مراجعين اثنين.'
        );
        handleCancelEdit();
      } else if (subj && unit && lesson) {
        await submitNewResource({
          resourceId,
          author: profile,
          subject: subj,
          unit,
          lesson,
          resourceType,
          title,
          description,
          toolsUsed,
          keywords,
          deliveryMode,
          storageMeta,
          externalUrl: deliveryMode === 'external_link' ? externalUrl.trim() : undefined,
          rightsConfirmed,
        });
        setSubmitSuccess(
          'تم استلام مشاركتك بنجاح وحالتها الآن «بانتظار المراجعة». لن تظهر للمعلمين إلا بعد اعتمادها من مراجعين اثنين.'
        );
        setTitle('');
        setDescription('');
        setKeywordsText('');
        setExternalUrl('');
        setSelectedFile(null);
        setRightsConfirmed(false);
        setAiIdea('');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إرسال المشاركة.';
      if (msg.startsWith('CLOUD_STORAGE_SETUP_REQUIRED:')) {
        setSubmitError(
          msg.replace('CLOUD_STORAGE_SETUP_REQUIRED:', '').trim() +
            ' يمكنك مؤقتًا استخدام خيار «رابط Google أو لعبة تفاعلية / فيديو».'
        );
      } else {
        setSubmitError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!user || !profile) {
    return (
      <div className="max-w-[780px] mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
          سجّل الدخول لمشاركة إبداعاتك التعليمية
        </h2>
        <p className="text-sm text-slate-600">
          يتطلب رفع الموارد التعليمية وإدارتها تسجيل الدخول بحساب Google المعتمد.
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

  if (!membershipAllowed) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-14">
        <div className="bg-white border border-amber-300 rounded-xl p-8 space-y-3">
          <h2 className="text-xl font-extrabold text-[#0B1F3A]">
            الحساب غير مدرج ضمن النطاقات أو حسابات الاختبار المصرح بها
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            البريد الإلكتروني الحالي (<strong className="font-mono">{user.email}</strong>) غير مضاف حاليًا في قائمة حسابات الاختبار أو النطاقات المعتمدة من إدارة المنصة. يرجى التواصل مع مسؤول المنصة لإضافة بريدك أو النطاق الرسمي.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            شارك إبداعك
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ارفع موردًا تعليميًا أو أضف رابطًا تفاعليًا ليدخل مسار المراجعة الثنائية المعتمدة.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start">
          <button
            type="button"
            onClick={() => setSubTab('form')}
            className={`px-4 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'form'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            {editingResource ? 'تعديل وإعادة الإرسال' : 'مشاركة جديدة'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mine')}
            className={`px-4 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              subTab === 'mine'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            مشاركاتي ({toArabicDigits(myResources.length)})
          </button>
        </div>
      </div>

      {subTab === 'form' ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7"
        >
          {editingResource && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-amber-900 space-y-1">
                <div className="font-bold">
                  إعادة إرسال بعد طلب التعديل: {editingResource.title}
                </div>
                {editingResource.reviewNote && (
                  <div>ملاحظة المراجع: {editingResource.reviewNote}</div>
                )}
              </div>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-xs font-bold text-[#0B1F3A] underline cursor-pointer shrink-0"
              >
                إلغاء التعديل
              </button>
            </div>
          )}

          {submitSuccess && (
            <div className="p-4 bg-[#0D9488]/10 border border-[#0D9488]/30 rounded-lg flex items-start gap-3 text-sm text-[#0B1F3A]">
              <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <span>{submitSuccess}</span>
            </div>
          )}

          {submitError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-sm text-red-800">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">تنبيه أثناء الإرسال</div>
                <div className="text-xs leading-relaxed">{submitError}</div>
              </div>
            </div>
          )}

          {/* 1. Curriculum Position */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              ٠١. الموقع في هيكل المنهج
            </h2>
            {subjects.length === 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                لا توجد مواد أو دروس مضافة في المنهج بعد. يمكن لمسؤول المنصة إضافة المواد والدروس أو تفعيل البيانات النموذجية من لوحة الإدارة.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    المرحلة التعليمية
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={stageId}
                    onChange={(e) => {
                      const nextStage = e.target.value as StageId;
                      setStageId(nextStage);
                      const firstGrade =
                        STAGES.find((s) => s.id === nextStage)?.grades[0] ?? 1;
                      setGradeNumber(firstGrade);
                      setSubjectId('');
                      setUnitId('');
                      setLessonId('');
                    }}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الصف الدراسي
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={gradeNumber}
                    onChange={(e) => {
                      setGradeNumber(Number(e.target.value));
                      setSubjectId('');
                      setUnitId('');
                      setLessonId('');
                    }}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    {availableGrades.map((g) => (
                      <option key={g} value={g}>
                        {GRADE_NAMES[g]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الفصل الدراسي
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={semester}
                    onChange={(e) => {
                      setSemester(Number(e.target.value) as 1 | 2);
                      setSubjectId('');
                      setUnitId('');
                      setLessonId('');
                    }}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    <option value={1}>{SEMESTER_LABELS[1]}</option>
                    <option value={2}>{SEMESTER_LABELS[2]}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    المادة الدراسية
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setUnitId('');
                      setLessonId('');
                    }}
                    required={!editingResource}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    <option value="">اختر المادة...</option>
                    {filteredSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الوحدة
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={unitId}
                    onChange={(e) => {
                      setUnitId(e.target.value);
                      setLessonId('');
                    }}
                    required={!editingResource}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    <option value="">اختر الوحدة...</option>
                    {filteredUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الدرس
                  </label>
                  <select
                    disabled={Boolean(editingResource)}
                    value={lessonId}
                    onChange={(e) => setLessonId(e.target.value)}
                    required={!editingResource}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm disabled:opacity-60"
                  >
                    <option value="">اختر الدرس...</option>
                    {filteredLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* Optional Gemini Assistant */}
          <section className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <Wand2 className="w-4 h-4 text-[#0D9488]" />
                <span>مساعد Gemini للكتابة التربوية (اختياري)</span>
              </div>
              <span className="text-[11px] text-slate-500">
                يساعدك في صياغة العنوان والوصف والكلمات المفتاحية فقط — لا ينشر دون مراجعة بشرية ثنائية.
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={aiIdea}
                onChange={(e) => setAiIdea(e.target.value)}
                placeholder="اكتب فكرة مختصرة (مثال: لعبة تفاعلية لمقارنة الكسور عبر Wordwall)..."
                className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void handleGeminiSuggest()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0D9488] text-white text-xs font-bold rounded-lg hover:bg-[#0B7C72] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>
                  {aiLoading ? 'جاري الاقتراح...' : 'اقتراح البيانات تلقائيًا'}
                </span>
              </button>
            </div>
            {aiError && <p className="text-xs text-red-700">{aiError}</p>}
          </section>

          {/* 2. Resource Details */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              ٠٢. تفاصيل المشاركة التعليمية
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  نوع المورد
                </label>
                <select
                  value={resourceType}
                  onChange={(e) => setResourceType(e.target.value as ResourceType)}
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
                >
                  {RESOURCE_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  عنوان المشاركة
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: عرض تفاعلي لخطوات حل المسائل اللفظية"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الوصف التعليمي (الهدف وكيفية التوظيف في الحصة)
              </label>
              <textarea
                required
                minLength={10}
                maxLength={1500}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اشرح فكرة المورد والفئة المستهدفة وطريقة استخدامه مع الطلبة..."
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الأدوات المستخدمة في الإنشاء
              </label>
              <div className="flex flex-wrap gap-2">
                {TOOLS_OPTIONS.map((tool) => {
                  const active = toolsUsed.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => toggleTool(tool)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الكلمات المفتاحية (افصل بينها بفاصلة)
              </label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="مثال: رياضيات، الصف السادس، تفاعلي، تقويم تكويني"
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm"
              />
            </div>
          </section>

          {/* 3. File Upload or Link */}
          <section className="space-y-4 pt-2 border-t border-slate-100">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              ٠٣. إرفاق الملف أو الرابط التعليمي
            </h2>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDeliveryMode('external_link')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  deliveryMode === 'external_link'
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>رابط Google أو لعبة تفاعلية / فيديو</span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('storage_file')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  deliveryMode === 'storage_file'
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                <FileUp className="w-4 h-4" />
                <span>رفع ملف إلى Cloud Storage</span>
              </button>
            </div>

            {deliveryMode === 'external_link' ? (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  الرابط (Google Drive, Google Slides, Google Vids, Google Forms، أو لعبة تعليمية)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://docs.google.com/presentation/d/..."
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm text-left"
                />
                <p className="text-xs text-slate-500">
                  تأكد من ضبط صلاحيات المشاركة في Google Drive على «أي شخص لديه الرابط يمكنه العرض» ليتمكن المراجعون والمعلمون من المعاينة.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  اختر ملفًا (PDF, PPTX, DOCX, JPG, PNG — الحد الأقصى{' '}
                  {toArabicDigits(maxUploadSizeMb)} ميجابايت)
                </label>
                <input
                  type="file"
                  accept=".pdf,.pptx,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-slate-600 file:ml-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#0B1F3A] file:text-white hover:file:bg-[#132F54] cursor-pointer"
                />
                {selectedFile && (
                  <p className="text-xs text-[#0D9488] font-medium">
                    الملف المختار: {selectedFile.name} (
                    {formatFileSizeArabic(selectedFile.size)})
                  </p>
                )}
                {submitting && uploadProgress > 0 && (
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[#0D9488] h-2 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={rightsConfirmed}
              onChange={(e) => setRightsConfirmed(e.target.checked)}
              required
              className="mt-0.5 rounded border-slate-300 text-[#0D9488]"
            />
            <span>
              أقر بأن هذا المورد من تصميمي أو أملك حق مشاركته تربويًا، ولا يحتوي على أي بيانات شخصية أو صور تخص الطلبة.
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B1F3A] text-white text-sm font-bold rounded-lg hover:bg-[#132F54] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? 'جاري الإرسال...'
                  : editingResource
                  ? 'إرسال النسخة المعدلة للمراجعة'
                  : 'إرسال للمراجعة الثنائية'}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {myResources.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              لم تقم بإرسال أي مشاركات بعد.
            </div>
          ) : (
            myResources.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500">
                    <span className="font-bold text-[#0B1F3A]">
                      {STATUS_LABELS[r.status]}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{RESOURCE_TYPE_LABELS[r.resourceType]}</span>
                    <span className="mx-1.5">·</span>
                    <span>{r.lessonTitle}</span>
                    <span className="mx-1.5">·</span>
                    <span>النسخة {toArabicDigits(r.revisionNumber)}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{r.title}</h3>
                  {r.reviewNote && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 inline-block">
                      ملاحظة المراجع: {r.reviewNote}
                    </p>
                  )}
                  <div className="text-xs text-slate-500">
                    تاريخ الإرسال: {formatArabicDate(r.createdAt)} · التحميلات الفريدة:{' '}
                    {toArabicDigits(r.uniqueDownloadsCount)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {r.status === 'changes_requested' && (
                    <button
                      type="button"
                      onClick={() => handleStartResubmit(r)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg hover:bg-[#132F54] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل وإعادة الإرسال</span>
                    </button>
                  )}
                  {['pending_review', 'changes_requested', 'rejected'].includes(r.status) &&
                    (confirmDeleteId === r.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === r.id}
                          onClick={() => void handleDeleteOwnResource(r.id)}
                          className="px-3 py-2 bg-red-700 text-white text-xs font-bold rounded-lg hover:bg-red-800 cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === r.id ? 'جاري الحذف...' : 'تأكيد الحذف'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(r.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-700 border border-red-200 text-xs font-bold rounded-lg hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
