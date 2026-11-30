import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  AcademicTerm,
  AuditLog,
  DeliveryMode,
  EducationalResource,
  FIELD_LIMITS,
  Lesson,
  NotificationItem,
  PlatformSettings,
  PointTransaction,
  ProfileStageId,
  ResourceType,
  ReviewDecision,
  ReviewRecord,
  RoleInvite,
  StageId,
  Subject,
  TeacherPrivate,
  TeacherProfile,
  Unit,
  UserRole,
} from '../types/domain';
import { ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES } from '../utils/arabic';
import { db, firebaseConfig, handleFirestoreError, OperationType, storage } from './config';

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 't289070400763@moe.edu.kw';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function emailToInviteId(email: string): string {
  const sanitized = email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  return `inv_${sanitized}`.slice(0, 128);
}

export function isUserMembershipAllowed(
  email: string | null | undefined,
  profile: TeacherProfile | null,
  settings: PlatformSettings | null,
  hasActiveInvite = false
): boolean {
  if (!email) return false;
  if (email === BOOTSTRAP_SUPER_ADMIN_EMAIL) return true;
  if (profile && profile.active === false) return false;
  if (hasActiveInvite) return true;
  if (profile && ['Reviewer', 'Admin', 'Super Admin'].includes(profile.role)) return true;
  if (!settings || !settings.strictDomainEnforcement) return true;
  if (settings.testEmails.map((e) => e.toLowerCase()).includes(email.toLowerCase())) {
    return true;
  }
  const parts = email.split('@');
  if (parts.length === 2) {
    const domain = parts[1].toLowerCase();
    if (settings.allowedDomains.map((d) => d.toLowerCase()).includes(domain)) {
      return true;
    }
  }
  return false;
}

export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) return null;
    return snap.data() as PlatformSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserDocuments(user: User): Promise<{
  profile: TeacherProfile;
  settings: PlatformSettings | null;
  hasActiveInvite: boolean;
}> {
  const profilePath = `teacherProfiles/${user.uid}`;
  const privatePath = `teacherPrivate/${user.uid}`;

  let profile: TeacherProfile | null = null;
  let activeInvite: RoleInvite | null = null;

  if (user.email && user.emailVerified) {
    try {
      const inviteId = emailToInviteId(user.email);
      const inviteSnap = await getDoc(doc(db, 'roleInvites', inviteId));
      if (inviteSnap.exists()) {
        const inv = inviteSnap.data() as RoleInvite;
        if (inv.active) {
          activeInvite = inv;
        }
      }
    } catch {
      // Safe fallback when user has no pre-assigned invite
    }
  }

  try {
    const snap = await getDoc(doc(db, 'teacherProfiles', user.uid));
    if (snap.exists()) {
      profile = snap.data() as TeacherProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const isBootstrapAdmin =
    user.emailVerified && user.email === BOOTSTRAP_SUPER_ADMIN_EMAIL;

  if (!profile) {
    const initialRole: UserRole = isBootstrapAdmin
      ? 'Super Admin'
      : activeInvite
      ? activeInvite.role
      : 'Teacher';
    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'معلم مبدع',
      FIELD_LIMITS.DISPLAY_NAME_MAX
    );
    const newProfile = {
      uid: user.uid,
      displayName: displayName.length >= 2 ? displayName : 'معلم مبدع',
      school: clampStr(activeInvite?.schoolHint || '', FIELD_LIMITS.SCHOOL_MAX),
      specialty: clampStr(activeInvite?.specialtyHint || '', FIELD_LIMITS.SPECIALTY_MAX),
      stage: (activeInvite?.stageHint || 'unspecified') as ProfileStageId,
      role: initialRole,
      sharesCount: 0,
      uniqueDownloadsCount: 0,
      totalPoints: 0,
      termPoints: 0,
      reviewedCount: 0,
      approvedReviewsCount: 0,
      rejectedReviewsCount: 0,
      changesRequestedCount: 0,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'teacherProfiles', user.uid), newProfile);
      const refreshed = await getDoc(doc(db, 'teacherProfiles', user.uid));
      profile = refreshed.data() as TeacherProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  }

  try {
    const privSnap = await getDoc(doc(db, 'teacherPrivate', user.uid));
    if (!privSnap.exists()) {
      await setDoc(doc(db, 'teacherPrivate', user.uid), {
        uid: user.uid,
        email: user.email || '',
        emailVerified: Boolean(user.emailVerified),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'teacherPrivate', user.uid), {
        email: user.email || '',
        emailVerified: Boolean(user.emailVerified),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  let settings = await getPlatformSettings();

  if (
    !settings &&
    (isBootstrapAdmin || profile.role === 'Admin' || profile.role === 'Super Admin')
  ) {
    const defaultSettings: PlatformSettings = {
      allowedDomains: [],
      testEmails: [BOOTSTRAP_SUPER_ADMIN_EMAIL],
      strictDomainEnforcement: true,
      maxUploadSizeMb: 20,
      activeTermId: 'term_2026_1',
      activeTermName: 'الفصل الدراسي الأول ٢٠٢٦–٢٠٢٧',
      updatedBy: user.uid,
    };
    try {
      await setDoc(doc(db, 'settings', 'platform'), {
        ...defaultSettings,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'terms', 'term_2026_1'), {
        id: 'term_2026_1',
        name: 'الفصل الدراسي الأول ٢٠٢٦–٢٠٢٧',
        startDate: '2026-09-01',
        endDate: '2027-01-31',
        isActive: true,
        createdAt: serverTimestamp(),
      });
      settings = await getPlatformSettings();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'settings/platform');
    }
  }

  if (
    isBootstrapAdmin ||
    profile.role === 'Admin' ||
    profile.role === 'Super Admin'
  ) {
    try {
      const existingSubjects = await getDocs(query(collection(db, 'subjects'), limit(1)));
      if (existingSubjects.empty) {
        await seedSampleGrade6Math(user.uid, profile.displayName);
      }
    } catch {
      // Non-fatal during bootstrap
    }
  }

  return { profile, settings, hasActiveInvite: Boolean(activeInvite) };
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    displayName: string;
    school: string;
    specialty: string;
    stage: ProfileStageId;
  }
): Promise<void> {
  const path = `teacherProfiles/${uid}`;
  const cleanName = clampStr(updates.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX);
  if (cleanName.length < FIELD_LIMITS.DISPLAY_NAME_MIN) {
    throw new Error('يجب أن لا يقل الاسم عن حرفين.');
  }
  try {
    await updateDoc(doc(db, 'teacherProfiles', uid), {
      displayName: cleanName,
      school: clampStr(updates.school, FIELD_LIMITS.SCHOOL_MAX),
      specialty: clampStr(updates.specialty, FIELD_LIMITS.SPECIALTY_MAX),
      stage: updates.stage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== Curriculum CRUD & Sample Seed ====================

export async function seedSampleGrade6Math(
  actorId: string,
  actorName: string
): Promise<void> {
  const subjectId = 'subj_mid_g6_math_s1';
  const unitId = 'unit_mid_g6_math_s1_u1';
  const lessonId = 'lesson_mid_g6_math_s1_u1_l1_1';

  const [subjSnap, unitSnap, lessonSnap] = await Promise.all([
    getDoc(doc(db, 'subjects', subjectId)),
    getDoc(doc(db, 'units', unitId)),
    getDoc(doc(db, 'lessons', lessonId)),
  ]);

  if (subjSnap.exists() && unitSnap.exists() && lessonSnap.exists()) {
    return;
  }

  const batch = writeBatch(db);

  if (!subjSnap.exists()) {
    batch.set(doc(db, 'subjects', subjectId), {
      id: subjectId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      name: 'الرياضيات',
      order: 1,
      createdBy: actorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!unitSnap.exists()) {
    batch.set(doc(db, 'units', unitId), {
      id: unitId,
      subjectId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      title: 'الوحدة الأولى (نموذج تجريبي)',
      order: 1,
      createdBy: actorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!lessonSnap.exists()) {
    batch.set(doc(db, 'lessons', lessonId), {
      id: lessonId,
      unitId,
      subjectId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      lessonCode: '١-١',
      title: 'الدرس ١-١ (بيانات نموذجية للاختبار)',
      keywords: ['الرياضيات', 'الصف السادس', 'نموذج تجريبي'],
      order: 1,
      createdBy: actorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId,
    actorName: clampStr(actorName, 120),
    action: 'seed_sample_curriculum',
    targetType: 'lesson',
    targetId: lessonId,
    details: 'تهيئة البيانات النموذجية: المرحلة المتوسطة - الصف السادس - الرياضيات - الفصل الأول - الدرس ١-١',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'curriculum/seed');
  }
}

export async function createSubject(params: {
  stageId: StageId;
  gradeNumber: number;
  semester: 1 | 2;
  name: string;
  order: number;
  actorId: string;
  actorName: string;
}): Promise<string> {
  const id = makeId('subj');
  const batch = writeBatch(db);
  batch.set(doc(db, 'subjects', id), {
    id,
    stageId: params.stageId,
    gradeNumber: params.gradeNumber,
    semester: params.semester,
    name: clampStr(params.name, 120),
    order: params.order,
    createdBy: params.actorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'create_subject',
    targetType: 'subject',
    targetId: id,
    details: `إضافة مادة: ${params.name} (الصف ${params.gradeNumber})`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `subjects/${id}`);
  }
}

export async function createUnit(params: {
  subject: Subject;
  title: string;
  order: number;
  actorId: string;
  actorName: string;
}): Promise<string> {
  const id = makeId('unit');
  const batch = writeBatch(db);
  batch.set(doc(db, 'units', id), {
    id,
    subjectId: params.subject.id,
    stageId: params.subject.stageId,
    gradeNumber: params.subject.gradeNumber,
    semester: params.subject.semester,
    title: clampStr(params.title, 160),
    order: params.order,
    createdBy: params.actorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'create_unit',
    targetType: 'unit',
    targetId: id,
    details: `إضافة وحدة: ${params.title}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `units/${id}`);
  }
}

export async function createLesson(params: {
  unit: Unit;
  lessonCode: string;
  title: string;
  keywords: string[];
  order: number;
  actorId: string;
  actorName: string;
}): Promise<string> {
  const id = makeId('lesson');
  const batch = writeBatch(db);
  batch.set(doc(db, 'lessons', id), {
    id,
    unitId: params.unit.id,
    subjectId: params.unit.subjectId,
    stageId: params.unit.stageId,
    gradeNumber: params.unit.gradeNumber,
    semester: params.unit.semester,
    lessonCode: clampStr(params.lessonCode, 40),
    title: clampStr(params.title, 200),
    keywords: params.keywords.slice(0, FIELD_LIMITS.MAX_KEYWORDS).map((k) => clampStr(k, 60)),
    order: params.order,
    createdBy: params.actorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'create_lesson',
    targetType: 'lesson',
    targetId: id,
    details: `إضافة درس: ${params.lessonCode} - ${params.title}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lessons/${id}`);
  }
}

export async function updateCurriculumItem(
  collectionName: 'subjects' | 'units' | 'lessons',
  id: string,
  payload: Record<string, unknown>,
  actor?: { id: string; name: string; label?: string }
): Promise<void> {
  try {
    if (actor) {
      const batch = writeBatch(db);
      batch.update(doc(db, collectionName, id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      const logId = makeId('log');
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorId: actor.id,
        actorName: clampStr(actor.name, 120),
        action: `update_${collectionName}`,
        targetType: collectionName,
        targetId: id,
        details: clampStr(`تعديل ${actor.label || id}`, 600),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, collectionName, id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${id}`);
  }
}

export async function deleteCurriculumItem(
  collectionName: 'subjects' | 'units' | 'lessons',
  id: string,
  actor?: { id: string; name: string; label?: string }
): Promise<void> {
  try {
    if (actor) {
      const batch = writeBatch(db);
      batch.delete(doc(db, collectionName, id));
      const logId = makeId('log');
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorId: actor.id,
        actorName: clampStr(actor.name, 120),
        action: `delete_${collectionName}`,
        targetType: collectionName,
        targetId: id,
        details: clampStr(`حذف ${actor.label || id}`, 600),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await deleteDoc(doc(db, collectionName, id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function seedExtendedTestCurriculum(
  actorId: string,
  actorName: string
): Promise<{ added: number }> {
  await seedSampleGrade6Math(actorId, actorName);

  const extraSubjects = [
    {
      id: 'subj_pri_g3_sci_s1',
      stageId: 'primary' as StageId,
      gradeNumber: 3,
      semester: 1 as const,
      name: 'العلوم (نموذج تجريبي)',
      order: 2,
    },
    {
      id: 'subj_high_g10_cs_s1',
      stageId: 'high' as StageId,
      gradeNumber: 10,
      semester: 1 as const,
      name: 'الحاسوب (نموذج تجريبي)',
      order: 3,
    },
  ];

  const extraUnits = [
    {
      id: 'unit_pri_g3_sci_s1_u1',
      subjectId: 'subj_pri_g3_sci_s1',
      stageId: 'primary' as StageId,
      gradeNumber: 3,
      semester: 1 as const,
      title: 'الوحدة التجريبية الأولى',
      order: 1,
    },
    {
      id: 'unit_high_g10_cs_s1_u1',
      subjectId: 'subj_high_g10_cs_s1',
      stageId: 'high' as StageId,
      gradeNumber: 10,
      semester: 1 as const,
      title: 'الوحدة التجريبية الأولى',
      order: 1,
    },
  ];

  const extraLessons = [
    {
      id: 'lesson_pri_g3_sci_s1_u1_l1',
      unitId: 'unit_pri_g3_sci_s1_u1',
      subjectId: 'subj_pri_g3_sci_s1',
      stageId: 'primary' as StageId,
      gradeNumber: 3,
      semester: 1 as const,
      lessonCode: '١-١',
      title: 'الدرس التجريبي ١-١ (المرحلة الابتدائية)',
      keywords: ['علوم', 'ابتدائي', 'نموذج تجريبي'],
      order: 1,
    },
    {
      id: 'lesson_high_g10_cs_s1_u1_l1',
      unitId: 'unit_high_g10_cs_s1_u1',
      subjectId: 'subj_high_g10_cs_s1',
      stageId: 'high' as StageId,
      gradeNumber: 10,
      semester: 1 as const,
      lessonCode: '١-١',
      title: 'الدرس التجريبي ١-١ (المرحلة الثانوية)',
      keywords: ['حاسوب', 'ثانوي', 'نموذج تجريبي'],
      order: 1,
    },
  ];

  const checks = await Promise.all([
    ...extraSubjects.map((s) => getDoc(doc(db, 'subjects', s.id))),
    ...extraUnits.map((u) => getDoc(doc(db, 'units', u.id))),
    ...extraLessons.map((l) => getDoc(doc(db, 'lessons', l.id))),
  ]);

  const batch = writeBatch(db);
  let added = 0;
  let idx = 0;

  for (const s of extraSubjects) {
    if (!checks[idx++].exists()) {
      batch.set(doc(db, 'subjects', s.id), {
        ...s,
        createdBy: actorId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added++;
    }
  }
  for (const u of extraUnits) {
    if (!checks[idx++].exists()) {
      batch.set(doc(db, 'units', u.id), {
        ...u,
        createdBy: actorId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added++;
    }
  }
  for (const l of extraLessons) {
    if (!checks[idx++].exists()) {
      batch.set(doc(db, 'lessons', l.id), {
        ...l,
        createdBy: actorId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added++;
    }
  }

  if (added === 0) return { added: 0 };

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId,
    actorName: clampStr(actorName, 120),
    action: 'seed_extended_test_curriculum',
    targetType: 'curriculum',
    targetId: 'extended_seed',
    details: `تهيئة شجرة اختبار موسعة للمراحل الثلاث (${added} عناصر جديدة)`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { added };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'curriculum/extended_seed');
  }
}

export interface CsvCurriculumRow {
  stageId: StageId;
  gradeNumber: number;
  semester: 1 | 2;
  subjectName: string;
  unitTitle: string;
  lessonCode: string;
  lessonTitle: string;
  keywords: string[];
}

export async function importCurriculumRows(
  rows: CsvCurriculumRow[],
  existingSubjects: Subject[],
  existingUnits: Unit[],
  actorId: string,
  actorName: string
): Promise<{ subjectsAdded: number; unitsAdded: number; lessonsAdded: number }> {
  const subjectMap = new Map<string, Subject>();
  for (const s of existingSubjects) {
    subjectMap.set(`${s.stageId}|${s.gradeNumber}|${s.semester}|${s.name.trim()}`, s);
  }
  const unitMap = new Map<string, Unit>();
  for (const u of existingUnits) {
    unitMap.set(`${u.subjectId}|${u.title.trim()}`, u);
  }

  let subjectsAdded = 0;
  let unitsAdded = 0;
  let lessonsAdded = 0;

  const batch = writeBatch(db);

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const subjKey = `${r.stageId}|${r.gradeNumber}|${r.semester}|${r.subjectName.trim()}`;
    let subj = subjectMap.get(subjKey);
    if (!subj) {
      const id = makeId('subj');
      subj = {
        id,
        stageId: r.stageId,
        gradeNumber: r.gradeNumber,
        semester: r.semester,
        name: clampStr(r.subjectName, 120),
        order: subjectMap.size + 1,
        createdBy: actorId,
      };
      subjectMap.set(subjKey, subj);
      batch.set(doc(db, 'subjects', id), {
        ...subj,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      subjectsAdded++;
    }

    const unitKey = `${subj.id}|${r.unitTitle.trim()}`;
    let unit = unitMap.get(unitKey);
    if (!unit) {
      const id = makeId('unit');
      unit = {
        id,
        subjectId: subj.id,
        stageId: r.stageId,
        gradeNumber: r.gradeNumber,
        semester: r.semester,
        title: clampStr(r.unitTitle, 160),
        order: unitMap.size + 1,
        createdBy: actorId,
      };
      unitMap.set(unitKey, unit);
      batch.set(doc(db, 'units', id), {
        ...unit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      unitsAdded++;
    }

    const lessonId = makeId('lesson');
    batch.set(doc(db, 'lessons', lessonId), {
      id: lessonId,
      unitId: unit.id,
      subjectId: subj.id,
      stageId: r.stageId,
      gradeNumber: r.gradeNumber,
      semester: r.semester,
      lessonCode: clampStr(r.lessonCode, 40),
      title: clampStr(r.lessonTitle, 200),
      keywords: r.keywords.slice(0, 15).map((k) => clampStr(k, 60)),
      order: i + 1,
      createdBy: actorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    lessonsAdded++;
  }

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId,
    actorName: clampStr(actorName, 120),
    action: 'import_curriculum_csv',
    targetType: 'curriculum',
    targetId: 'csv_import',
    details: `استيراد CSV: ${subjectsAdded} مواد، ${unitsAdded} وحدات، ${lessonsAdded} دروس`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { subjectsAdded, unitsAdded, lessonsAdded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'curriculum/csv_import');
  }
}

// ==================== Cloud Storage Upload & Resource Submission ====================

export function validateUploadFile(
  file: File,
  maxUploadSizeMb: number
): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return 'صيغة الملف غير مسموحة. الصيغ المعتمدة: PDF, PPTX, DOCX, JPG, PNG.';
  }
  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'نوع الملف (MIME) غير مطابق للصيغ التعليمية المعتمدة.';
  }
  const maxBytes = maxUploadSizeMb * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    return `حجم الملف يجب أن لا يتجاوز ${maxUploadSizeMb} ميجابايت.`;
  }
  return null;
}

export async function uploadResourceFile(
  uid: string,
  resourceId: string,
  file: File,
  maxUploadSizeMb: number,
  onProgress: (percent: number) => void
): Promise<{
  storagePath: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  fileUrl: string;
}> {
  const validationError = validateUploadFile(file, maxUploadSizeMb);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = file.name.replace(/[^\w.\-\u0600-\u06FF]/g, '_').slice(0, 140);
  const storagePath = `resources/${uid}/${resourceId}/${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    task.on(
      'state_changed',
      (snap) => {
        if (snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        const code = (error as { code?: string }).code || '';
        if (
          code === 'storage/unauthorized' ||
          code === 'storage/unknown' ||
          code === 'storage/bucket-not-found' ||
          code === 'storage/retry-limit-exceeded'
        ) {
          reject(
            new Error(
              'CLOUD_STORAGE_SETUP_REQUIRED: تعذر الرفع إلى Cloud Storage for Firebase. يرجى التأكد من تفعيل خدمة Storage في لوحة تحكم Firebase وتطبيق قواعد storage.rules.'
            )
          );
          return;
        }
        reject(new Error(`تعذر رفع الملف إلى Cloud Storage: ${error.message}`));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            storagePath,
            fileName: safeName,
            fileMimeType: file.type || 'application/octet-stream',
            fileSizeBytes: file.size,
            fileUrl: url,
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function submitNewResource(params: {
  resourceId: string;
  author: TeacherProfile;
  subject: Subject;
  unit: Unit;
  lesson: Lesson;
  resourceType: ResourceType;
  title: string;
  description: string;
  toolsUsed: string[];
  keywords: string[];
  deliveryMode: DeliveryMode;
  storageMeta?: {
    storagePath: string;
    fileName: string;
    fileMimeType: string;
    fileSizeBytes: number;
    fileUrl: string;
  };
  externalUrl?: string;
  rightsConfirmed: boolean;
}): Promise<void> {
  const path = `resources/${params.resourceId}`;
  const cleanTitle = clampStr(params.title, FIELD_LIMITS.TITLE_MAX);
  const cleanDesc = clampStr(params.description, FIELD_LIMITS.DESCRIPTION_MAX);
  if (cleanTitle.length < FIELD_LIMITS.TITLE_MIN) {
    throw new Error('عنوان المشاركة قصير جدًا.');
  }
  if (cleanDesc.length < FIELD_LIMITS.DESCRIPTION_MIN) {
    throw new Error('وصف المشاركة يجب أن يحتوي على ١٠ أحرف على الأقل.');
  }
  if (!params.rightsConfirmed) {
    throw new Error('يجب تأكيد ملكية الحقوق التعليمية وخلو المحتوى من بيانات الطلاب.');
  }

  const docPayload: Record<string, unknown> = {
    id: params.resourceId,
    authorId: params.author.uid,
    authorName: clampStr(params.author.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
    authorSchool: clampStr(params.author.school || '', FIELD_LIMITS.SCHOOL_MAX),
    stageId: params.lesson.stageId,
    gradeNumber: params.lesson.gradeNumber,
    subjectId: params.subject.id,
    subjectName: clampStr(params.subject.name, 120),
    semester: params.lesson.semester,
    unitId: params.unit.id,
    unitTitle: clampStr(params.unit.title, 160),
    lessonId: params.lesson.id,
    lessonTitle: clampStr(params.lesson.title, 200),
    resourceType: params.resourceType,
    title: cleanTitle,
    description: cleanDesc,
    toolsUsed: params.toolsUsed.slice(0, FIELD_LIMITS.MAX_TOOLS).map((t) => clampStr(t, 60)),
    keywords: params.keywords.slice(0, FIELD_LIMITS.MAX_KEYWORDS).map((k) => clampStr(k, 60)),
    deliveryMode: params.deliveryMode,
    rightsConfirmed: true,
    status: 'pending_review',
    revisionNumber: 1,
    publishPointsAwarded: false,
    uniqueDownloadsCount: 0,
    ratingSum: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.deliveryMode === 'storage_file' && params.storageMeta) {
    docPayload.storagePath = clampStr(params.storageMeta.storagePath, 400);
    docPayload.fileName = clampStr(params.storageMeta.fileName, 200);
    docPayload.fileMimeType = clampStr(params.storageMeta.fileMimeType, 120);
    docPayload.fileSizeBytes = params.storageMeta.fileSizeBytes;
    docPayload.fileUrl = clampStr(params.storageMeta.fileUrl, FIELD_LIMITS.URL_MAX);
  } else if (params.deliveryMode === 'external_link' && params.externalUrl) {
    docPayload.externalUrl = clampStr(params.externalUrl, FIELD_LIMITS.URL_MAX);
  } else {
    throw new Error('يرجى إرفاق ملف أو إضافة رابط تعليمي صالح.');
  }

  try {
    await setDoc(doc(db, 'resources', params.resourceId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resubmitEditedResource(params: {
  resource: EducationalResource;
  resourceType: ResourceType;
  title: string;
  description: string;
  toolsUsed: string[];
  keywords: string[];
  deliveryMode: DeliveryMode;
  storageMeta?: {
    storagePath: string;
    fileName: string;
    fileMimeType: string;
    fileSizeBytes: number;
    fileUrl: string;
  };
  externalUrl?: string;
}): Promise<void> {
  const path = `resources/${params.resource.id}`;
  const cleanTitle = clampStr(params.title, FIELD_LIMITS.TITLE_MAX);
  const cleanDesc = clampStr(params.description, FIELD_LIMITS.DESCRIPTION_MAX);
  if (cleanTitle.length < FIELD_LIMITS.TITLE_MIN) {
    throw new Error('عنوان المشاركة قصير جدًا.');
  }
  if (cleanDesc.length < FIELD_LIMITS.DESCRIPTION_MIN) {
    throw new Error('وصف المشاركة يجب أن يحتوي على ١٠ أحرف على الأقل.');
  }

  const updatePayload: Record<string, unknown> = {
    resourceType: params.resourceType,
    title: cleanTitle,
    description: cleanDesc,
    toolsUsed: params.toolsUsed.slice(0, FIELD_LIMITS.MAX_TOOLS).map((t) => clampStr(t, 60)),
    keywords: params.keywords.slice(0, FIELD_LIMITS.MAX_KEYWORDS).map((k) => clampStr(k, 60)),
    deliveryMode: params.deliveryMode,
    rightsConfirmed: true,
    status: 'pending_review',
    revisionNumber: params.resource.revisionNumber + 1,
    reviewer1Id: null,
    reviewer1Name: null,
    reviewer2Id: null,
    reviewer2Name: null,
    reviewNote: null,
    updatedAt: serverTimestamp(),
  };

  if (params.deliveryMode === 'storage_file') {
    const fileUrl = params.storageMeta?.fileUrl || params.resource.fileUrl || '';
    if (!fileUrl) {
      throw new Error('يرجى إرفاق ملف صالح قبل إعادة الإرسال.');
    }
    if (params.storageMeta) {
      updatePayload.storagePath = clampStr(params.storageMeta.storagePath, 400);
      updatePayload.fileName = clampStr(params.storageMeta.fileName, 200);
      updatePayload.fileMimeType = clampStr(params.storageMeta.fileMimeType, 120);
      updatePayload.fileSizeBytes = params.storageMeta.fileSizeBytes;
      updatePayload.fileUrl = clampStr(params.storageMeta.fileUrl, FIELD_LIMITS.URL_MAX);
    }
    if (params.resource.externalUrl) {
      updatePayload.externalUrl = '';
    }
  } else {
    const extUrl = (params.externalUrl || '').trim();
    if (!extUrl) {
      throw new Error('يرجى إدخال رابط تعليمي صالح قبل إعادة الإرسال.');
    }
    updatePayload.externalUrl = clampStr(extUrl, FIELD_LIMITS.URL_MAX);
    if (params.resource.fileUrl) {
      updatePayload.storagePath = '';
      updatePayload.fileName = '';
      updatePayload.fileMimeType = '';
      updatePayload.fileSizeBytes = 0;
      updatePayload.fileUrl = '';
    }
  }

  try {
    await updateDoc(doc(db, 'resources', params.resource.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteResource(resourceId: string): Promise<void> {
  const path = `resources/${resourceId}`;
  try {
    await deleteDoc(doc(db, 'resources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== Dual-Reviewer Workflow ====================

export async function submitReviewDecision(params: {
  resource: EducationalResource;
  reviewerProfile: TeacherProfile;
  decision: ReviewDecision;
  comment: string;
  activeTermId: string;
}): Promise<void> {
  const { resource, reviewerProfile, decision, comment, activeTermId } = params;

  if (reviewerProfile.uid === resource.authorId) {
    throw new Error('يمنع على المؤلف مراجعة مورده أو اعتماده.');
  }

  const cleanComment = clampStr(comment, FIELD_LIMITS.REVIEW_NOTE_MAX);
  if ((decision === 'request_changes' || decision === 'reject') && cleanComment.length < 3) {
    throw new Error('يرجى كتابة سبب واضح عند طلب التعديلات أو الرفض.');
  }

  const batch = writeBatch(db);
  const reviewId = makeId('rev');
  const notifId = makeId('notif');
  const logId = makeId('log');

  let newStatus: EducationalResource['status'] = resource.status;
  let notifTitle = '';
  let notifBody = '';

  if (decision === 'approve_first') {
    if (resource.status !== 'pending_review') {
      throw new Error('لا يمكن منح الموافقة الأولى إلا لمورد في حالة انتظار المراجعة.');
    }
    newStatus = 'first_approved';
    batch.update(doc(db, 'resources', resource.id), {
      status: 'first_approved',
      reviewer1Id: reviewerProfile.uid,
      reviewer1Name: clampStr(reviewerProfile.displayName, 120),
      reviewNote: cleanComment || null,
      updatedAt: serverTimestamp(),
    });
    notifTitle = 'تمت الموافقة الأولى على مشاركتك';
    notifBody = `حصل موردك «${resource.title}» على الموافقة الأولى، وهو الآن بانتظار المراجع الثاني للاعتماد النهائي.`;
  } else if (decision === 'approve_final') {
    if (resource.status !== 'first_approved') {
      throw new Error('لا يمكن النشر النهائي قبل الحصول على الموافقة الأولى.');
    }
    if (resource.reviewer1Id === reviewerProfile.uid) {
      throw new Error('لا يمكن لنفس المراجع اعتماد المورد مرتين. يلزم مراجع ثانٍ مختلف.');
    }
    newStatus = 'published';
    const txId = `publish_${resource.id}`;

    batch.update(doc(db, 'resources', resource.id), {
      status: 'published',
      reviewer2Id: reviewerProfile.uid,
      reviewer2Name: clampStr(reviewerProfile.displayName, 120),
      reviewNote: cleanComment || null,
      publishedAt: serverTimestamp(),
      publishPointsAwarded: true,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'pointTransactions', txId), {
      id: txId,
      teacherId: resource.authorId,
      teacherName: clampStr(resource.authorName, 120),
      points: 10,
      type: 'publish_reward',
      reason: `اعتماد ونشر المورد: ${clampStr(resource.title, 100)}`,
      resourceId: resource.id,
      resourceTitle: clampStr(resource.title, 160),
      termId: activeTermId || 'term_2026_1',
      actorId: reviewerProfile.uid,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'teacherProfiles', resource.authorId), {
      sharesCount: increment(1),
      totalPoints: increment(10),
      termPoints: increment(10),
      lastPointTxId: txId,
      updatedAt: serverTimestamp(),
    });

    notifTitle = 'تم نشر واعتماد مشاركتك (+١٠ نقاط)';
    notifBody = `تهانينا! تم اعتماد ونشر موردك «${resource.title}» من مراجعين اثنين وحصلت على ١٠ نقاط تميز.`;
  } else if (decision === 'request_changes') {
    if (!['pending_review', 'first_approved'].includes(resource.status)) {
      throw new Error('لا يمكن طلب تعديلات لهذا المورد في حالته الحالية.');
    }
    if (resource.status === 'first_approved' && resource.reviewer1Id === reviewerProfile.uid) {
      throw new Error('أنت المراجع الأول لهذا المورد بالفعل؛ القرار التالي يخص المراجع الثاني.');
    }
    newStatus = 'changes_requested';
    batch.update(doc(db, 'resources', resource.id), {
      status: 'changes_requested',
      reviewNote: cleanComment,
      updatedAt: serverTimestamp(),
    });
    notifTitle = 'مطلوب تعديلات على مشاركتك';
    notifBody = `طلب المراجع تعديلات على «${resource.title}»: ${cleanComment}`;
  } else if (decision === 'reject') {
    if (!['pending_review', 'first_approved'].includes(resource.status)) {
      throw new Error('لا يمكن رفض هذا المورد في حالته الحالية.');
    }
    if (resource.status === 'first_approved' && resource.reviewer1Id === reviewerProfile.uid) {
      throw new Error('أنت المراجع الأول لهذا المورد بالفعل؛ القرار التالي يخص المراجع الثاني.');
    }
    newStatus = 'rejected';
    batch.update(doc(db, 'resources', resource.id), {
      status: 'rejected',
      reviewNote: cleanComment,
      updatedAt: serverTimestamp(),
    });
    notifTitle = 'تم رفض المشاركة';
    notifBody = `تعذر اعتماد «${resource.title}» للسبب التالي: ${cleanComment}`;
  }

  batch.set(doc(db, 'reviews', reviewId), {
    id: reviewId,
    resourceId: resource.id,
    resourceTitle: clampStr(resource.title, 160),
    authorId: resource.authorId,
    revisionNumber: resource.revisionNumber,
    reviewerId: reviewerProfile.uid,
    reviewerName: clampStr(reviewerProfile.displayName, 120),
    decision,
    comment: cleanComment,
    previousStatus: resource.status,
    newStatus,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'teacherProfiles', reviewerProfile.uid), {
    reviewedCount: increment(1),
    ...(decision === 'approve_first' || decision === 'approve_final'
      ? { approvedReviewsCount: increment(1) }
      : decision === 'request_changes'
      ? { changesRequestedCount: increment(1) }
      : { rejectedReviewsCount: increment(1) }),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'notifications', notifId), {
    id: notifId,
    recipientId: resource.authorId,
    title: clampStr(notifTitle, 160),
    body: clampStr(notifBody, 500),
    resourceId: resource.id,
    read: false,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: reviewerProfile.uid,
    actorName: clampStr(reviewerProfile.displayName, 120),
    action: `review_${decision}`,
    targetType: 'resource',
    targetId: resource.id,
    details: `${decision}: ${resource.title} (${resource.status} -> ${newStatus})`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `resources/${resource.id}/review`);
  }
}

// ==================== Unique Download (+2 pts) & Rating ====================

export async function recordUniqueDownload(params: {
  resource: EducationalResource;
  currentUserId: string;
  activeTermId: string;
}): Promise<{ awardedPoints: boolean }> {
  const { resource, currentUserId, activeTermId } = params;

  if (resource.status !== 'published') return { awardedPoints: false };
  if (currentUserId === resource.authorId) return { awardedPoints: false };

  const downloadId = `${resource.id}_${currentUserId}`;
  const downloadRef = doc(db, 'downloads', downloadId);

  try {
    const existingSnap = await getDoc(downloadRef);
    if (existingSnap.exists()) {
      return { awardedPoints: false };
    }
  } catch {
    // Proceed to check/create; deterministic doc rule enforces uniqueness on server
  }

  const txId = `download_${resource.id}_${currentUserId}`;
  const batch = writeBatch(db);

  batch.set(downloadRef, {
    id: downloadId,
    resourceId: resource.id,
    authorId: resource.authorId,
    downloaderId: currentUserId,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'pointTransactions', txId), {
    id: txId,
    teacherId: resource.authorId,
    teacherName: clampStr(resource.authorName, 120),
    points: 2,
    type: 'unique_download_reward',
    reason: `تحميل فريد لمورد: ${clampStr(resource.title, 100)}`,
    resourceId: resource.id,
    resourceTitle: clampStr(resource.title, 160),
    termId: activeTermId || 'term_2026_1',
    actorId: currentUserId,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'resources', resource.id), {
    uniqueDownloadsCount: increment(1),
    lastDownloadBy: currentUserId,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'teacherProfiles', resource.authorId), {
    uniqueDownloadsCount: increment(1),
    totalPoints: increment(2),
    termPoints: increment(2),
    lastPointTxId: txId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { awardedPoints: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `downloads/${downloadId}`);
  }
}

export async function submitResourceRating(params: {
  resource: EducationalResource;
  raterId: string;
  rating: number;
}): Promise<void> {
  const { resource, raterId, rating } = params;
  if (raterId === resource.authorId) {
    throw new Error('لا يمكن تقييم موردك الشخصي.');
  }
  const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
  const ratingId = `${resource.id}_${raterId}`;
  const ratingRef = doc(db, 'resourceRatings', ratingId);

  const existingSnap = await getDoc(ratingRef);
  if (existingSnap.exists()) {
    throw new Error('لقد قمت بتقييم هذا المورد مسبقًا.');
  }

  const batch = writeBatch(db);
  batch.set(ratingRef, {
    id: ratingId,
    resourceId: resource.id,
    raterId,
    rating: safeRating,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'resources', resource.id), {
    ratingSum: increment(safeRating),
    ratingCount: increment(1),
    lastRatedBy: raterId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `resourceRatings/${ratingId}`);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

// ==================== Admin Functions ====================

export async function savePlatformSettings(
  settings: Omit<PlatformSettings, 'updatedAt'>,
  actorName: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'platform'), {
    allowedDomains: settings.allowedDomains.slice(0, 30),
    testEmails: settings.testEmails.slice(0, 100),
    strictDomainEnforcement: settings.strictDomainEnforcement,
    maxUploadSizeMb: Math.min(100, Math.max(1, settings.maxUploadSizeMb)),
    activeTermId: settings.activeTermId,
    activeTermName: clampStr(settings.activeTermName, 120),
    updatedBy: settings.updatedBy,
    updatedAt: serverTimestamp(),
  });

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: settings.updatedBy,
    actorName: clampStr(actorName, 120),
    action: 'update_platform_settings',
    targetType: 'settings',
    targetId: 'platform',
    details: `تحديث إعدادات العضوية والرفع (حد الرفع: ${settings.maxUploadSizeMb} م.ب، التحقق الصارم: ${settings.strictDomainEnforcement ? 'مفعل' : 'تجريبي مفتوح'})`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/platform');
  }
}

export async function updateUserRoleAndActive(params: {
  targetUid: string;
  targetName: string;
  role: UserRole;
  active: boolean;
  actorId: string;
  actorName: string;
}): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'teacherProfiles', params.targetUid), {
    role: params.role,
    active: params.active,
    updatedAt: serverTimestamp(),
  });
  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'update_user_role',
    targetType: 'teacherProfile',
    targetId: params.targetUid,
    details: `تعديل صلاحية ${params.targetName} إلى ${params.role} (نشط: ${params.active})`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teacherProfiles/${params.targetUid}`);
  }
}

export async function startNewAcademicTerm(params: {
  termName: string;
  startDate: string;
  endDate: string;
  currentSettings: PlatformSettings;
  teachers: TeacherProfile[];
  actorId: string;
  actorName: string;
}): Promise<void> {
  const termId = makeId('term');
  const batch = writeBatch(db);

  batch.set(doc(db, 'terms', termId), {
    id: termId,
    name: clampStr(params.termName, 120),
    startDate: params.startDate,
    endDate: params.endDate,
    isActive: true,
    createdAt: serverTimestamp(),
  });

  if (params.currentSettings.activeTermId) {
    batch.update(doc(db, 'terms', params.currentSettings.activeTermId), {
      isActive: false,
    });
  }

  batch.set(doc(db, 'settings', 'platform'), {
    ...params.currentSettings,
    activeTermId: termId,
    activeTermName: clampStr(params.termName, 120),
    updatedBy: params.actorId,
    updatedAt: serverTimestamp(),
  });

  for (const t of params.teachers) {
    if (t.termPoints !== 0) {
      batch.update(doc(db, 'teacherProfiles', t.uid), {
        termPoints: 0,
        updatedAt: serverTimestamp(),
      });
    }
  }

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'start_new_term',
    targetType: 'term',
    targetId: termId,
    details: `بدء فصل دراسي جديد: ${params.termName} وتصفير نقاط الفصل مع حفظ النقاط التراكمية`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `terms/${termId}`);
  }
}

export async function upsertRoleInvite(params: {
  email: string;
  role: 'Teacher' | 'Reviewer' | 'Admin';
  label: string;
  schoolHint?: string;
  specialtyHint?: string;
  stageHint?: ProfileStageId;
  active: boolean;
  actorId: string;
  actorName: string;
  currentSettings: PlatformSettings | null;
}): Promise<string> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('يرجى إدخال بريد إلكتروني صحيح.');
  }
  const inviteId = emailToInviteId(cleanEmail);
  const existingSnap = await getDoc(doc(db, 'roleInvites', inviteId));

  const batch = writeBatch(db);
  if (!existingSnap.exists()) {
    batch.set(doc(db, 'roleInvites', inviteId), {
      id: inviteId,
      email: clampStr(cleanEmail, 200),
      role: params.role,
      label: clampStr(params.label || params.role, 120),
      schoolHint: clampStr(params.schoolHint || '', 150),
      specialtyHint: clampStr(params.specialtyHint || '', 120),
      stageHint: params.stageHint || 'unspecified',
      active: params.active,
      createdBy: params.actorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'roleInvites', inviteId), {
      email: clampStr(cleanEmail, 200),
      role: params.role,
      label: clampStr(params.label || params.role, 120),
      schoolHint: clampStr(params.schoolHint || '', 150),
      specialtyHint: clampStr(params.specialtyHint || '', 120),
      stageHint: params.stageHint || 'unspecified',
      active: params.active,
      updatedAt: serverTimestamp(),
    });
  }

  if (
    params.active &&
    params.currentSettings &&
    !params.currentSettings.testEmails
      .map((e) => e.toLowerCase())
      .includes(cleanEmail)
  ) {
    batch.set(doc(db, 'settings', 'platform'), {
      ...params.currentSettings,
      testEmails: [...params.currentSettings.testEmails, cleanEmail].slice(0, 100),
      updatedBy: params.actorId,
      updatedAt: serverTimestamp(),
    });
  }

  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'upsert_role_invite',
    targetType: 'roleInvite',
    targetId: inviteId,
    details: `تهيئة دعوة دور مسبقة (${params.role}) للبريد ${cleanEmail}`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roleInvites/${inviteId}`);
  }
}

export async function deleteRoleInvite(params: {
  inviteId: string;
  email: string;
  actorId: string;
  actorName: string;
}): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'roleInvites', params.inviteId));
  const logId = makeId('log');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 120),
    action: 'delete_role_invite',
    targetType: 'roleInvite',
    targetId: params.inviteId,
    details: `إزالة دعوة الدور المسبقة للبريد ${params.email}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `roleInvites/${params.inviteId}`);
  }
}

export async function fetchAdminDatasets(): Promise<{
  privateRecords: TeacherPrivate[];
  auditLogs: AuditLog[];
  pointTransactions: PointTransaction[];
  terms: AcademicTerm[];
  allTeachers: TeacherProfile[];
  roleInvites: RoleInvite[];
}> {
  try {
    const [privSnap, logsSnap, txSnap, termsSnap, allTeachersSnap, invitesSnap] =
      await Promise.all([
        getDocs(collection(db, 'teacherPrivate')),
        getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(
          query(collection(db, 'pointTransactions'), orderBy('createdAt', 'desc'), limit(200))
        ),
        getDocs(query(collection(db, 'terms'), orderBy('createdAt', 'desc'))),
        getDocs(collection(db, 'teacherProfiles')),
        getDocs(collection(db, 'roleInvites')),
      ]);

    return {
      privateRecords: privSnap.docs.map((d) => d.data() as TeacherPrivate),
      auditLogs: logsSnap.docs.map((d) => d.data() as AuditLog),
      pointTransactions: txSnap.docs.map((d) => d.data() as PointTransaction),
      terms: termsSnap.docs.map((d) => d.data() as AcademicTerm),
      allTeachers: allTeachersSnap.docs.map((d) => d.data() as TeacherProfile),
      roleInvites: invitesSnap.docs.map((d) => d.data() as RoleInvite),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_datasets');
  }
}

export interface LiveAuditCheckResult {
  id: string;
  title: string;
  passed: boolean;
  detail: string;
}

export async function runLiveFirestoreAuditChecks(params: {
  profile: TeacherProfile;
}): Promise<LiveAuditCheckResult[]> {
  const results: LiveAuditCheckResult[] = [];
  const { profile } = params;

  const isPermDenied = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    return msg.toLowerCase().includes('permission') || msg.includes('PERMISSION_DENIED');
  };

  // 1. Firestore connectivity & settings read
  try {
    const snap = await getDocFromServer(doc(db, 'settings', 'platform'));
    results.push({
      id: 'LIVE-01',
      title: 'الاتصال المباشر بقاعدة Firestore وقراءة الإعدادات',
      passed: snap.exists(),
      detail: snap.exists()
        ? 'تمت قراءة settings/platform بنجاح من الخادم.'
        : 'مستند settings/platform غير موجود.',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-01',
      title: 'الاتصال المباشر بقاعدة Firestore وقراءة الإعدادات',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  // 2. Curriculum Create -> Update -> Delete round-trip
  const tmpSubjId = `tmp_subj_${Date.now()}`;
  const tmpUnitId = `tmp_unit_${Date.now()}`;
  const tmpLessonId = `tmp_lesson_${Date.now()}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'subjects', tmpSubjId), {
      id: tmpSubjId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      name: 'مادة اختبار مؤقتة',
      order: 99,
      createdBy: profile.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'units', tmpUnitId), {
      id: tmpUnitId,
      subjectId: tmpSubjId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      title: 'وحدة اختبار مؤقتة',
      order: 1,
      createdBy: profile.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'lessons', tmpLessonId), {
      id: tmpLessonId,
      unitId: tmpUnitId,
      subjectId: tmpSubjId,
      stageId: 'middle',
      gradeNumber: 6,
      semester: 1,
      lessonCode: '٩-٩',
      title: 'درس اختبار مؤقت',
      keywords: ['اختبار'],
      order: 1,
      createdBy: profile.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await updateDoc(doc(db, 'lessons', tmpLessonId), {
      title: 'درس اختبار محدث',
      updatedAt: serverTimestamp(),
    });
    results.push({
      id: 'LIVE-02',
      title: 'دورة تصنيف المناهج (إنشاء وتعديل شجرة مادة/وحدة/درس)',
      passed: true,
      detail: 'نجح الإنشاء الذري (existsAfter) والتعديل المباشر في Firestore.',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-02',
      title: 'دورة تصنيف المناهج (إنشاء وتعديل شجرة مادة/وحدة/درس)',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  // Ensure lesson exists if LIVE-02 passed for resource tests, else fallback to sample lesson
  const checkLessonSnap = await getDoc(doc(db, 'lessons', tmpLessonId)).catch(() => null);
  const testLessonId = checkLessonSnap?.exists()
    ? tmpLessonId
    : 'lesson_mid_g6_math_s1_u1_l1_1';
  const testUnitId = checkLessonSnap?.exists() ? tmpUnitId : 'unit_mid_g6_math_s1_u1';
  const testSubjId = checkLessonSnap?.exists() ? tmpSubjId : 'subj_mid_g6_math_s1';

  // 3. Submit valid resource (pending_review) + Negative security tests against live Firestore Rules
  const tmpResId = `tmp_res_${Date.now()}`;
  const bypassResId = `tmp_bypass_${Date.now()}`;
  try {
    // 3a. Valid pending_review submission
    await setDoc(doc(db, 'resources', tmpResId), {
      id: tmpResId,
      authorId: profile.uid,
      authorName: clampStr(profile.displayName, 120),
      authorSchool: clampStr(profile.school || '', 150),
      stageId: 'middle',
      gradeNumber: 6,
      subjectId: testSubjId,
      subjectName: 'الرياضيات',
      semester: 1,
      unitId: testUnitId,
      unitTitle: 'الوحدة الأولى',
      lessonId: testLessonId,
      lessonTitle: 'الدرس ١-١',
      resourceType: 'presentation',
      title: 'مورد اختبار حي للتحقق من القواعد',
      description: 'مورد مؤقت يُستخدم للتحقق من قبول الإرسال المعلق ورفض التجاوزات.',
      toolsUsed: ['Google Slides'],
      keywords: ['اختبار'],
      deliveryMode: 'external_link',
      externalUrl: 'https://docs.google.com/presentation/d/test',
      rightsConfirmed: true,
      status: 'pending_review',
      revisionNumber: 1,
      publishPointsAwarded: false,
      uniqueDownloadsCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    results.push({
      id: 'LIVE-03',
      title: 'إرسال مورد تعليمي صالح (pending_review)',
      passed: true,
      detail: 'قبلت قواعد Firestore المورد الصالح بالحالة الابتدائية pending_review.',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-03',
      title: 'إرسال مورد تعليمي صالح (pending_review)',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  // 4. Negative Test: Direct publish bypass (DD-05)
  try {
    await setDoc(doc(db, 'resources', bypassResId), {
      id: bypassResId,
      authorId: profile.uid,
      authorName: clampStr(profile.displayName, 120),
      stageId: 'middle',
      gradeNumber: 6,
      subjectId: testSubjId,
      subjectName: 'الرياضيات',
      semester: 1,
      unitId: testUnitId,
      unitTitle: 'الوحدة الأولى',
      lessonId: testLessonId,
      lessonTitle: 'الدرس ١-١',
      resourceType: 'presentation',
      title: 'محاولة تجاوز النشر المباشر',
      description: 'اختبار أمني يجب أن ترفضه قواعد Firestore فورًا.',
      toolsUsed: ['Google Slides'],
      keywords: ['أمان'],
      deliveryMode: 'external_link',
      externalUrl: 'https://docs.google.com/presentation/d/test',
      rightsConfirmed: true,
      status: 'published',
      revisionNumber: 1,
      publishPointsAwarded: false,
      uniqueDownloadsCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await deleteDoc(doc(db, 'resources', bypassResId)).catch(() => {});
    results.push({
      id: 'LIVE-04',
      title: 'منع النشر المباشر دون مراجعة ثنائية (DD-05)',
      passed: false,
      detail: 'تحذير: سمحت القواعد بإنشاء مورد منشور مباشرة!',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-04',
      title: 'منع النشر المباشر دون مراجعة ثنائية (DD-05)',
      passed: isPermDenied(err),
      detail: isPermDenied(err)
        ? 'تم الرفض بنجاح من خادم Firestore (PERMISSION_DENIED).'
        : String(err),
    });
  }

  // 5. Negative Test: Self-review / Single-step publish on own pending resource (DD-06 & DD-07)
  try {
    await updateDoc(doc(db, 'resources', tmpResId), {
      status: 'first_approved',
      reviewer1Id: profile.uid,
      reviewer1Name: profile.displayName,
      reviewNote: 'محاولة مراجعة ذاتية',
      updatedAt: serverTimestamp(),
    });
    results.push({
      id: 'LIVE-05',
      title: 'منع المؤلف من مراجعة مورده الشخصي (DD-07)',
      passed: false,
      detail: 'تحذير: سمحت القواعد للمؤلف باعتماد مورده!',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-05',
      title: 'منع المؤلف من مراجعة مورده الشخصي (DD-07)',
      passed: isPermDenied(err),
      detail: isPermDenied(err)
        ? 'تم الرفض بنجاح من خادم Firestore (PERMISSION_DENIED).'
        : String(err),
    });
  }

  // 6. Negative Test: Direct points injection without ledger (DD-03)
  try {
    await updateDoc(doc(db, 'teacherProfiles', profile.uid), {
      totalPoints: profile.totalPoints + 100,
      updatedAt: serverTimestamp(),
    });
    results.push({
      id: 'LIVE-06',
      title: 'منع تعديل النقاط مباشرة دون معاملة رسمية (DD-03)',
      passed: false,
      detail: 'تحذير: سمحت القواعد بتعديل totalPoints مباشرة!',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-06',
      title: 'منع تعديل النقاط مباشرة دون معاملة رسمية (DD-03)',
      passed: isPermDenied(err),
      detail: isPermDenied(err)
        ? 'تم الرفض بنجاح من خادم Firestore (PERMISSION_DENIED).'
        : String(err),
    });
  }

  // 7. Negative Test: Author self-download points (DD-11)
  try {
    const dlId = `${tmpResId}_${profile.uid}`;
    await setDoc(doc(db, 'downloads', dlId), {
      id: dlId,
      resourceId: tmpResId,
      authorId: profile.uid,
      downloaderId: profile.uid,
      createdAt: serverTimestamp(),
    });
    results.push({
      id: 'LIVE-07',
      title: 'منع احتساب التحميلات الذاتية أو المكررة (DD-11)',
      passed: false,
      detail: 'تحذير: سمحت القواعد بتسجيل تحميل على مورد لنفس المؤلف!',
    });
  } catch (err) {
    results.push({
      id: 'LIVE-07',
      title: 'منع احتساب التحميلات الذاتية أو المكررة (DD-11)',
      passed: isPermDenied(err),
      detail: isPermDenied(err)
        ? 'تم الرفض بنجاح من خادم Firestore (PERMISSION_DENIED).'
        : String(err),
    });
  }

  // Cleanup temp test docs
  await Promise.all([
    deleteDoc(doc(db, 'resources', tmpResId)).catch(() => {}),
    deleteDoc(doc(db, 'lessons', tmpLessonId)).catch(() => {}),
    deleteDoc(doc(db, 'units', tmpUnitId)).catch(() => {}),
    deleteDoc(doc(db, 'subjects', tmpSubjId)).catch(() => {}),
  ]);

  // 8. Cloud Storage bucket check
  try {
    const resp = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o?maxResults=1`
    );
    results.push({
      id: 'LIVE-08',
      title: 'فحص تفعيل خدمة Cloud Storage for Firebase',
      passed: resp.status !== 404,
      detail:
        resp.status === 404
          ? `الحزمة ${firebaseConfig.storageBucket} غير مفعلة بعد في Firebase Console (HTTP 404).`
          : `الاستجابة من خادم التخزين: HTTP ${resp.status} (الخدمة مفعلة).`,
    });
  } catch (err) {
    results.push({
      id: 'LIVE-08',
      title: 'فحص تفعيل خدمة Cloud Storage for Firebase',
      passed: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  return results;
}

export async function fetchMyPointTransactions(uid: string): Promise<PointTransaction[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'pointTransactions'),
        where('teacherId', '==', uid),
        limit(100)
      )
    );
    return snap.docs
      .map((d) => d.data() as PointTransaction)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pointTransactions');
  }
}

export async function fetchReviewLogs(uid: string, isReviewerRole: boolean): Promise<ReviewRecord[]> {
  try {
    const q = isReviewerRole
      ? query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(150))
      : query(
          collection(db, 'reviews'),
          where('authorId', '==', uid),
          limit(100)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ReviewRecord)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}
