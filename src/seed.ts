import type { Application, CaseEvent, Course, Learner, Level, Notice, State } from './types';

export function dayFrom(base: Date, days: number) {
  const value = new Date(base);
  value.setDate(value.getDate() + days);
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-');
}

const entries: [string, string, string, string, string, string, Level, string, string, number, string, string][] = [
  ['Northbridge University', 'جامعة نورثبريدج', 'BSc Computer Science', 'بكالوريوس علوم الحاسوب', 'United Kingdom', 'Manchester', 'Undergraduate', 'Computing', '3 years', 21500, 'Secondary school qualifications and proof of English proficiency.', 'شهادة الثانوية العامة وإثبات إتقان اللغة الإنجليزية.'],
  ['Westhaven University', 'جامعة ويستهافن', 'MSc Data Science', 'ماجستير علم البيانات', 'United Kingdom', 'Bristol', 'Postgraduate', 'Computing', '1 year', 24500, 'Relevant bachelor’s degree, academic transcript and personal statement.', 'درجة بكالوريوس ذات صلة وسجل أكاديمي وبيان شخصي.'],
  ['Cedar Language School', 'مدرسة سيدار للغات', 'Academic English', 'اللغة الإنجليزية الأكاديمية', 'United Kingdom', 'London', 'English language', 'Languages', '12 weeks', 3900, 'Placement test and an identification document.', 'اختبار تحديد المستوى ووثيقة هوية.'],
  ['Rivermere College', 'كلية ريفرمير', 'International Foundation', 'السنة التأسيسية الدولية', 'United Kingdom', 'Leeds', 'Foundation', 'General Studies', '1 year', 14800, 'Secondary school transcript and proof of English proficiency.', 'السجل الدراسي للمرحلة الثانوية وإثبات إتقان اللغة الإنجليزية.'],
  ['Harbourview University', 'جامعة هاربورفيو', 'PhD Education', 'دكتوراه في التربية', 'Ireland', 'Dublin', 'PhD', 'Education', '4 years', 18000, 'Master’s degree, research proposal and two academic references.', 'درجة ماجستير ومقترح بحث وتوصيتان أكاديميتان.'],
  ['Maple Coast University', 'جامعة مابل كوست', 'BA Business Management', 'بكالوريوس إدارة الأعمال', 'Canada', 'Toronto', 'Undergraduate', 'Business', '4 years', 26000, 'Secondary school qualifications and proof of English proficiency.', 'شهادة الثانوية العامة وإثبات إتقان اللغة الإنجليزية.'],
];

const courses: Course[] = entries.map(([university, universityAr, title, titleAr, country, city, level, subject, duration, fee, requirements, requirementsAr], position) => ({
  id: `CR-${position + 1}`, university, universityAr, title, titleAr, country, city, level, subject, duration, fee, currency: country === 'Ireland' ? 'EUR' : country === 'Canada' ? 'CAD' : 'GBP', requirements, requirementsAr,
}));

const learnerEntries: [string, string, string, string, Level, string, string][] = [
  ['Layla Hassan', 'layla.hassan@example.com', '2005-04-22', 'Jordanian', 'Undergraduate', 'Secondary school diploma, 91%. IELTS 6.5.', 'Sarah Mitchell'],
  ['Omar Khalid', 'omar.khalid@example.com', '2002-08-16', 'Saudi', 'Postgraduate', 'BSc Statistics, first class.', 'Sarah Mitchell'],
  ['Mariam Saleh', 'mariam.saleh@example.com', '2010-03-19', 'Emirati', 'Foundation', 'Secondary school predicted grades submitted.', 'Amina Rahman'],
  ['Yusuf Ahmed', 'yusuf.ahmed@example.com', '2004-10-02', 'Egyptian', 'Undergraduate', 'Secondary school diploma and IELTS 7.0.', 'Sarah Mitchell'],
  ['Noura Ali', 'noura.ali@example.com', '2000-01-30', 'Kuwaiti', 'PhD', 'MEd, educational leadership.', 'Sarah Mitchell'],
  ['Adam Mansour', 'adam.mansour@example.com', '2006-09-10', 'Moroccan', 'English language', 'English placement assessment available.', ''],
];

const learners: Learner[] = learnerEntries.map(([name, email, birthDate, nationality, level, achievements, officer], position) => ({
  id: `ST-${position + 1}`, name, email, birthDate, nationality, level, achievements, officer,
}));

export function createSeed(now = new Date()): State {
  const day = (days: number) => dayFrom(now, days);
  const event = (id: string, type: CaseEvent['type'], at: number, detail?: string): CaseEvent => ({ id, type, at: day(at), detail });
  const application = (index: number, learnerId: string, courseId: string, status: Application['status'], deadline: number, applied: number, overrides: Partial<Application> = {}): Application => ({
    id: `APP-${1042 - index}`, learnerId, courseId, status, deadline: day(deadline), appliedAt: day(applied), priority: 'normal', documents: [], requests: [], events: [event(`EV-${index}-1`, 'applied', applied)], ...overrides,
  });
  const applications = [
    application(0, 'ST-1', 'CR-1', 'processing', 5, -6, {
      priority: 'high',
      requests: [{ id: 'REQ-1', kind: 'Transcript', note: 'Please add the latest official record of your secondary school grades.', requestedAt: day(-1) }],
      documents: [{ id: 'DOC-1', kind: 'Passport', label: 'Passport', fileName: 'sample-passport.pdf', size: 248000, addedAt: day(-6) }],
      events: [event('EV-1', 'applied', -6), event('EV-2', 'review', -4), event('EV-3', 'request', -1, 'Transcript')],
    }),
    application(1, 'ST-2', 'CR-2', 'pending', 7, -2, { priority: 'high' }),
    application(2, 'ST-3', 'CR-4', 'processing', 12, -5, {
      events: [event('EV-4', 'applied', -5), event('EV-5', 'officer', -5, 'Amina Rahman'), event('EV-6', 'review', -3)],
    }),
    application(3, 'ST-4', 'CR-6', 'successful', -3, -22, {
      externalSubmittedAt: day(-15), decidedAt: day(-6), depositPaidAt: day(-4), visaKind: 'School visa invitation', visaIssuedAt: day(-2),
      events: [event('EV-7', 'applied', -22), event('EV-8', 'submitted', -15), event('EV-9', 'successful', -6), event('EV-10', 'deposit', -4), event('EV-11', 'visa', -2, 'School visa invitation')],
    }),
    application(4, 'ST-5', 'CR-5', 'successful', 20, -15, {
      externalSubmittedAt: day(-8), decidedAt: day(-1), depositPaidAt: day(0),
      events: [event('EV-12', 'applied', -15), event('EV-13', 'submitted', -8), event('EV-14', 'successful', -1), event('EV-15', 'deposit', 0)],
    }),
  ];
  const notices: Notice[] = [
    { id: 'NOTE-1', role: 'student', learnerId: 'ST-1', applicationId: 'APP-1042', type: 'document', detail: 'Transcript', at: day(-1), read: false },
    { id: 'NOTE-2', role: 'staff', learnerId: 'ST-1', applicationId: 'APP-1042', type: 'status', detail: 'applied', at: day(-6), read: true },
    { id: 'NOTE-3', role: 'staff', learnerId: 'ST-2', applicationId: 'APP-1041', type: 'status', detail: 'applied', at: day(-2), read: false },
  ];
  return { learnerId: 'ST-1', courses, learners, applications, notices, emailOptIn: true, lastReminderCheck: day(0) };
}
