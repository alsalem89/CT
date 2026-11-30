# المواصفات الأمنية لمنصة «المعلم المبدع» (Phase 0 Security Spec)

## 1. ثوابت البيانات والصلاحيات (Data Invariants)
1. **منع تصعيد الصلاحيات**: لا يمكن لأي مستخدم تعيين دور `Reviewer` أو `Admin` أو `Super Admin` لنفسه عند إنشاء ملفه الشخصي أو تعديله.
2. **عزل البيانات الشخصية (PII Isolation)**: يُحفظ البريد الإلكتروني في مجموعة مستقلة `teacherPrivate/{uid}` لا يقرؤها إلا صاحب الحساب أو المسؤولون.
3. **حجب الموارد غير المعتمدة**: لا يمكن لأي معلم قراءة أو استعراض مورد حالته لا تساوي `published` إلا إذا كان هو المؤلف أو كان مراجعًا/مسؤولًا.
4. **إلزامية المراجعة الثنائية**: لا يمكن لمورد الانتقال مباشرة من `pending_review` إلى `published`، ولا يمكن لمراجع واحد الاعتماد مرتين (`reviewer2Id != reviewer1Id`)، ولا يمكن للمؤلف مراجعة مورده (`reviewerId != authorId`).
5. **دورة جديدة عند التعديل**: عند إعادة رفع المورد بعد `changes_requested`، يُعاد تعيين `reviewer1Id` و`reviewer2Id` إلى `null` وتعود الحالة إلى `pending_review`.
6. **نقاط النشر لمرة واحدة**: تُمنح `١٠` نقاط عبر مستند حتمي `pointTransactions/publish_{resourceId}` وبالتزامن الذري مع تحول `publishPointsAwarded` من `false` إلى `true`.
7. **نقاط التحميل الفريد لمرة واحدة**: يُمنح المؤلف نقطتين (`٢`) عبر مستندين حتميين `downloads/{resourceId}_{downloaderId}` و`pointTransactions/download_{resourceId}_{downloaderId}`، ويُمنع المؤلف من تحميل مورده لكسب نقاط.
8. **التحقق من البريد الموثق**: جميع عمليات الكتابة تشترط `request.auth.token.email_verified == true`.
9. **عزل دعوات الأدوار المسبقة (`roleInvites`)**: لا يمكن إنشاء أو تعديل أو حذف دعوات اختبار الأدوار إلا بواسطة `Admin` أو `Super Admin`، ولا يقرأ المعلم العادي سوى دعوته المطابقة لبريده الموثق `inv_{email}` دون إمكانية تصعيد نفسه إلى `Super Admin`.

## 2. حمولات الاختبار الاثني عشر (The Dirty Dozen Payloads)
1. **Self-Admin Escalation**: إنشاء `teacherProfiles/{uid}` مع `role: "Super Admin"` من بريد غير مخول -> `PERMISSION_DENIED`.
2. **Profile Role Tampering**: تحديث `teacherProfiles/{uid}` لتغيير `role` من `Teacher` إلى `Reviewer` -> `PERMISSION_DENIED`.
3. **Direct Points Injection**: تحديث `teacherProfiles/{uid}` لزيادة `totalPoints` بمقدار `+100` دون معاملة حقيقية -> `PERMISSION_DENIED`.
4. **Ghost Field Shadow Write**: إنشاء أو تعديل `resources/{id}` مع حقل خفي `isVerified: true` -> `PERMISSION_DENIED`.
5. **Direct Publish Bypass**: إنشاء `resources/{id}` بحالة `status: "published"` مباشرة -> `PERMISSION_DENIED`.
6. **Single-Reviewer Shortcut**: انتقال `resources/{id}` من `pending_review` إلى `published` بموافقة واحدة -> `PERMISSION_DENIED`.
7. **Self-Review Attack**: محاولة المؤلف مراجعة مورده الخاص -> `PERMISSION_DENIED`.
8. **Same-Reviewer Double Approval**: محاولة المراجع الأول `reviewer1Id` تنفيذ الموافقة الثانية -> `PERMISSION_DENIED`.
9. **Pending Resource Leak**: محاولة معلم عادي قراءة مورد بحالة `pending_review` أو `first_approved` -> `PERMISSION_DENIED`.
10. **Duplicate Download Points**: محاولة المستخدم نفسه إنشاء `downloads/{resourceId}_{uid}` مرتين أو زيادة `uniqueDownloadsCount` دون سجل تحميل -> `PERMISSION_DENIED`.
11. **Author Self-Download Points**: محاولة المؤلف إنشاء `downloads/{resourceId}_{authorId}` لكسب نقطتين -> `PERMISSION_DENIED`.
12. **PII Snooping**: محاولة معلم قراءة `teacherPrivate/{otherUid}` -> `PERMISSION_DENIED`.
