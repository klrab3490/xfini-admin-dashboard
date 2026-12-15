/**
 * Mock Test Service
 *
 * Service layer for the admin dashboard's mock test module.
 * Direct Firestore reads for listing/filtering; Cloud Function calls
 * for all mutations that affect grading integrity.
 *
 * Follows the pattern of courseService.ts / subscriptionService.ts.
 */

import {
  collection, doc, getDocs, getDoc, query, where, orderBy,
  limit, startAfter, Timestamp, onSnapshot,
  type DocumentSnapshot, type QueryConstraint,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../firebase/config';
import type {
  Question, QuestionStatus, QuestionDifficulty,
  MockTest, TestStatus,
  Attempt, AttemptStatus,
  Cohort,
  QuestionReport,
  StartAttemptRequest, StartAttemptResponse,
  GradeAnswerRequest, GradeAnswerResponse,
  FinishAttemptRequest, FinishAttemptResponse,
  GetAttemptReviewRequest, GetAttemptReviewResponse,
  CreateQuestionRequest,
  UpdateQuestionRequest,
  BulkImportQuestionsRequest, BulkImportQuestionsResponse,
  VoidAttemptRequest,
} from '../types/mockTest';


// ═══════════════════════════════════════════════════════════════════════════
// QUESTIONS — Direct Firestore Reads
// ═══════════════════════════════════════════════════════════════════════════

export interface QuestionFilters {
  status?: QuestionStatus;
  domain?: string;
  difficulty?: QuestionDifficulty;
  searchQuery?: string;
  pageSize?: number;
  lastDoc?: DocumentSnapshot;
}

/**
 * Fetch questions with optional filtering and pagination.
 * Admin can see all statuses; the security rules enforce this.
 */
export async function getQuestions(filters: QuestionFilters = {}): Promise<{
  questions: Question[];
  lastDoc: DocumentSnapshot | null;
}> {
  const constraints: QueryConstraint[] = [];

  if (filters.status) {
    constraints.push(where('status', '==', filters.status));
  }
  if (filters.domain) {
    constraints.push(where('domain', '==', filters.domain));
  }
  if (filters.difficulty) {
    constraints.push(where('difficulty', '==', filters.difficulty));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  if (filters.lastDoc) {
    constraints.push(startAfter(filters.lastDoc));
  }

  constraints.push(limit(filters.pageSize || 50));

  const q = query(collection(db, 'questions'), ...constraints);
  const snap = await getDocs(q);

  const questions: Question[] = snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
  } as Question));

  // Client-side search filter (Firestore doesn't support text search natively)
  let filtered = questions;
  if (filters.searchQuery) {
    const lower = filters.searchQuery.toLowerCase();
    filtered = questions.filter(q =>
      q.stem.toLowerCase().includes(lower) ||
      q.tags.some(t => t.toLowerCase().includes(lower)) ||
      q.domain.toLowerCase().includes(lower)
    );
  }

  return {
    questions: filtered,
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
  };
}

/**
 * Fetch a single question by ID.
 */
export async function getQuestion(questionId: string): Promise<Question | null> {
  const docSnap = await getDoc(doc(db, 'questions', questionId));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Question;
}

/**
 * Get all unique domains from published questions (for filter dropdowns).
 */
export async function getQuestionDomains(): Promise<string[]> {
  const q = query(collection(db, 'questions'), where('status', '==', 'published'));
  const snap = await getDocs(q);
  const domains = new Set<string>();
  snap.forEach(d => {
    const domain = d.data().domain;
    if (domain) domains.add(domain);
  });
  return Array.from(domains).sort();
}


// ═══════════════════════════════════════════════════════════════════════════
// QUESTIONS — Cloud Function Mutations
// ═══════════════════════════════════════════════════════════════════════════

export async function createQuestion(data: CreateQuestionRequest) {
  const fn = httpsCallable(functions, 'createQuestion');
  const result = await fn(data);
  return result.data as { questionId: string; status: string };
}

export async function updateQuestion(data: UpdateQuestionRequest) {
  const fn = httpsCallable(functions, 'updateQuestion');
  const result = await fn(data);
  return result.data as {
    questionId: string;
    newVersion: boolean;
    previousVersionId?: string;
    usedInTestIds?: string[];
    message?: string;
  };
}

export async function archiveQuestion(questionId: string) {
  const fn = httpsCallable(functions, 'archiveQuestion');
  const result = await fn({ questionId });
  return result.data as {
    questionId: string;
    archived: boolean;
    warnings: string | null;
    usedInTests: Array<{ id: string; title: string }>;
  };
}

export async function bulkImportQuestions(data: BulkImportQuestionsRequest) {
  const fn = httpsCallable(functions, 'bulkImportQuestions');
  const result = await fn(data);
  return result.data as BulkImportQuestionsResponse;
}


// ═══════════════════════════════════════════════════════════════════════════
// TESTS — Direct Firestore Reads
// ═══════════════════════════════════════════════════════════════════════════

export interface TestFilters {
  status?: TestStatus;
  searchQuery?: string;
  pageSize?: number;
  lastDoc?: DocumentSnapshot;
}

export async function getTests(filters: TestFilters = {}): Promise<{
  tests: MockTest[];
  lastDoc: DocumentSnapshot | null;
}> {
  const constraints: QueryConstraint[] = [];

  if (filters.status) {
    constraints.push(where('status', '==', filters.status));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  if (filters.lastDoc) {
    constraints.push(startAfter(filters.lastDoc));
  }

  constraints.push(limit(filters.pageSize || 50));

  const q = query(collection(db, 'tests'), ...constraints);
  const snap = await getDocs(q);

  const tests: MockTest[] = snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
  } as MockTest));

  let filtered = tests;
  if (filters.searchQuery) {
    const lower = filters.searchQuery.toLowerCase();
    filtered = tests.filter(t =>
      t.title.toLowerCase().includes(lower) ||
      t.description?.toLowerCase().includes(lower) ||
      t.tag?.toLowerCase().includes(lower)
    );
  }

  return {
    tests: filtered,
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
  };
}

export async function getTest(testId: string): Promise<MockTest | null> {
  const docSnap = await getDoc(doc(db, 'tests', testId));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as MockTest;
}

/**
 * Create a test draft. Since tests don't contain answer keys,
 * this is a direct Firestore write (admin role verified by rules).
 */
export async function createTestDraft(data: Partial<MockTest>): Promise<string> {
  // We use the Cloud Function approach for consistency,
  // but tests can also be written directly since they have no secrets.
  // For now we write directly since there's no createTest function.
  const { addDoc, serverTimestamp } = await import('firebase/firestore');
  const docRef = await addDoc(collection(db, 'tests'), {
    title: data.title || 'Untitled Test',
    description: data.description || '',
    tag: data.tag || '',
    sections: data.sections || [],
    modes: data.modes || { exam: true, practice: true },
    durationMinutes: data.durationMinutes || 60,
    passMarkPercent: data.passMarkPercent || 50,
    negativeMarking: data.negativeMarking || { enabled: false, penaltyPerWrong: 0 },
    audience: data.audience || { type: 'all' },
    availability: data.availability || {},
    status: 'draft',
    stats: { attempts: 0, avgScorePercent: 0, passRatePercent: 0 },
    createdBy: data.createdBy || '',
    createdAt: serverTimestamp(),
    updatedBy: data.updatedBy || '',
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Update a test draft. Direct Firestore write (no secrets involved).
 */
export async function updateTestDraft(testId: string, data: Partial<MockTest>): Promise<void> {
  const { updateDoc, serverTimestamp } = await import('firebase/firestore');
  const ref = doc(db, 'tests', testId);

  // Strip id and timestamp fields that shouldn't be overwritten
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, createdAt, createdBy, stats, ...updateData } = data as MockTest;

  await updateDoc(ref, {
    ...updateData,
    updatedAt: serverTimestamp(),
  });
}


// ═══════════════════════════════════════════════════════════════════════════
// TESTS — Cloud Function Mutations
// ═══════════════════════════════════════════════════════════════════════════

export async function publishTest(testId: string) {
  const fn = httpsCallable(functions, 'publishTest');
  const result = await fn({ testId });
  return result.data as {
    testId: string;
    questionCount: number;
    published: boolean;
    alreadyPublished?: boolean;
  };
}

export async function unpublishTest(testId: string) {
  const fn = httpsCallable(functions, 'unpublishTest');
  const result = await fn({ testId });
  return result.data as { testId: string; unpublished: boolean };
}


// ═══════════════════════════════════════════════════════════════════════════
// ATTEMPTS — Direct Firestore Reads (Admin)
// ═══════════════════════════════════════════════════════════════════════════

export interface AttemptFilters {
  testId?: string;
  studentId?: string;
  status?: AttemptStatus;
  pageSize?: number;
  lastDoc?: DocumentSnapshot;
}

export async function getAttempts(filters: AttemptFilters = {}): Promise<{
  attempts: Attempt[];
  lastDoc: DocumentSnapshot | null;
}> {
  const constraints: QueryConstraint[] = [];

  if (filters.testId) {
    constraints.push(where('testId', '==', filters.testId));
  }
  if (filters.studentId) {
    constraints.push(where('studentId', '==', filters.studentId));
  }
  if (filters.status) {
    constraints.push(where('status', '==', filters.status));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  if (filters.lastDoc) {
    constraints.push(startAfter(filters.lastDoc));
  }

  constraints.push(limit(filters.pageSize || 50));

  const q = query(collection(db, 'attempts'), ...constraints);
  const snap = await getDocs(q);

  const attempts: Attempt[] = snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
  } as Attempt));

  return {
    attempts,
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
  };
}

export async function getAttempt(attemptId: string): Promise<Attempt | null> {
  const docSnap = await getDoc(doc(db, 'attempts', attemptId));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Attempt;
}

/**
 * Get attempt count and stats for a specific test.
 */
export async function getTestAttemptStats(testId: string) {
  const q = query(
    collection(db, 'attempts'),
    where('testId', '==', testId),
    where('status', 'in', ['submitted', 'auto_submitted']),
  );
  const snap = await getDocs(q);

  let totalPercent = 0;
  let passed = 0;
  const scores: number[] = [];

  snap.forEach(d => {
    const data = d.data();
    if (data.score) {
      totalPercent += data.score.percent;
      scores.push(data.score.percent);
      if (data.score.passed) passed++;
    }
  });

  return {
    totalAttempts: snap.size,
    avgScore: snap.size > 0 ? Math.round((totalPercent / snap.size) * 100) / 100 : 0,
    passRate: snap.size > 0 ? Math.round((passed / snap.size) * 100 * 100) / 100 : 0,
    scores,
  };
}


// ═══════════════════════════════════════════════════════════════════════════
// ATTEMPTS — Cloud Function Mutations
// ═══════════════════════════════════════════════════════════════════════════

export async function voidAttempt(data: VoidAttemptRequest) {
  const fn = httpsCallable(functions, 'voidAttempt');
  const result = await fn(data);
  return result.data as { attemptId: string; voided: boolean; alreadyVoided?: boolean };
}


// ═══════════════════════════════════════════════════════════════════════════
// COHORTS — Direct Firestore Reads/Writes
// ═══════════════════════════════════════════════════════════════════════════

export async function getCohorts(): Promise<Cohort[]> {
  const snap = await getDocs(collection(db, 'cohorts'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Cohort));
}


// ═══════════════════════════════════════════════════════════════════════════
// QUESTION REPORTS — Direct Firestore Reads
// ═══════════════════════════════════════════════════════════════════════════

export async function getQuestionReports(): Promise<QuestionReport[]> {
  const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as QuestionReport));
}


// ═══════════════════════════════════════════════════════════════════════════
// REAL-TIME LISTENERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Listen to a test's attempts in real-time (useful for live analytics).
 */
export function onTestAttemptsSnapshot(
  testId: string,
  callback: (attempts: Attempt[]) => void
) {
  const q = query(
    collection(db, 'attempts'),
    where('testId', '==', testId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snap) => {
    const attempts: Attempt[] = snap.docs.map(d => ({
      id: d.id,
      ...d.data(),
    } as Attempt));
    callback(attempts);
  });
}
