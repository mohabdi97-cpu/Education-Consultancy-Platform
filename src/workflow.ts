import { createSeed, dayFrom } from './seed';
import { DOCUMENT_KINDS, LEVELS, isMinor, isPlacementConfirmed } from './types';
import type { Application, CaseCommand, CaseEvent, Course, DemoDocument, Learner, Notice, Result, State } from './types';

const storageKey = 'bridgeway-demo-v1';
const ok: Result = { ok: true };
const error = (message: string, messageAr: string): Result => ({ ok: false, message, messageAr });
type Change = [State, Result];

function id(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function aheadOfToday(value: string) {
  return value > dayFrom(new Date(), 0);
}

function normalize<T extends object>(input: T): T {
  return Object.fromEntries(Object.entries(input).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])) as T;
}

export function openApplications(state: State) {
  return state.applications.filter(app => app.status === 'pending' || app.status === 'processing');
}

export function refreshReminders(state: State, now = new Date()) {
  const today = dayFrom(now, 0);
  const cutoff = dayFrom(now, 7);
  const notices = [...state.notices];
  for (const app of openApplications(state)) {
    if (app.externalSubmittedAt || app.deadline < today || app.deadline > cutoff) continue;
    for (const role of ['staff', 'student'] as const) {
      const reminderId = `reminder:${app.id}:${app.deadline}:${role}`;
      if (!notices.some(notice => notice.id === reminderId)) {
        notices.push({ id: reminderId, role, learnerId: app.learnerId, applicationId: app.id, type: 'reminder', detail: app.deadline, at: today, read: false });
      }
    }
  }
  return { ...state, notices, lastReminderCheck: today };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const stored = JSON.parse(raw) as State;
      if (typeof stored.learnerId === 'string' && Array.isArray(stored.courses) && Array.isArray(stored.learners) && Array.isArray(stored.applications) && Array.isArray(stored.notices)) {
        return refreshReminders(stored);
      }
    }
  } catch {
    return refreshReminders(createSeed());
  }
  return refreshReminders(createSeed());
}

export function saveState(state: State) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    return false;
  }
  return true;
}

export function addLearner(state: State, input: Omit<Learner, 'id'>): Change {
  const learner = normalize(input);
  if (!learner.name || !learner.nationality || !learner.achievements || !LEVELS.includes(learner.level)) {
    return [state, error('Add the student name, nationality, study level and academic achievements.', 'أضف اسم الطالب والجنسية والمستوى الدراسي والإنجازات الأكاديمية.')];
  }
  if (!/^\S+@\S+\.\S+$/.test(learner.email) || !validDate(learner.birthDate) || aheadOfToday(learner.birthDate)) {
    return [state, error('Enter a valid email address and date of birth.', 'أدخل بريداً إلكترونياً وتاريخ ميلاد صحيحين.')];
  }
  if (state.learners.some(item => item.email.toLowerCase() === learner.email.toLowerCase())) {
    return [state, error('A student already uses this email address.', 'هذا البريد الإلكتروني مسجل لطالب آخر.')];
  }
  if (isMinor(learner.birthDate) && !learner.officer) {
    return [state, error('Assign a qualified officer for a student under 18.', 'عيّن مسؤولاً مؤهلاً للطلاب دون 18 عاماً.')];
  }
  return [{ ...state, learners: [...state.learners, { id: id('ST'), ...learner }] }, ok];
}

export function addCourse(state: State, input: Omit<Course, 'id'>): Change {
  const course = normalize(input);
  if (!course.title || !course.university || !course.country || !course.city || !course.subject || !course.duration || !course.requirements || !LEVELS.includes(course.level)) {
    return [state, error('Enter the course, university, location, level, duration and requirements.', 'أدخل بيانات البرنامج والمؤسسة والموقع والمستوى والمدة والمتطلبات.')];
  }
  if (!Number.isFinite(course.fee) || course.fee < 0 || !/^[A-Z]{3}$/.test(course.currency)) {
    return [state, error('Enter a valid tuition fee and currency.', 'أدخل الرسوم الدراسية والعملة بشكل صحيح.')];
  }
  const duplicate = state.courses.some(item => item.title.toLowerCase() === course.title.toLowerCase() && item.university.toLowerCase() === course.university.toLowerCase());
  if (duplicate) return [state, error('This course already appears under this university.', 'هذا البرنامج مدرج بالفعل تحت هذه المؤسسة.')];
  return [{ ...state, courses: [...state.courses, { id: id('CR'), ...course }] }, ok];
}

function makeNotice(app: Application, type: Notice['type'], detail: string, role: Notice['role']): Notice {
  return { id: id('NOTE'), role, learnerId: app.learnerId, applicationId: app.id, type, detail, at: new Date().toISOString(), read: false };
}

export function createApplication(state: State, learnerId: string, courseId: string): Change {
  const learner = state.learners.find(item => item.id === learnerId);
  if (!learner || !state.courses.some(course => course.id === courseId)) {
    return [state, error('Select an existing student and course.', 'اختر طالباً وبرنامجاً من السجلات الموجودة.')];
  }
  if (state.applications.some(app => app.learnerId === learnerId && app.courseId === courseId)) {
    return [state, error('An application already exists for this student and course.', 'يوجد طلب بالفعل لهذا الطالب والبرنامج.')];
  }
  if (isMinor(learner.birthDate) && !learner.officer) {
    return [state, error('Assign a qualified officer before creating this application.', 'عيّن مسؤولاً مؤهلاً قبل إنشاء هذا الطلب.')];
  }
  const now = new Date();
  const app: Application = {
    id: id('APP'), learnerId, courseId, status: 'pending', priority: 'normal', appliedAt: now.toISOString(),
    deadline: dayFrom(now, 21), documents: [], requests: [], events: [{ id: id('EV'), type: 'applied', at: now.toISOString() }],
  };
  return [{ ...state, applications: [app, ...state.applications], notices: [makeNotice(app, 'status', 'applied', 'staff'), ...state.notices] }, ok];
}

export function updateCase(state: State, appId: string, command: CaseCommand): Change {
  const current = state.applications.find(app => app.id === appId);
  const learner = state.learners.find(item => item.id === current?.learnerId);
  if (!current || !learner) return [state, error('This application could not be found.', 'تعذر العثور على هذا الطلب.')];

  const app = { ...current };
  const notices = [...state.notices];
  let learners = state.learners;
  let type: CaseEvent['type'];
  let detail: string | undefined;
  const at = new Date().toISOString();
  const isOpen = app.status === 'pending' || app.status === 'processing';
  const invalidDate = error('Enter a valid date up to today.', 'أدخل تاريخاً صحيحاً حتى تاريخ اليوم.');
  const unavailable = error('This action is unavailable at the current stage.', 'هذا الإجراء غير متاح في المرحلة الحالية.');

  switch (command.type) {
    case 'review':
      if (app.status !== 'pending') return [state, unavailable];
      app.status = 'processing';
      type = 'review';
      notices.unshift(makeNotice(app, 'status', 'processing', 'student'));
      break;
    case 'request': {
      if (!isOpen || !DOCUMENT_KINDS.includes(command.kind)) return [state, unavailable];
      if (app.requests.some(request => request.kind === command.kind && !request.documentId)) {
        return [state, error('There is already an open request for this document.', 'يوجد طلب مفتوح لهذه الوثيقة بالفعل.')];
      }
      type = 'request';
      detail = command.kind;
      app.requests = [...app.requests, { id: id('REQ'), kind: command.kind, note: command.note.trim(), requestedAt: at }];
      notices.unshift(makeNotice(app, 'document', command.kind, 'student'));
      break;
    }
    case 'attach': {
      const file = command.attachment;
      if (!isOpen || !DOCUMENT_KINDS.includes(file.kind)) return [state, unavailable];
      if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || !Number.isFinite(file.size) || file.size < 0 || file.size > 10_000_000) {
        return [state, error('Choose a PDF, JPG or PNG file up to 10 MB.', 'اختر ملف PDF أو JPG أو PNG بحجم لا يتجاوز 10 ميغابايت.')];
      }
      const request = file.requestId ? app.requests.find(item => item.id === file.requestId) : undefined;
      if (file.requestId && (!request || request.documentId || request.kind !== file.kind)) {
        return [state, error('This document request is no longer open.', 'طلب الوثيقة هذا لم يعد مفتوحاً.')];
      }
      const document: DemoDocument = { id: id('DOC'), kind: file.kind, label: file.kind, fileName: file.name.trim(), size: file.size, addedAt: at };
      app.documents = [...app.documents, document];
      if (request) app.requests = app.requests.map(item => item.id === request.id ? { ...item, documentId: document.id } : item);
      type = 'document';
      detail = file.kind;
      notices.unshift(makeNotice(app, 'document', file.kind, 'staff'));
      break;
    }
    case 'submit':
      if (app.status !== 'processing' || app.externalSubmittedAt) return [state, unavailable];
      if (app.requests.some(request => !request.documentId)) {
        return [state, error('Resolve open document requests before recording submission.', 'أكمل طلبات الوثائق المفتوحة قبل تسجيل الإرسال.')];
      }
      if (!validDate(command.date) || aheadOfToday(command.date) || command.date < app.appliedAt.slice(0, 10)) return [state, invalidDate];
      app.externalSubmittedAt = command.date;
      type = 'submitted';
      notices.unshift(makeNotice(app, 'status', 'submitted', 'student'));
      break;
    case 'decision':
      if (app.status !== 'processing' || !app.externalSubmittedAt) return [state, unavailable];
      if (!validDate(command.date) || aheadOfToday(command.date) || command.date < app.externalSubmittedAt) return [state, invalidDate];
      app.status = command.status;
      app.decidedAt = command.date;
      type = command.status;
      notices.unshift(makeNotice(app, 'status', command.status, 'student'));
      break;
    case 'deposit':
      if (app.status !== 'successful') return [state, unavailable];
      if (!validDate(command.date) || aheadOfToday(command.date)) return [state, invalidDate];
      app.depositPaidAt = command.date;
      type = 'deposit';
      break;
    case 'visa':
      if (app.status !== 'successful') return [state, unavailable];
      if (!validDate(command.date) || aheadOfToday(command.date)) return [state, invalidDate];
      app.visaIssuedAt = command.date;
      app.visaKind = command.kind;
      type = 'visa';
      detail = command.kind;
      break;
    case 'officer':
      if (!command.name.trim()) return [state, error('Enter the assigned officer’s name.', 'أدخل اسم المسؤول المعيّن.')];
      detail = command.name.trim();
      learners = state.learners.map(item => item.id === learner.id ? { ...item, officer: detail! } : item);
      type = 'officer';
      break;
    case 'deadline':
      if (!isOpen || app.externalSubmittedAt) return [state, unavailable];
      if (!validDate(command.date) || command.date < app.appliedAt.slice(0, 10)) return [state, error('Enter a deadline on or after the application date.', 'أدخل موعداً في تاريخ الطلب أو بعده.')];
      if (command.date === app.deadline) return [state, ok];
      app.deadline = command.date;
      type = 'deadline';
      detail = command.date;
      break;
  }

  if (isPlacementConfirmed(app) && !isPlacementConfirmed(current)) {
    notices.unshift(makeNotice(app, 'placement', 'confirmed', 'student'), makeNotice(app, 'placement', 'confirmed', 'staff'));
  }
  app.events = [...app.events, { id: id('EV'), type, at, detail }];
  const currentNotices = command.type === 'deadline'
    ? notices.filter(notice => notice.type !== 'reminder' || notice.applicationId !== appId)
    : notices;
  const updated = { ...state, learners, applications: state.applications.map(item => item.id === appId ? app : item), notices: currentNotices };
  return [refreshReminders(updated), ok];
}
