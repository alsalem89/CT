import type { Timestamp } from 'firebase/firestore';

export type StageId = 'primary' | 'middle' | 'high';
export type ProfileStageId = StageId | 'unspecified';
export type UserRole = 'Teacher' | 'Reviewer' | 'Admin' | 'Super Admin';
export type ResourceType =
  | 'presentation'
  | 'image'
  | 'video'
  | 'interactive_game'
  | 'worksheet'
  | 'quiz'
  | 'activity'
  | 'other';

export type ResourceStatus =
  | 'pending_review'
  | 'first_approved'
  | 'published'
  | 'changes_requested'
  | 'rejected';

export type DeliveryMode = 'storage_file' | 'external_link';

export type ReviewDecision = 'approve_first' | 'approve_final' | 'request_changes' | 'reject';

export type PointTxType = 'publish_reward' | 'unique_download_reward' | 'admin_adjustment';

export interface PlatformSettings {
  allowedDomains: string[];
  testEmails: string[];
  strictDomainEnforcement: boolean;
  maxUploadSizeMb: number;
  activeTermId: string;
  activeTermName: string;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface TeacherProfile {
  uid: string;
  displayName: string;
  school: string;
  specialty: string;
  stage: ProfileStageId;
  role: UserRole;
  sharesCount: number;
  uniqueDownloadsCount: number;
  totalPoints: number;
  termPoints: number;
  reviewedCount: number;
  approvedReviewsCount: number;
  rejectedReviewsCount: number;
  changesRequestedCount: number;
  lastPointTxId?: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TeacherPrivate {
  uid: string;
  email: string;
  emailVerified: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RoleInvite {
  id: string;
  email: string;
  role: 'Teacher' | 'Reviewer' | 'Admin';
  label: string;
  schoolHint?: string;
  specialtyHint?: string;
  stageHint?: ProfileStageId;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AcademicTerm {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt?: Timestamp;
}

export interface Subject {
  id: string;
  stageId: StageId;
  gradeNumber: number;
  semester: 1 | 2;
  name: string;
  order: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Unit {
  id: string;
  subjectId: string;
  stageId: StageId;
  gradeNumber: number;
  semester: 1 | 2;
  title: string;
  order: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Lesson {
  id: string;
  unitId: string;
  subjectId: string;
  stageId: StageId;
  gradeNumber: number;
  semester: 1 | 2;
  lessonCode: string;
  title: string;
  keywords: string[];
  order: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EducationalResource {
  id: string;
  authorId: string;
  authorName: string;
  authorSchool?: string;
  stageId: StageId;
  gradeNumber: number;
  subjectId: string;
  subjectName: string;
  semester: 1 | 2;
  unitId: string;
  unitTitle: string;
  lessonId: string;
  lessonTitle: string;
  resourceType: ResourceType;
  title: string;
  description: string;
  toolsUsed: string[];
  keywords: string[];
  deliveryMode: DeliveryMode;
  storagePath?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSizeBytes?: number;
  fileUrl?: string;
  externalUrl?: string;
  rightsConfirmed: boolean;
  status: ResourceStatus;
  revisionNumber: number;
  reviewer1Id?: string | null;
  reviewer1Name?: string | null;
  reviewer2Id?: string | null;
  reviewer2Name?: string | null;
  reviewNote?: string | null;
  publishPointsAwarded: boolean;
  uniqueDownloadsCount: number;
  lastDownloadBy?: string;
  ratingSum: number;
  ratingCount: number;
  lastRatedBy?: string;
  publishedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReviewRecord {
  id: string;
  resourceId: string;
  resourceTitle: string;
  authorId: string;
  revisionNumber: number;
  reviewerId: string;
  reviewerName: string;
  decision: ReviewDecision;
  comment: string;
  previousStatus: ResourceStatus;
  newStatus: ResourceStatus;
  createdAt?: Timestamp;
}

export interface PointTransaction {
  id: string;
  teacherId: string;
  teacherName: string;
  points: number;
  type: PointTxType;
  reason: string;
  resourceId?: string;
  resourceTitle?: string;
  termId: string;
  actorId: string;
  createdAt?: Timestamp;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  title: string;
  body: string;
  resourceId?: string;
  read: boolean;
  createdAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: Timestamp;
}

export const FIELD_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 120,
  SCHOOL_MAX: 150,
  SPECIALTY_MAX: 120,
  TITLE_MIN: 3,
  TITLE_MAX: 160,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 1500,
  REVIEW_NOTE_MAX: 800,
  MAX_TOOLS: 12,
  MAX_KEYWORDS: 15,
  URL_MAX: 1000,
} as const;
