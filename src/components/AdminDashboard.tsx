import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { MinistryProposalModal } from './MinistryProposalModal';
import { firebaseConfig } from '../firebase/config';
import {
  createLesson,
  createSubject,
  createUnit,
  CsvCurriculumRow,
  deleteCurriculumItem,
  deleteRoleInvite,
  fetchAdminDatasets,
  importCurriculumRows,
  LiveAuditCheckResult,
  runLiveFirestoreAuditChecks,
  savePlatformSettings,
  seedExtendedTestCurriculum,
  seedSampleGrade6Math,
  startNewAcademicTerm,
  updateCurriculumItem,
  updateUserRoleAndActive,
  upsertRoleInvite,
} from '../firebase/services';
import type {
  AcademicTerm,
  AuditLog,
  Lesson,
  PointTransaction,
  RoleInvite,
  StageId,
  Subject,
  TeacherPrivate,
  TeacherProfile,
  Unit,
  UserRole,
} from '../types/domain';
import {
  exportCsv,
  formatArabicDate,
  GRADE_NAMES,
  RESOURCE_TYPE_LABELS,
  ROLE_LABELS,
  SEMESTER_LABELS,
  STAGES,
  STAGE_LABELS,
  STATUS_LABELS,
  toArabicDigits,
} from '../utils/arabic';

export function AdminDashboard() {
  const {
    profile,
    settings,
    teachers,
    allResourcesForReviewers,
    subjects,
    units,
    lessons,
  } = usePlatform();

  const [tab, setTab] = useState<
    'overview' | 'users' | 'curriculum' | 'settings' | 'audit'
  >('overview');

  const [privateRecords, setPrivateRecords] = useState<TeacherPrivate[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [pointTransactions, setPointTransactions] = useState<PointTransaction[]>([]);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [allTeachers, setAllTeachers] = useState<TeacherProfile[]>([]);
  const [roleInvites, setRoleInvites] = useState<RoleInvite[]>([]);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);

  // Role invite form state for 4 test roles (Teacher, Reviewer 1, Reviewer 2, Admin)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Teacher' | 'Reviewer' | 'Admin'>('Reviewer');
  const [inviteLabel, setInviteLabel] = useState('مراجع أول (تجريبي)');
  const [inviteSchool, setInviteSchool] = useState('');
  const [inviteSpecialty, setInviteSpecialty] = useState('');

  // Curriculum inline editing state
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [editUnitTitle, setEditUnitTitle] = useState('');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editLessonCode, setEditLessonCode] = useState('');
  const [editLessonTitle, setEditLessonTitle] = useState('');

  // Live audit diagnostic state
  const [liveResults, setLiveResults] = useState<LiveAuditCheckResult[]>([]);
  const [runningLiveChecks, setRunningLiveChecks] = useState(false);

  // Settings form state
  const [domainsText, setDomainsText] = useState('');
  const [testEmailsText, setTestEmailsText] = useState('');
  const [strictEnforcement, setStrictEnforcement] = useState(true);
  const [maxUploadMb, setMaxUploadMb] = useState(20);

  // New Term form
  const [newTermName, setNewTermName] = useState('');
  const [newTermStart, setNewTermStart] = useState('2027-02-01');
  const [newTermEnd, setNewTermEnd] = useState('2027-06-15');

  // Curriculum forms
  const [subjStage, setSubjStage] = useState<StageId>('middle');
  const [subjGrade, setSubjGrade] = useState<number>(6);
  const [subjSemester, setSubjSemester] = useState<1 | 2>(1);
  const [subjName, setSubjName] = useState('');

  const [unitSubjectId, setUnitSubjectId] = useState('');
  const [unitTitle, setUnitTitle] = useState('');

  const [lessonUnitId, setLessonUnitId] = useState('');
  const [lessonCode, setLessonCode] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonKeywords, setLessonKeywords] = useState('');

  // CSV Import
  const [csvText, setCsvText] = useState('');

  const isAdmin = profile && ['Admin', 'Super Admin'].includes(profile.role);
  const isSuperAdmin = profile?.role === 'Super Admin';

  const reloadAdminData = async () => {
    try {
      const data = await fetchAdminDatasets();
      setPrivateRecords(data.privateRecords);
      setAuditLogs(data.auditLogs);
      setPointTransactions(data.pointTransactions);
      setTerms(data.terms);
      setAllTeachers(data.allTeachers);
      setRoleInvites(data.roleInvites);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل بيانات الإدارة.');
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    void reloadAdminData();
  }, [isAdmin]);

  useEffect(() => {
    if (!settings) return;
    setDomainsText(settings.allowedDomains.join('\n'));
    setTestEmailsText(settings.testEmails.join('\n'));
    setStrictEnforcement(settings.strictDomainEnforcement);
    setMaxUploadMb(settings.maxUploadSizeMb);
  }, [settings]);

  const emailMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of privateRecords) map.set(p.uid, p.email);
    return map;
  }, [privateRecords]);

  const metrics = useMemo(() => {
    const approved = allResourcesForReviewers.filter(
      (r) => r.status === 'published'
    );
    const pending = allResourcesForReviewers.filter(
      (r) => r.status === 'pending_review' || r.status === 'first_approved'
    );
    const totalDownloads = allResourcesForReviewers.reduce(
      (sum, r) => sum + (r.uniqueDownloadsCount || 0),
      0
    );

    const bySubjectMap = new Map<string, { name: string; count: number; downloads: number }>();
    for (const r of allResourcesForReviewers) {
      const prev = bySubjectMap.get(r.subjectName) || {
        name: r.subjectName,
        count: 0,
        downloads: 0,
      };
      prev.count += 1;
      prev.downloads += r.uniqueDownloadsCount || 0;
      bySubjectMap.set(r.subjectName, prev);
    }
    const topSubjects = [...bySubjectMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalTeachers: teachers.length,
      totalSubmissions: allResourcesForReviewers.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      totalDownloads,
      topSubjects,
    };
  }, [teachers, allResourcesForReviewers]);

  if (!profile || !isAdmin) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0B1F3A]">
          هذه اللوحة متاحة لمسؤولي المنصة فقط.
        </h2>
      </div>
    );
  }

  const clearAlerts = () => {
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setBusy(true);
    try {
      const allowedDomains = domainsText
        .split(/[\n,،]/)
        .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
        .filter(Boolean);
      const testEmails = testEmailsText
        .split(/[\n,،]/)
        .map((em) => em.trim().toLowerCase())
        .filter(Boolean);

      await savePlatformSettings(
        {
          allowedDomains,
          testEmails,
          strictDomainEnforcement: strictEnforcement,
          maxUploadSizeMb: maxUploadMb,
          activeTermId: settings?.activeTermId || 'term_2026_1',
          activeTermName:
            settings?.activeTermName || 'الفصل الدراسي الأول ٢٠٢٦–٢٠٢٧',
          updatedBy: profile.uid,
        },
        profile.displayName
      );
      setStatusMsg('تم حفظ إعدادات العضوية وحدود الرفع بنجاح.');
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setBusy(false);
    }
  };

  const handleRoleUpdate = async (
    targetUid: string,
    targetName: string,
    role: UserRole,
    active: boolean
  ) => {
    clearAlerts();
    setBusy(true);
    try {
      await updateUserRoleAndActive({
        targetUid,
        targetName,
        role,
        active,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setStatusMsg(`تم تحديث صلاحية ${targetName}.`);
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تعديل الصلاحية.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedSample = async () => {
    clearAlerts();
    setBusy(true);
    try {
      await seedSampleGrade6Math(profile.uid, profile.displayName);
      setStatusMsg(
        'تم إدراج البيانات النموذجية: المرحلة المتوسطة · الصف السادس · الرياضيات · الفصل الأول · الدرس ١-١.'
      );
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إدراج البيانات النموذجية.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedExtended = async () => {
    clearAlerts();
    setBusy(true);
    try {
      const res = await seedExtendedTestCurriculum(profile.uid, profile.displayName);
      setStatusMsg(
        res.added > 0
          ? `تمت إضافة ${toArabicDigits(res.added)} عناصر تجريبية عبر المراحل الثلاث (الابتدائية، المتوسطة، الثانوية).`
          : 'شجرة الاختبار الموسعة مهيأة مسبقًا بالكامل.'
      );
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تهيئة شجرة الاختبار الموسعة.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setBusy(true);
    try {
      await upsertRoleInvite({
        email: inviteEmail,
        role: inviteRole,
        label: inviteLabel,
        schoolHint: inviteSchool,
        specialtyHint: inviteSpecialty,
        stageHint: 'middle',
        active: true,
        actorId: profile.uid,
        actorName: profile.displayName,
        currentSettings: settings,
      });
      setStatusMsg(`تمت تهيئة الصلاحية المسبقة (${ROLE_LABELS[inviteRole]}) للبريد ${inviteEmail.trim()} وإضافته لحسابات الاختبار.`);
      setInviteEmail('');
      setInviteSchool('');
      setInviteSpecialty('');
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ دعوة الدور المسبقة.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInvite = async (inv: RoleInvite) => {
    clearAlerts();
    setBusy(true);
    try {
      await deleteRoleInvite({
        inviteId: inv.id,
        email: inv.email,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setStatusMsg(`تمت إزالة الدعوة المسبقة للبريد ${inv.email}.`);
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إزالة الدعوة.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCurriculumEdit = async (
    type: 'subjects' | 'units' | 'lessons',
    id: string
  ) => {
    clearAlerts();
    setBusy(true);
    try {
      if (type === 'subjects' && editSubjectName.trim().length >= 2) {
        await updateCurriculumItem(
          'subjects',
          id,
          { name: editSubjectName.trim() },
          { id: profile.uid, name: profile.displayName, label: `المادة ${editSubjectName.trim()}` }
        );
        setEditingSubject(null);
      } else if (type === 'units' && editUnitTitle.trim().length >= 2) {
        await updateCurriculumItem(
          'units',
          id,
          { title: editUnitTitle.trim() },
          { id: profile.uid, name: profile.displayName, label: `الوحدة ${editUnitTitle.trim()}` }
        );
        setEditingUnit(null);
      } else if (type === 'lessons' && editLessonTitle.trim().length >= 2) {
        await updateCurriculumItem(
          'lessons',
          id,
          {
            lessonCode: editLessonCode.trim() || '١-١',
            title: editLessonTitle.trim(),
          },
          { id: profile.uid, name: profile.displayName, label: `الدرس ${editLessonTitle.trim()}` }
        );
        setEditingLesson(null);
      }
      setStatusMsg('تم حفظ تعديل المنهج بنجاح.');
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ التعديل.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCurriculum = async (
    type: 'subjects' | 'units' | 'lessons',
    id: string,
    label: string
  ) => {
    clearAlerts();
    setBusy(true);
    try {
      await deleteCurriculumItem(type, id, {
        id: profile.uid,
        name: profile.displayName,
        label,
      });
      setStatusMsg(`تم حذف «${label}» بنجاح.`);
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف العنصر.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunLiveChecks = async () => {
    clearAlerts();
    setRunningLiveChecks(true);
    try {
      const checks = await runLiveFirestoreAuditChecks({ profile });
      try {
        const healthRes = await fetch('/api/health');
        const healthJson = (await healthRes.json()) as { ok?: boolean };
        checks.push({
          id: 'LIVE-09',
          title: 'فحص جاهزية خادم Express (/api/health)',
          passed: healthRes.ok && Boolean(healthJson.ok),
          detail: `HTTP ${healthRes.status} — الخدمة مستجيبة.`,
        });
      } catch (err) {
        checks.push({
          id: 'LIVE-09',
          title: 'فحص جاهزية خادم Express (/api/health)',
          passed: false,
          detail: err instanceof Error ? err.message : String(err),
        });
      }
      setLiveResults(checks);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تنفيذ الفحص الحي.');
    } finally {
      setRunningLiveChecks(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName.trim()) return;
    clearAlerts();
    setBusy(true);
    try {
      await createSubject({
        stageId: subjStage,
        gradeNumber: subjGrade,
        semester: subjSemester,
        name: subjName.trim(),
        order: subjects.length + 1,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setSubjName('');
      setStatusMsg('تمت إضافة المادة الدراسية بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إضافة المادة.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const subj = subjects.find((s) => s.id === unitSubjectId);
    if (!subj || !unitTitle.trim()) return;
    clearAlerts();
    setBusy(true);
    try {
      await createUnit({
        subject: subj,
        title: unitTitle.trim(),
        order: units.filter((u) => u.subjectId === subj.id).length + 1,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setUnitTitle('');
      setStatusMsg('تمت إضافة الوحدة بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إضافة الوحدة.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const unit = units.find((u) => u.id === lessonUnitId);
    if (!unit || !lessonTitle.trim()) return;
    clearAlerts();
    setBusy(true);
    try {
      await createLesson({
        unit,
        lessonCode: lessonCode.trim() || '١-١',
        title: lessonTitle.trim(),
        keywords: lessonKeywords
          .split(/[،,]/)
          .map((k) => k.trim())
          .filter(Boolean),
        order: lessons.filter((l) => l.unitId === unit.id).length + 1,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setLessonCode('');
      setLessonTitle('');
      setLessonKeywords('');
      setStatusMsg('تمت إضافة الدرس بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إضافة الدرس.');
    } finally {
      setBusy(false);
    }
  };

  const handleCsvImport = async () => {
    clearAlerts();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setErrorMsg('يرجى لصق بيانات CSV أو اختيار ملف أولًا.');
      return;
    }

    const parsedRows: CsvCurriculumRow[] = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (i === 0 && (cols[0] === 'stageId' || cols[0] === 'المرحلة')) continue;
      if (cols.length < 7) continue;

      const stageRaw = cols[0].toLowerCase();
      const stageId: StageId =
        stageRaw === 'primary' || stageRaw.includes('ابتدائي')
          ? 'primary'
          : stageRaw === 'high' || stageRaw.includes('ثانوي')
          ? 'high'
          : 'middle';

      const gradeNumber = Math.min(12, Math.max(1, Number(cols[1]) || 6));
      const semester: 1 | 2 = Number(cols[2]) === 2 ? 2 : 1;
      const subjectName = cols[3];
      const unitTitle = cols[4];
      const lessonCode = cols[5];
      const lessonTitle = cols[6];
      const keywords = (cols[7] || '')
        .split(/[;|]/)
        .map((k) => k.trim())
        .filter(Boolean);

      if (subjectName && unitTitle && lessonTitle) {
        parsedRows.push({
          stageId,
          gradeNumber,
          semester,
          subjectName,
          unitTitle,
          lessonCode: lessonCode || `${i + 1}`,
          lessonTitle,
          keywords,
        });
      }
    }

    if (parsedRows.length === 0) {
      setErrorMsg('لم يتم العثور على صفوف صالحة في ملف CSV.');
      return;
    }

    setBusy(true);
    try {
      const res = await importCurriculumRows(
        parsedRows,
        subjects,
        units,
        profile.uid,
        profile.displayName
      );
      setStatusMsg(
        `تم استيراد ${toArabicDigits(res.subjectsAdded)} مواد و${toArabicDigits(
          res.unitsAdded
        )} وحدات و${toArabicDigits(res.lessonsAdded)} دروس بنجاح.`
      );
      setCsvText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر استيراد ملف CSV.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !newTermName.trim()) return;
    clearAlerts();
    setBusy(true);
    try {
      await startNewAcademicTerm({
        termName: newTermName.trim(),
        startDate: newTermStart,
        endDate: newTermEnd,
        currentSettings: settings,
        teachers,
        actorId: profile.uid,
        actorName: profile.displayName,
      });
      setNewTermName('');
      setStatusMsg('تم بدء الفصل الدراسي الجديد وتصفير الترتيب الفصلي مع حفظ النقاط التراكمية.');
      await reloadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر بدء الفصل الجديد.');
    } finally {
      setBusy(false);
    }
  };

  const exportResourcesReport = () => {
    exportCsv(
      'creative-teacher-resources.csv',
      [
        'العنوان',
        'المؤلف',
        'المرحلة',
        'الصف',
        'المادة',
        'الدرس',
        'النوع',
        'الحالة',
        'التحميلات الفريدة',
        'متوسط التقييم',
      ],
      allResourcesForReviewers.map((r) => [
        r.title,
        r.authorName,
        STAGE_LABELS[r.stageId],
        GRADE_NAMES[r.gradeNumber],
        r.subjectName,
        r.lessonTitle,
        RESOURCE_TYPE_LABELS[r.resourceType],
        STATUS_LABELS[r.status],
        r.uniqueDownloadsCount,
        r.ratingCount > 0 ? (r.ratingSum / r.ratingCount).toFixed(1) : '0',
      ])
    );
  };

  const exportTeachersReport = () => {
    const sorted = [...teachers].sort((a, b) => b.totalPoints - a.totalPoints);
    exportCsv(
      'creative-teacher-ranking.csv',
      [
        'الترتيب',
        'الاسم',
        'البريد الإلكتروني',
        'المدرسة',
        'التخصص',
        'الدور',
        'المشاركات',
        'التحميلات الفريدة',
        'نقاط الفصل',
        'النقاط التراكمية',
      ],
      sorted.map((t, i) => [
        i + 1,
        t.displayName,
        emailMap.get(t.uid) || '',
        t.school,
        t.specialty,
        t.role,
        t.sharesCount,
        t.uniqueDownloadsCount,
        t.termPoints,
        t.totalPoints,
      ])
    );
  };

  const exportPointsReport = () => {
    exportCsv(
      'creative-teacher-points-ledger.csv',
      ['المعلم', 'النقاط', 'النوع', 'السبب', 'المورد', 'الفصل'],
      pointTransactions.map((tx) => [
        tx.teacherName,
        tx.points,
        tx.type,
        tx.reason,
        tx.resourceTitle || '',
        tx.termId,
      ])
    );
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            لوحة تحكم الإدارة
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            حوكمة المنصة، إدارة المستخدمين والصلاحيات، هيكلة المناهج، ونطاقات العضوية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {[
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'users', label: 'المستخدمون' },
            { id: 'curriculum', label: 'المناهج والفصول' },
            { id: 'settings', label: 'العضوية والتخزين' },
            { id: 'audit', label: 'التقارير والتدقيق' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2 text-xs font-bold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 bg-[#0D9488]/10 border border-[#0D9488]/30 rounded-lg text-xs font-medium text-[#0B1F3A]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">عدد المعلمين</div>
              <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                {toArabicDigits(metrics.totalTeachers)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">إجمالي المشاركات</div>
              <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                {toArabicDigits(metrics.totalSubmissions)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">المشاركات المعتمدة</div>
              <div className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">
                {toArabicDigits(metrics.approvedCount)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">قيد المراجعة</div>
              <div className="text-2xl font-extrabold text-[#C69214] tabular-nums mt-1">
                {toArabicDigits(metrics.pendingCount)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">التحميلات الفريدة</div>
              <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                {toArabicDigits(metrics.totalDownloads)}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                ملف العرض التقديمي الرسمي لوزارة التربية (PDF)
              </h2>
              <p className="text-xs text-slate-600">
                وثيقة تعريفية متكاملة بالعربية (٤ صفحات) تشرح الرؤية، هيكلة المناهج، المراجعة الثنائية، نظام النقاط، والأمان السيبراني.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setProposalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1A73E8] text-white text-xs font-bold rounded-lg hover:bg-[#1557B0] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>عرض وتحميل ملف الوزارة (PDF)</span>
              </button>
              <a
                href="/api/ministry-proposal.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-300 text-[#0B1F3A] text-xs font-bold rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#34A853]" />
                <span>فتح في تبويب جديد</span>
              </a>
            </div>
          </div>
          <MinistryProposalModal
            open={proposalOpen}
            onClose={() => setProposalOpen(false)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                أكثر المواد التعليمية نشاطًا
              </h2>
              {metrics.topSubjects.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  لا توجد مشاركات مسجلة بعد.
                </p>
              ) : (
                <div className="space-y-3">
                  {metrics.topSubjects.map((s) => {
                    const max = metrics.topSubjects[0]?.count || 1;
                    const pct = Math.round((s.count / max) * 100);
                    return (
                      <div key={s.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0B1F3A]">{s.name}</span>
                          <span className="text-slate-500 tabular-nums">
                            {toArabicDigits(s.count)} مورد ·{' '}
                            {toArabicDigits(s.downloads)} تحميل فريد
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-2 bg-[#0D9488]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#0D9488]" />
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  حالة ضوابط الأمان والمراجعة الثنائية (Server Rules)
                </h2>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                  <span>
                    لا يمكن نشر المورد بموافقة واحدة (الانتقال من pending_review محصور بـ first_approved).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                  <span>
                    يُمنع نفس المراجع من احتساب موافقتين (reviewer2Id ≠ reviewer1Id) ويُمنع المؤلف من مراجعة مورده.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                  <span>
                    الموارد غير المعتمدة محجوبة في قواعد Firestore عن الاستعلامات العامة للمعلمين.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                  <span>
                    نقاط النشر (+١٠) ونقاط التحميل الفريد (+٢) محمية بمعرفات معاملات حتمية وتُحسب مرة واحدة فقط.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS & ROLES */}
      {tab === 'users' && (
        <div className="space-y-6">
          {/* Pre-Assigned Test Accounts & Role Invites */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  تهيئة حسابات الاختبار والأدوار المسبقة (المعلم · المراجع الأول · المراجع الثاني · المدير)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  نظرًا لأن تسجيل الدخول يتم عبر Google فقط، أضف بريد كل حساب اختبار هنا قبل دخوله الأول ليحصل تلقائيًا على دوره وصلاحية العضوية فور تسجيل الدخول.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { role: 'Teacher' as const, label: 'معلم (تجريبي)' },
                  { role: 'Reviewer' as const, label: 'مراجع أول (تجريبي)' },
                  { role: 'Reviewer' as const, label: 'مراجع ثانٍ (تجريبي)' },
                  { role: 'Admin' as const, label: 'مدير نظام (تجريبي)' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setInviteRole(preset.role);
                      setInviteLabel(preset.label);
                    }}
                    className="px-2.5 py-1.5 bg-[#F8FAFC] border border-slate-200 rounded-md text-[11px] font-bold text-[#0B1F3A] hover:border-[#0D9488] cursor-pointer"
                  >
                    قالب: {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSaveInvite(e)}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  البريد الإلكتروني لحساب Google
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="reviewer1.test@gmail.com"
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs text-left font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  الدور المخصص
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as 'Teacher' | 'Reviewer' | 'Admin')
                  }
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Teacher">{ROLE_LABELS.Teacher}</option>
                  <option value="Reviewer">{ROLE_LABELS.Reviewer}</option>
                  <option value="Admin">{ROLE_LABELS.Admin}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  الوصف / الدور الاختباري
                </label>
                <input
                  type="text"
                  required
                  value={inviteLabel}
                  onChange={(e) => setInviteLabel(e.target.value)}
                  placeholder="مراجع أول (تجريبي)"
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg hover:bg-[#132F54] cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>اعتماد الحساب مسبقًا</span>
              </button>
            </form>

            {roleInvites.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 font-bold">البريد الإلكتروني</th>
                      <th className="py-2 px-3 font-bold">الوصف</th>
                      <th className="py-2 px-3 font-bold">الدور المسبق</th>
                      <th className="py-2 px-3 font-bold">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roleInvites.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2 px-3 font-mono text-[11px]">{inv.email}</td>
                        <td className="py-2 px-3 font-semibold text-[#0B1F3A]">{inv.label}</td>
                        <td className="py-2 px-3">{ROLE_LABELS[inv.role]}</td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteInvite(inv)}
                            className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>إزالة</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                إدارة المعلمين والمراجعين والصلاحيات ({toArabicDigits((allTeachers.length > 0 ? allTeachers : teachers).length)})
              </h2>
              <button
                type="button"
                onClick={() => void reloadAdminData()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-bold">الاسم</th>
                    <th className="py-3 px-4 font-bold">البريد الإلكتروني</th>
                    <th className="py-3 px-4 font-bold">المدرسة والتخصص</th>
                    <th className="py-3 px-4 font-bold">النقاط</th>
                    <th className="py-3 px-4 font-bold">الصلاحية</th>
                    <th className="py-3 px-4 font-bold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(allTeachers.length > 0 ? allTeachers : teachers).map((t) => {
                    const email = emailMap.get(t.uid) || '—';
                    const disableRoleSelect =
                      busy || (t.role === 'Super Admin' && !isSuperAdmin);
                    return (
                      <tr key={t.uid} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-[#0B1F3A]">
                          {t.displayName}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                          {email}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {t.school || '—'} · {t.specialty || '—'}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-bold">
                          {toArabicDigits(t.totalPoints)}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            disabled={disableRoleSelect}
                            value={t.role}
                            onChange={(e) =>
                              void handleRoleUpdate(
                                t.uid,
                                t.displayName,
                                e.target.value as UserRole,
                                t.active
                              )
                            }
                            className="px-2.5 py-1.5 bg-[#F8FAFC] border border-slate-200 rounded-md text-xs font-medium"
                          >
                            <option value="Teacher">{ROLE_LABELS.Teacher}</option>
                            <option value="Reviewer">{ROLE_LABELS.Reviewer}</option>
                            {isSuperAdmin && (
                              <>
                                <option value="Admin">{ROLE_LABELS.Admin}</option>
                                <option value="Super Admin">
                                  {ROLE_LABELS['Super Admin']}
                                </option>
                              </>
                            )}
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={disableRoleSelect}
                            onClick={() =>
                              void handleRoleUpdate(
                                t.uid,
                                t.displayName,
                                t.role,
                                !t.active
                              )
                            }
                            className={`px-2.5 py-1 text-[11px] font-bold rounded border cursor-pointer ${
                              t.active
                                ? 'bg-[#0D9488]/10 text-[#0D9488] border-[#0D9488]/30'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {t.active ? 'نشط' : 'موقوف'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CURRICULUM & TERMS */}
      {tab === 'curriculum' && (
        <div className="space-y-6">
          {/* Sample Data Seeder */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#0B1F3A]">
                تهيئة البيانات النموذجية للاختبار الأولي
              </div>
              <p className="text-xs text-slate-600">
                تضيف شجرة اختبارية تشمل: المرحلة المتوسطة · الصف السادس · الرياضيات · الفصل الدراسي الأول · الدرس ١-١، أو شجرة اختبار للمراحل الثلاث.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedSample()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D9488] text-white text-xs font-bold rounded-lg hover:bg-[#0B7C72] cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>نموذج السادس (١-١)</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedExtended()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg hover:bg-[#132F54] cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>شجرة اختبار المراحل الثلاث</span>
              </button>
            </div>
          </div>

          {/* Add Subject / Unit / Lesson */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={(e) => void handleAddSubject(e)}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#0B1F3A]">إضافة مادة جديدة</h3>
              <select
                value={subjStage}
                onChange={(e) => {
                  const st = e.target.value as StageId;
                  setSubjStage(st);
                  setSubjGrade(STAGES.find((s) => s.id === st)?.grades[0] ?? 1);
                }}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={subjGrade}
                  onChange={(e) => setSubjGrade(Number(e.target.value))}
                  className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                >
                  {(STAGES.find((s) => s.id === subjStage)?.grades ?? []).map(
                    (g) => (
                      <option key={g} value={g}>
                        {GRADE_NAMES[g]}
                      </option>
                    )
                  )}
                </select>
                <select
                  value={subjSemester}
                  onChange={(e) =>
                    setSubjSemester(Number(e.target.value) as 1 | 2)
                  }
                  className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                >
                  <option value={1}>{SEMESTER_LABELS[1]}</option>
                  <option value={2}>{SEMESTER_LABELS[2]}</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={subjName}
                onChange={(e) => setSubjName(e.target.value)}
                placeholder="اسم المادة (مثال: العلوم)"
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة المادة</span>
              </button>
            </form>

            <form
              onSubmit={(e) => void handleAddUnit(e)}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#0B1F3A]">إضافة وحدة</h3>
              <select
                required
                value={unitSubjectId}
                onChange={(e) => setUnitSubjectId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              >
                <option value="">اختر المادة...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {GRADE_NAMES[s.gradeNumber]} · ف{toArabicDigits(s.semester)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={unitTitle}
                onChange={(e) => setUnitTitle(e.target.value)}
                placeholder="عنوان الوحدة"
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة الوحدة</span>
              </button>
            </form>

            <form
              onSubmit={(e) => void handleAddLesson(e)}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#0B1F3A]">إضافة درس</h3>
              <select
                required
                value={lessonUnitId}
                onChange={(e) => setLessonUnitId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              >
                <option value="">اختر الوحدة...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title} ({GRADE_NAMES[u.gradeNumber]})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={lessonCode}
                  onChange={(e) => setLessonCode(e.target.value)}
                  placeholder="رمز (١-٢)"
                  className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                />
                <input
                  type="text"
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="عنوان الدرس"
                  className="col-span-2 px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <input
                type="text"
                value={lessonKeywords}
                onChange={(e) => setLessonKeywords(e.target.value)}
                placeholder="كلمات مفتاحية (اختياري)"
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة الدرس</span>
              </button>
            </form>
          </div>

          {/* CSV Bulk Import */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#0D9488]" />
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  استيراد المناهج من ملف CSV
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'curriculum-template.csv',
                    [
                      'stageId',
                      'gradeNumber',
                      'semester',
                      'subjectName',
                      'unitTitle',
                      'lessonCode',
                      'lessonTitle',
                      'keywords',
                    ],
                    [
                      [
                        'middle',
                        6,
                        1,
                        'الرياضيات',
                        'الوحدة الأولى',
                        '١-٢',
                        'الدرس ١-٢ (نموذج)',
                        'رياضيات;الصف السادس',
                      ],
                    ]
                  )
                }
                className="text-xs font-bold text-[#0D9488] underline cursor-pointer"
              >
                تنزيل نموذج CSV
              </button>
            </div>
            <p className="text-xs text-slate-500">
              الأعمدة المطلوبة: stageId (primary/middle/high), gradeNumber (1-12), semester (1/2), subjectName, unitTitle, lessonCode, lessonTitle, keywords (مفصولة بـ ;)
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                void f.text().then(setCsvText);
              }}
              className="block text-xs text-slate-600"
            />
            <textarea
              rows={4}
              dir="ltr"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="middle,6,1,الرياضيات,الوحدة الأولى,١-٢,الدرس ١-٢,رياضيات;كسور"
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-mono text-left"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCsvImport()}
              className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              استيراد وحفظ الصفوف
            </button>
          </div>

          {/* Subjects & Units Edit/Delete */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 text-sm font-bold text-[#0B1F3A]">
                المواد الدراسية ({toArabicDigits(subjects.length)})
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                {subjects.map((s) => (
                  <div key={s.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    {editingSubject?.id === s.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editSubjectName}
                          onChange={(e) => setEditSubjectName(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-[#F8FAFC] border border-slate-300 rounded text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSaveCurriculumEdit('subjects', s.id)}
                          className="px-2.5 py-1 bg-[#0D9488] text-white font-bold rounded cursor-pointer"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSubject(null)}
                          className="px-2 py-1 text-slate-600 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="font-bold text-[#0B1F3A]">{s.name}</span>
                          <span className="text-slate-500 mr-2">
                            {STAGE_LABELS[s.stageId]} · {GRADE_NAMES[s.gradeNumber]} · ف{toArabicDigits(s.semester)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSubject(s);
                              setEditSubjectName(s.name);
                            }}
                            className="text-[#0D9488] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleDeleteCurriculum('subjects', s.id, s.name)
                            }
                            className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 text-sm font-bold text-[#0B1F3A]">
                الوحدات الدراسية ({toArabicDigits(units.length)})
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                {units.map((u) => {
                  const subj = subjects.find((s) => s.id === u.subjectId);
                  return (
                    <div key={u.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      {editingUnit?.id === u.id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editUnitTitle}
                            onChange={(e) => setEditUnitTitle(e.target.value)}
                            className="flex-1 px-2.5 py-1 bg-[#F8FAFC] border border-slate-300 rounded text-xs"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveCurriculumEdit('units', u.id)}
                            className="px-2.5 py-1 bg-[#0D9488] text-white font-bold rounded cursor-pointer"
                          >
                            حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUnit(null)}
                            className="px-2 py-1 text-slate-600 cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <span className="font-bold text-[#0B1F3A]">{u.title}</span>
                            <span className="text-slate-500 mr-2">
                              {subj?.name || '—'} · {GRADE_NAMES[u.gradeNumber]}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUnit(u);
                                setEditUnitTitle(u.title);
                              }}
                              className="text-[#0D9488] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleDeleteCurriculum('units', u.id, u.title)
                              }
                              className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Current Curriculum Lessons Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-[#0B1F3A]">
              الدروس المسجلة ({toArabicDigits(lessons.length)})
            </div>
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-bold">المرحلة والصف</th>
                    <th className="py-2.5 px-4 font-bold">المادة</th>
                    <th className="py-2.5 px-4 font-bold">الوحدة</th>
                    <th className="py-2.5 px-4 font-bold">الدرس</th>
                    <th className="py-2.5 px-4 font-bold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lessons.map((l) => {
                    const subj = subjects.find((s) => s.id === l.subjectId);
                    const unit = units.find((u) => u.id === l.unitId);
                    const isEditing = editingLesson?.id === l.id;
                    return (
                      <tr key={l.id}>
                        <td className="py-2.5 px-4">
                          {STAGE_LABELS[l.stageId]} · {GRADE_NAMES[l.gradeNumber]}
                        </td>
                        <td className="py-2.5 px-4">{subj?.name || '—'}</td>
                        <td className="py-2.5 px-4">{unit?.title || '—'}</td>
                        <td className="py-2.5 px-4 font-bold text-[#0B1F3A]">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editLessonCode}
                                onChange={(e) => setEditLessonCode(e.target.value)}
                                className="w-16 px-2 py-1 bg-[#F8FAFC] border border-slate-300 rounded text-xs"
                              />
                              <input
                                type="text"
                                value={editLessonTitle}
                                onChange={(e) => setEditLessonTitle(e.target.value)}
                                className="flex-1 px-2 py-1 bg-[#F8FAFC] border border-slate-300 rounded text-xs"
                              />
                            </div>
                          ) : (
                            <span>
                              {l.lessonCode} — {l.title}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleSaveCurriculumEdit('lessons', l.id)
                                }
                                className="px-2.5 py-1 bg-[#0D9488] text-white font-bold rounded cursor-pointer"
                              >
                                حفظ
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingLesson(null)}
                                className="text-slate-600 cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLesson(l);
                                  setEditLessonCode(l.lessonCode);
                                  setEditLessonTitle(l.title);
                                }}
                                className="text-[#0D9488] hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>تعديل</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleDeleteCurriculum('lessons', l.id, l.title)
                                }
                                className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Academic Terms Management */}
          <form
            onSubmit={(e) => void handleStartNewTerm(e)}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                إدارة الفصول الدراسية وترتيب الفصل الحالي
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                الفصل النشط حاليًا: <strong>{settings?.activeTermName}</strong>. بدء فصل جديد يصفر نقاط الفصل لجميع المعلمين دون المساس برصيدهم التراكمي.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newTermName}
                onChange={(e) => setNewTermName(e.target.value)}
                placeholder="اسم الفصل الجديد (مثال: الفصل الثاني ٢٠٢٦–٢٠٢٧)"
                className="sm:col-span-2 px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
              <input
                type="date"
                required
                value={newTermStart}
                onChange={(e) => setNewTermStart(e.target.value)}
                className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
              <input
                type="date"
                required
                value={newTermEnd}
                onChange={(e) => setNewTermEnd(e.target.value)}
                className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              بدء فصل دراسي جديد
            </button>
            {terms.length > 0 && (
              <div className="text-xs text-slate-500 pt-2">
                الفصول المسجلة: {terms.map((tm) => tm.name).join(' · ')}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 4: MEMBERSHIP & STORAGE SETTINGS */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <h2 className="text-base font-bold text-[#0B1F3A]">
              ضبط نطاقات البريد الرسمي وحسابات الاختبار وحدود الرفع
            </h2>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={strictEnforcement}
                onChange={(e) => setStrictEnforcement(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#0D9488]"
              />
              <span>
                تفعيل التقييد الصارم للعضوية (يسمح فقط بالنطاقات الرسمية المحددة أدناه أو بحسابات الاختبار المعتمدة).
              </span>
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                نطاقات البريد الرسمي المعتمدة من وزارة التربية (نطاق واحد في كل سطر — يُحدد لاحقًا من الإدارة)
              </label>
              <textarea
                rows={3}
                dir="ltr"
                value={domainsText}
                onChange={(e) => setDomainsText(e.target.value)}
                placeholder="أدخل النطاق الرسمي المعتمد عند تفعيله..."
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-mono text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                حسابات الاختبار المسموحة في الوضع التجريبي (بريد واحد في كل سطر)
              </label>
              <textarea
                rows={4}
                dir="ltr"
                value={testEmailsText}
                onChange={(e) => setTestEmailsText(e.target.value)}
                placeholder="teacher.test@example.com"
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs font-mono text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الحد الأقصى لحجم الملف المرفوع (بالميجابايت)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={maxUploadMb}
                onChange={(e) => setMaxUploadMb(Number(e.target.value))}
                className="w-40 px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-lg text-sm tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ الإعدادات</span>
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              تهيئة Cloud Storage for Firebase للملفات
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              تم ربط المنصة بحزمة التخزين السحابي الحقيقية:
            </p>
            <div
              dir="ltr"
              className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-800 break-all"
            >
              {firebaseConfig.storageBucket}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              في حال لم يتم تفعيل Cloud Storage في مشروع Firebase بعد، يرجى فتح Firebase Console للمشروع، تفعيل خدمة <strong>Storage</strong>، ثم نسخ قواعد الأمان الموجودة في ملف <code className="font-mono">storage.rules</code> لضمان حصر الرفع على الملفات التعليمية المعتمدة فقط.
            </p>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT & EXPORTS + LIVE SECURITY VERIFICATION */}
      {tab === 'audit' && (
        <div className="space-y-6">
          {/* Live Firestore & Rules Diagnostic Runner */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  فحص الأمان والتشغيل الحي على Firestore و Cloud Storage
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  ينفذ اختبارات حقيقية على الخادم المباشر للتحقق من حفظ المناهج، إرسال الموارد، رفض التجاوزات (DD-03/05/07/11)، وجاهزية التخزين السحابي.
                </p>
              </div>
              <button
                type="button"
                disabled={runningLiveChecks}
                onClick={() => void handleRunLiveChecks()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0D9488] text-white text-xs font-bold rounded-lg hover:bg-[#0B7C72] disabled:opacity-50 cursor-pointer"
              >
                <Activity className="w-4 h-4" />
                <span>
                  {runningLiveChecks ? 'جاري التنفيذ...' : 'تشغيل الفحص الحي الآن'}
                </span>
              </button>
            </div>

            {liveResults.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {liveResults.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      {item.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold text-[#0B1F3A]">
                          [{item.id}] {item.title}
                        </div>
                        <div className="text-slate-600 mt-0.5">{item.detail}</div>
                      </div>
                    </div>
                    <span
                      className={`font-bold shrink-0 ${
                        item.passed ? 'text-[#0D9488]' : 'text-red-700'
                      }`}
                    >
                      {item.passed ? 'نجح' : 'يتطلب إجراء'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">
                تصدير التقارير الرسمية (CSV)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                تُصدّر الملفات بترميز UTF-8 متوافق مع اللغة العربية في Excel.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportResourcesReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تقرير الموارد</span>
              </button>
              <button
                type="button"
                onClick={exportTeachersReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0D9488] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ترتيب المعلمين</span>
              </button>
              <button
                type="button"
                onClick={exportPointsReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-[#0B1F3A] text-xs font-bold rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>سجل النقاط</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-[#0B1F3A]">
              سجل التدقيق الإداري والمراجعات ({toArabicDigits(auditLogs.length)})
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-bold">المنفذ</th>
                    <th className="py-2.5 px-4 font-bold">الإجراء</th>
                    <th className="py-2.5 px-4 font-bold">التفاصيل</th>
                    <th className="py-2.5 px-4 font-bold">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-bold text-[#0B1F3A]">
                        {log.actorName}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{log.details}</td>
                      <td className="py-2.5 px-4 text-slate-500 tabular-nums">
                        {formatArabicDate(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
