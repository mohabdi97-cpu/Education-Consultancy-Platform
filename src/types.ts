export type Locale = 'en' | 'ar';
export type Role = 'staff' | 'student';
export type Page = 'overview' | 'applications' | 'catalogue' | 'students' | 'notifications' | 'settings';
export type Status = 'pending' | 'processing' | 'successful' | 'failed';
export type Level = 'English language' | 'Foundation' | 'Undergraduate' | 'Postgraduate' | 'PhD';
export type DocumentKind = 'Passport' | 'Transcript' | 'CV' | 'Personal statement' | 'Test scores' | 'Other';
export type VisaKind = 'CAS' | 'School visa invitation';

export interface Course {
  id: string;
  university: string;
  universityAr: string;
  title: string;
  titleAr: string;
  country: string;
  city: string;
  level: Level;
  subject: string;
  duration: string;
  fee: number;
  currency: string;
  requirements: string;
  requirementsAr: string;
}

export interface Learner {
  id: string;
  name: string;
  email: string;
  birthDate: string;
  nationality: string;
  level: Level;
  achievements: string;
  officer: string;
}

export interface DemoDocument {
  id: string;
  label: string;
  kind: DocumentKind;
  fileName: string;
  size: number;
  addedAt: string;
}

export interface DocumentRequest {
  id: string;
  kind: DocumentKind;
  note: string;
  requestedAt: string;
  documentId?: string;
}

export interface CaseEvent {
  id: string;
  type: 'applied' | 'review' | 'request' | 'document' | 'submitted' | 'successful' | 'failed' | 'deposit' | 'visa' | 'officer' | 'deadline';
  at: string;
  detail?: string;
}

export interface Application {
  id: string;
  learnerId: string;
  courseId: string;
  status: Status;
  priority: 'normal' | 'high';
  appliedAt: string;
  deadline: string;
  externalSubmittedAt?: string;
  decidedAt?: string;
  depositPaidAt?: string;
  visaIssuedAt?: string;
  visaKind?: VisaKind;
  documents: DemoDocument[];
  requests: DocumentRequest[];
  events: CaseEvent[];
}

export interface Notice {
  id: string;
  role: Role;
  learnerId: string;
  applicationId: string;
  type: 'status' | 'document' | 'reminder' | 'placement';
  detail: string;
  at: string;
  read: boolean;
}

export interface State {
  learnerId: string;
  courses: Course[];
  learners: Learner[];
  applications: Application[];
  notices: Notice[];
  emailOptIn: boolean;
  lastReminderCheck: string;
}

export interface Attachment {
  kind: DocumentKind;
  name: string;
  size: number;
  requestId?: string;
}

export type CaseCommand =
  | { type: 'review' }
  | { type: 'request'; kind: DocumentKind; note: string }
  | { type: 'submit'; date: string }
  | { type: 'decision'; status: 'successful' | 'failed'; date: string }
  | { type: 'deposit'; date: string }
  | { type: 'visa'; kind: VisaKind; date: string }
  | { type: 'officer'; name: string }
  | { type: 'deadline'; date: string }
  | { type: 'attach'; attachment: Attachment };

export type Result = { ok: true } | { ok: false; message: string; messageAr: string };

export const LEVELS: Level[] = ['English language', 'Foundation', 'Undergraduate', 'Postgraduate', 'PhD'];
export const DOCUMENT_KINDS: DocumentKind[] = ['Passport', 'Transcript', 'CV', 'Personal statement', 'Test scores', 'Other'];
export const isPlacementConfirmed = (app: Application) => app.status === 'successful' && !!app.depositPaidAt && !!app.visaIssuedAt;
export const isMinor = (birthDate: string, now = new Date()) => {
  const birth = new Date(birthDate + 'T00:00:00');
  const adult = new Date(birth);
  adult.setFullYear(adult.getFullYear() + 18);
  return now < adult;
};

export function formatDate(value: string, locale: Locale, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', options).format(date);
}

const levelsAr: Record<Level, string> = {
  'English language': 'اللغة الإنجليزية',
  Foundation: 'السنة التأسيسية',
  Undergraduate: 'البكالوريوس',
  Postgraduate: 'الدراسات العليا',
  PhD: 'الدكتوراه',
};
const statuses: Record<Status, [string, string]> = {
  pending: ['Pending', 'قيد الانتظار'],
  processing: ['Processing', 'قيد المعالجة'],
  successful: ['Successful', 'ناجح'],
  failed: ['Failed', 'غير ناجح'],
};
const documentsAr: Record<DocumentKind, string> = {
  Passport: 'جواز السفر',
  Transcript: 'السجل الأكاديمي',
  CV: 'السيرة الذاتية',
  'Personal statement': 'البيان الشخصي',
  'Test scores': 'نتائج الاختبارات',
  Other: 'أخرى',
};
export const levelLabel = (value: Level, locale: Locale) => locale === 'ar' ? levelsAr[value] : value;
export const statusLabel = (value: Status, locale: Locale) => statuses[value][locale === 'ar' ? 1 : 0];
export const documentLabel = (value: DocumentKind, locale: Locale) => locale === 'ar' ? documentsAr[value] : value;
