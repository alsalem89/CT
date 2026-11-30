import assert from 'node:assert/strict';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  emailToInviteId,
  isUserMembershipAllowed,
  validateUploadFile,
} from '../src/firebase/services';
import { formatFileSizeArabic, toArabicDigits } from '../src/utils/arabic';
import type { PlatformSettings, TeacherProfile } from '../src/types/domain';

function makeProfile(role: TeacherProfile['role']): TeacherProfile {
  return {
    uid: 'u_test_1',
    displayName: 'أمل الشمري',
    school: 'مدرسة بيان المتوسطة',
    specialty: 'الرياضيات',
    stage: 'middle',
    role,
    sharesCount: 0,
    uniqueDownloadsCount: 0,
    totalPoints: 0,
    termPoints: 0,
    reviewedCount: 0,
    approvedReviewsCount: 0,
    rejectedReviewsCount: 0,
    changesRequestedCount: 0,
    active: true,
  };
}

const strictSettings: PlatformSettings = {
  allowedDomains: ['moe.edu.kw'],
  testEmails: ['teacher.demo@gmail.com'],
  strictDomainEnforcement: true,
  maxUploadSizeMb: 20,
  activeTermId: 'term_2026_1',
  activeTermName: 'الفصل الدراسي الأول ٢٠٢٦–٢٠٢٧',
  updatedBy: 'admin_1',
};

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

// 1. Arabic digits & file size formatting
test('toArabicDigits converts ASCII numerals consistently', () => {
  assert.equal(toArabicDigits('2026-11-20'), '٢٠٢٦-١١-٢٠');
  assert.equal(toArabicDigits(15), '١٥');
  assert.equal(toArabicDigits(null), '٠');
});

test('formatFileSizeArabic formats KB and MB with Arabic numerals', () => {
  assert.equal(formatFileSizeArabic(0), '٠ ك.ب');
  assert.equal(formatFileSizeArabic(512 * 1024), '٥١٢ ك.ب');
  assert.equal(formatFileSizeArabic(2.5 * 1024 * 1024), '٢.٥ م.ب');
});

// 2. Deterministic invite ID sanitization matching firestore.rules
test('emailToInviteId produces deterministic valid Firestore IDs matching rules regex', () => {
  const id = emailToInviteId('Reviewer1.Test+Kuwait@moe.edu.kw');
  assert.equal(id, 'inv_reviewer1_test_kuwait_moe_edu_kw');
  assert.match(id, /^[a-zA-Z0-9_-]{1,128}$/);
});

// 3. Membership enforcement rules
test('isUserMembershipAllowed allows bootstrapped Super Admin always', () => {
  assert.equal(
    isUserMembershipAllowed(BOOTSTRAP_SUPER_ADMIN_EMAIL, null, strictSettings, false),
    true
  );
});

test('isUserMembershipAllowed enforces allowedDomains & testEmails when strict mode is enabled', () => {
  assert.equal(
    isUserMembershipAllowed('someone@moe.edu.kw', makeProfile('Teacher'), strictSettings, false),
    true
  );
  assert.equal(
    isUserMembershipAllowed('teacher.demo@gmail.com', null, strictSettings, false),
    true
  );
  assert.equal(
    isUserMembershipAllowed('stranger@gmail.com', makeProfile('Teacher'), strictSettings, false),
    false
  );
});

test('isUserMembershipAllowed grants access for active pre-assigned roleInvite or elevated role', () => {
  assert.equal(
    isUserMembershipAllowed('reviewer1.demo@gmail.com', null, strictSettings, true),
    true
  );
  assert.equal(
    isUserMembershipAllowed('reviewer2.demo@gmail.com', makeProfile('Reviewer'), strictSettings, false),
    true
  );
  assert.equal(
    isUserMembershipAllowed('admin.demo@gmail.com', makeProfile('Admin'), strictSettings, false),
    true
  );
  const inactiveTeacher: TeacherProfile = { ...makeProfile('Teacher'), active: false };
  assert.equal(
    isUserMembershipAllowed('someone@moe.edu.kw', inactiveTeacher, strictSettings, true),
    false
  );
});

// 4. Upload file validation (extensions, MIME types, sizes)
test('validateUploadFile accepts valid educational formats within size limit', () => {
  const validPdf = new File(['%PDF-1.4 sample'], 'lesson-plan.pdf', { type: 'application/pdf' });
  const validPptx = new File(['pptx-content'], 'slides.pptx', {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  const validPng = new File(['png-bytes'], 'diagram.png', { type: 'image/png' });

  assert.equal(validateUploadFile(validPdf, 20), null);
  assert.equal(validateUploadFile(validPptx, 20), null);
  assert.equal(validateUploadFile(validPng, 20), null);
});

test('validateUploadFile rejects unsafe extensions, mismatched MIME types, empty or oversized files', () => {
  const exeFile = new File(['mz'], 'malware.exe', { type: 'application/octet-stream' });
  const htmlSpoof = new File(['<script>'], 'sheet.pdf', { type: 'text/html' });
  const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
  const largeBuffer = new Uint8Array(2 * 1024 * 1024);
  const tooLarge = new File([largeBuffer], 'big.pdf', { type: 'application/pdf' });

  assert.notEqual(validateUploadFile(exeFile, 20), null);
  assert.notEqual(validateUploadFile(htmlSpoof, 20), null);
  assert.notEqual(validateUploadFile(emptyFile, 20), null);
  assert.notEqual(validateUploadFile(tooLarge, 1), null);
});

console.log(`\nALL UNIT CHECKS PASSED (${passed}/${passed})`);
process.exit(0);
