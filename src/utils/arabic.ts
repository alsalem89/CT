import type { Timestamp } from 'firebase/firestore';
import type { ResourceStatus, ResourceType, StageId, UserRole } from '../types/domain';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '٠';
  return String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)] ?? digit);
}

export function formatArabicDate(ts?: Timestamp | Date | null): string {
  if (!ts) return '—';
  const date = ts instanceof Date ? ts : typeof ts.toDate === 'function' ? ts.toDate() : null;
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('ar-KW', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return toArabicDigits(date.toISOString().slice(0, 10));
  }
}

export function formatFileSizeArabic(bytes?: number): string {
  if (!bytes || bytes <= 0) return '٠ ك.ب';
  if (bytes < 1024 * 1024) {
    return `${toArabicDigits(Math.max(1, Math.round(bytes / 1024)))} ك.ب`;
  }
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${toArabicDigits(mb)} م.ب`;
}

export const STAGES: { id: StageId; label: string; grades: number[] }[] = [
  { id: 'primary', label: 'المرحلة الابتدائية', grades: [1, 2, 3, 4, 5] },
  { id: 'middle', label: 'المرحلة المتوسطة', grades: [6, 7, 8, 9] },
  { id: 'high', label: 'المرحلة الثانوية', grades: [10, 11, 12] },
];

export const STAGE_LABELS: Record<StageId | 'unspecified', string> = {
  primary: 'المرحلة الابتدائية',
  middle: 'المرحلة المتوسطة',
  high: 'المرحلة الثانوية',
  unspecified: 'غير محددة',
};

export const GRADE_NAMES: Record<number, string> = {
  1: 'الصف الأول',
  2: 'الصف الثاني',
  3: 'الصف الثالث',
  4: 'الصف الرابع',
  5: 'الصف الخامس',
  6: 'الصف السادس',
  7: 'الصف السابع',
  8: 'الصف الثامن',
  9: 'الصف التاسع',
  10: 'الصف العاشر',
  11: 'الصف الحادي عشر',
  12: 'الصف الثاني عشر',
};

export const SEMESTER_LABELS: Record<1 | 2, string> = {
  1: 'الفصل الدراسي الأول',
  2: 'الفصل الدراسي الثاني',
};

export const RESOURCE_TYPES: { id: ResourceType; label: string }[] = [
  { id: 'presentation', label: 'عرض تقديمي' },
  { id: 'image', label: 'صورة' },
  { id: 'video', label: 'فيديو' },
  { id: 'interactive_game', label: 'لعبة تفاعلية' },
  { id: 'worksheet', label: 'ورقة عمل' },
  { id: 'quiz', label: 'اختبار' },
  { id: 'activity', label: 'نشاط' },
  { id: 'other', label: 'مورد آخر' },
];

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  presentation: 'عرض تقديمي',
  image: 'صورة',
  video: 'فيديو',
  interactive_game: 'لعبة تفاعلية',
  worksheet: 'ورقة عمل',
  quiz: 'اختبار',
  activity: 'نشاط',
  other: 'مورد آخر',
};

export const STATUS_LABELS: Record<ResourceStatus, string> = {
  pending_review: 'بانتظار المراجعة',
  first_approved: 'موافقة أولى - بانتظار المراجع الثاني',
  published: 'منشور ومعتمد',
  changes_requested: 'يتطلب تعديلات',
  rejected: 'مرفوض',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  Teacher: 'معلم',
  Reviewer: 'مراجع تربوي',
  Admin: 'مسؤول',
  'Super Admin': 'مسؤول عام',
};

export const TOOLS_OPTIONS = [
  'Google Slides',
  'Google Drive',
  'Google Vids',
  'Google Forms',
  'Google Docs',
  'Canva',
  'Wordwall',
  'GeoGebra',
  'Kahoot',
  'Quizizz',
  'PowerPoint',
  'أخرى',
];

export const ALLOWED_EXTENSIONS = ['pdf', 'pptx', 'docx', 'jpg', 'jpeg', 'png'];

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
];

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
