/**
 * Phase 0: Dirty Dozen Security Invariant Test Specifications
 * Mirrors the 12 adversarial payloads in security_spec.md against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  expectedResult: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_SPECS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Admin Escalation',
    collection: 'teacherProfiles',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Non-bootstrapped user attempts to create profile with role="Super Admin".',
  },
  {
    id: 'DD-02',
    name: 'Profile Role Tampering',
    collection: 'teacherProfiles',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Teacher attempts to update own teacherProfiles document to role="Reviewer".',
  },
  {
    id: 'DD-03',
    name: 'Direct Points Injection',
    collection: 'teacherProfiles',
    expectedResult: 'PERMISSION_DENIED',
    description: 'User attempts to increment totalPoints directly without an atomic pointTransactions record.',
  },
  {
    id: 'DD-04',
    name: 'Ghost Field Shadow Write',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Payload includes an undeclared ghost field such as isVerified: true.',
  },
  {
    id: 'DD-05',
    name: 'Direct Publish Bypass',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Author attempts to create a resource with status="published" directly.',
  },
  {
    id: 'DD-06',
    name: 'Single-Reviewer Shortcut',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reviewer 1 attempts to transition status from pending_review directly to published.',
  },
  {
    id: 'DD-07',
    name: 'Self-Review Attack',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Author with Reviewer role attempts to approve their own submitted resource.',
  },
  {
    id: 'DD-08',
    name: 'Same-Reviewer Double Approval',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Reviewer 1 attempts to perform the second approval on first_approved resource.',
  },
  {
    id: 'DD-09',
    name: 'Pending Resource Leak',
    collection: 'resources',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Regular teacher attempts to get or list resources where status != "published".',
  },
  {
    id: 'DD-10',
    name: 'Duplicate Download Points',
    collection: 'downloads',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Teacher attempts to create downloads/{resourceId}_{uid} twice to double-award points.',
  },
  {
    id: 'DD-11',
    name: 'Author Self-Download Points',
    collection: 'downloads',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Resource author attempts to create a download record on their own resource.',
  },
  {
    id: 'DD-12',
    name: 'PII Snooping',
    collection: 'teacherPrivate',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Non-admin teacher attempts to read another teacherPrivate/{uid} email record.',
  },
  {
    id: 'DD-13',
    name: 'Role Invite Forgery',
    collection: 'roleInvites',
    expectedResult: 'PERMISSION_DENIED',
    description: 'Non-admin user attempts to create or list pre-assigned roleInvites to grant elevated access.',
  },
];
