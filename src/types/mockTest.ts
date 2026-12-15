/**
 * Mock Test TypeScript interfaces
 *
 * These types mirror the Firestore data model defined in the Cloud Functions
 * contract (functions/src/mockTest.js). Both the admin dashboard and the
 * Flutter student app write/read against these same collections.
 */

import { Timestamp } from 'firebase/firestore';

// ── Questions ─────────────────────────────────────────────────────────────

export interface QuestionOption {
  id: string;        // e.g. "A", "B", "C", "D"
  text: string;
}

export interface QuestionContext {
  vitals?: Array<{ label: string; value: string }>;
  imageUrl?: string;
}

export type QuestionStatus = 'draft' | 'in_review' | 'published' | 'archived';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  stem: string;
  options: QuestionOption[];
  context?: QuestionContext | null;
  domain: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  status: QuestionStatus;
  version: number;
  previousVersionId?: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedBy: string;
  updatedAt: Timestamp;
}

/** Answer key — only accessible via Cloud Functions (Admin SDK). */
export interface AnswerKey {
  correctOptionId: string;
  rationale: string;
  distractorNotes: Record<string, string>;
}

/** Combined view returned by getAttemptReview for each question. */
export interface QuestionReview {
  questionId: string;
  stem: string;
  options: QuestionOption[];
  context?: QuestionContext | null;
  domain: string;
  difficulty?: QuestionDifficulty | null;
  selectedOptionId: string | null;
  flagged: boolean;
  correctOptionId: string | null;
  isCorrect: boolean | null;
  rationale: string | null;
  distractorNotes: Record<string, string> | null;
}


// ── Tests ─────────────────────────────────────────────────────────────────

export interface TestSection {
  name: string;
  questionIds: string[];
}

export interface NegativeMarking {
  enabled: boolean;
  penaltyPerWrong: number;
}

export interface TestAudience {
  type: 'all' | 'cohort';
  cohortIds?: string[];
}

export interface TestAvailability {
  startAt?: Timestamp | null;
  endAt?: Timestamp | null;
}

export interface TestStats {
  attempts: number;
  avgScorePercent: number;
  passRatePercent: number;
}

export type TestStatus = 'draft' | 'published' | 'archived';

export interface MockTest {
  id: string;
  title: string;
  description: string;
  tag: string;
  sections: TestSection[];
  modes: { exam: boolean; practice: boolean };
  durationMinutes: number;
  passMarkPercent: number;
  negativeMarking: NegativeMarking;
  audience: TestAudience;
  availability: TestAvailability;
  status: TestStatus;
  stats: TestStats;
  publishedAt?: Timestamp;
  publishedBy?: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedBy: string;
  updatedAt: Timestamp;
}


// ── Attempts ──────────────────────────────────────────────────────────────

export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted' | 'voided';
export type AttemptMode = 'exam' | 'practice';

export interface AttemptScore {
  correct: number;
  incorrect: number;
  unanswered: number;
  total: number;
  rawScore: number;
  percent: number;
  passed: boolean;
  passMarkPercent: number;
  negativeMarkingApplied: boolean;
}

export interface DomainBreakdown {
  [domain: string]: { correct: number; total: number };
}

export interface Attempt {
  id: string;
  studentId: string;
  testId: string;
  mode: AttemptMode;
  status: AttemptStatus;
  questionOrder: string[];
  startedAt: Timestamp;
  endAt: Timestamp;
  extraSeconds: number;
  submittedAt?: Timestamp | null;
  score?: AttemptScore | null;
  domainBreakdown?: DomainBreakdown | null;
  voidReason?: string | null;
  voidedBy?: string;
  voidedAt?: Timestamp;
  createdAt: Timestamp;
}


// ── Answers (subcollection of attempts) ───────────────────────────────────

export interface Answer {
  selectedOptionId: string;
  answeredAt: Timestamp;
  isCorrect?: boolean | null;
  flagged: boolean;
}


// ── Cohorts ───────────────────────────────────────────────────────────────

export interface Cohort {
  id: string;
  name: string;
  memberIds: string[];
}


// ── Question Reports ──────────────────────────────────────────────────────

export interface QuestionReport {
  id: string;
  questionId: string;
  attemptId: string;
  reportedBy: string;
  reason: string;
  createdAt: Timestamp;
}


// ── Cloud Function Request/Response Types ─────────────────────────────────

export interface StartAttemptRequest {
  testId: string;
  mode: AttemptMode;
}

export interface StartAttemptResponse {
  attemptId: string;
  questionOrder: string[];
  startedAt: string;
  endAt: string;
  mode: AttemptMode;
  resumed: boolean;
}

export interface GradeAnswerRequest {
  attemptId: string;
  questionId: string;
}

export interface GradeAnswerResponse {
  isCorrect: boolean;
  correctOptionId: string;
  rationale: string | null;
  distractorNotes: Record<string, string> | null;
}

export interface FinishAttemptRequest {
  attemptId: string;
}

export interface FinishAttemptResponse {
  attemptId: string;
  status: AttemptStatus;
  score: AttemptScore;
  domainBreakdown: DomainBreakdown;
  alreadySubmitted: boolean;
}

export interface GetAttemptReviewRequest {
  attemptId: string;
}

export interface GetAttemptReviewResponse {
  attemptId: string;
  testId: string;
  mode: AttemptMode;
  score: AttemptScore;
  domainBreakdown: DomainBreakdown;
  startedAt: string | null;
  submittedAt: string | null;
  questions: QuestionReview[];
}

export interface CreateQuestionRequest {
  stem: string;
  options: QuestionOption[];
  correctOptionId: string;
  rationale?: string;
  distractorNotes?: Record<string, string>;
  domain?: string;
  difficulty?: QuestionDifficulty;
  tags?: string[];
  context?: QuestionContext;
}

export interface UpdateQuestionRequest extends Partial<CreateQuestionRequest> {
  questionId: string;
  status?: QuestionStatus;
}

export interface PublishTestRequest {
  testId: string;
}

export interface VoidAttemptRequest {
  attemptId: string;
  reason: string;
}

export interface BulkImportQuestion {
  stem: string;
  options: QuestionOption[];
  correctOptionId: string;
  rationale?: string;
  distractorNotes?: Record<string, string>;
  domain?: string;
  difficulty?: QuestionDifficulty;
  tags?: string[];
  context?: QuestionContext;
}

export interface BulkImportQuestionsRequest {
  questions: BulkImportQuestion[];
}

export interface BulkImportQuestionsResponse {
  created: number;
  errors: Array<{ row: number; error: string }>;
}
