import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import {
  ensureUserDocuments,
  isUserMembershipAllowed,
} from '../firebase/services';
import type {
  EducationalResource,
  Lesson,
  NotificationItem,
  PlatformSettings,
  Subject,
  TeacherProfile,
  Unit,
} from '../types/domain';

interface PlatformContextValue {
  user: User | null;
  authReady: boolean;
  loadingData: boolean;
  authError: string | null;
  profile: TeacherProfile | null;
  settings: PlatformSettings | null;
  membershipAllowed: boolean;
  subjects: Subject[];
  units: Unit[];
  lessons: Lesson[];
  publishedResources: EducationalResource[];
  myResources: EducationalResource[];
  allResourcesForReviewers: EducationalResource[];
  teachers: TeacherProfile[];
  notifications: NotificationItem[];
  unreadCount: number;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [publishedResources, setPublishedResources] = useState<EducationalResource[]>([]);
  const [myResources, setMyResources] = useState<EducationalResource[]>([]);
  const [allResourcesForReviewers, setAllResourcesForReviewers] = useState<
    EducationalResource[]
  >([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasActiveInvite, setHasActiveInvite] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthError(null);
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setSettings(null);
        setSubjects([]);
        setUnits([]);
        setLessons([]);
        setPublishedResources([]);
        setMyResources([]);
        setAllResourcesForReviewers([]);
        setTeachers([]);
        setNotifications([]);
        setHasActiveInvite(false);
        setAuthReady(true);
        setLoadingData(false);
        return;
      }

      setUser(firebaseUser);
      setLoadingData(true);
      try {
        const res = await ensureUserDocuments(firebaseUser);
        setProfile(res.profile);
        setSettings(res.settings);
        setHasActiveInvite(res.hasActiveInvite);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'تعذر تهيئة ملف المعلم.'
        );
      } finally {
        setAuthReady(true);
        setLoadingData(false);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !profile) return;

    const unsubscribers: (() => void)[] = [];

    // 1. Own Profile listener
    unsubscribers.push(
      onSnapshot(
        doc(db, 'teacherProfiles', user.uid),
        (snap) => {
          if (snap.exists()) setProfile(snap.data() as TeacherProfile);
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `teacherProfiles/${user.uid}`)
      )
    );

    // 2. Settings listener
    unsubscribers.push(
      onSnapshot(
        doc(db, 'settings', 'platform'),
        (snap) => {
          if (snap.exists()) setSettings(snap.data() as PlatformSettings);
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'settings/platform')
      )
    );

    // 3. Subjects, Units, Lessons
    unsubscribers.push(
      onSnapshot(
        collection(db, 'subjects'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as Subject)
            .sort((a, b) => a.gradeNumber - b.gradeNumber || a.order - b.order);
          setSubjects(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'subjects')
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(db, 'units'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as Unit)
            .sort((a, b) => a.order - b.order);
          setUnits(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'units')
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(db, 'lessons'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as Lesson)
            .sort((a, b) => a.order - b.order);
          setLessons(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'lessons')
      )
    );

    // 4. Published resources (always safe for any verified/signed-in member)
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'resources'), where('status', '==', 'published')),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as EducationalResource)
            .sort(
              (a, b) =>
                (b.publishedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) -
                (a.publishedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0)
            );
          setPublishedResources(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'resources/published')
      )
    );

    // 5. Own submissions (authorId == uid)
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'resources'), where('authorId', '==', user.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as EducationalResource)
            .sort(
              (a, b) =>
                (b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) -
                (a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0)
            );
          setMyResources(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'resources/mine')
      )
    );

    // 6. Reviewer/Admin queue listener (ONLY attached when role is Reviewer/Admin/Super Admin)
    if (['Reviewer', 'Admin', 'Super Admin'].includes(profile.role)) {
      unsubscribers.push(
        onSnapshot(
          collection(db, 'resources'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as EducationalResource)
              .sort(
                (a, b) =>
                  (b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) -
                  (a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0)
              );
            setAllResourcesForReviewers(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'resources/all')
        )
      );
    } else {
      setAllResourcesForReviewers([]);
    }

    // 7. Active teacher leaderboard directory
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'teacherProfiles'), where('active', '==', true)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as TeacherProfile);
          setTeachers(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'teacherProfiles')
      )
    );

    // 8. Own notifications
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('recipientId', '==', user.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as NotificationItem)
            .sort(
              (a, b) =>
                (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
            );
          setNotifications(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
      )
    );

    return () => {
      for (const unsub of unsubscribers) unsub();
    };
  }, [authReady, user, profile?.uid, profile?.role]);

  const membershipAllowed = useMemo(
    () => isUserMembershipAllowed(user?.email, profile, settings, hasActiveInvite),
    [user?.email, profile, settings, hasActiveInvite]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول بحساب Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else {
        setAuthError(msg);
      }
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const value: PlatformContextValue = {
    user,
    authReady,
    loadingData,
    authError,
    profile,
    settings,
    membershipAllowed,
    subjects,
    units,
    lessons,
    publishedResources,
    myResources,
    allResourcesForReviewers,
    teachers,
    notifications,
    unreadCount,
    signInWithGoogle,
    signOutUser,
  };

  return (
    <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}
