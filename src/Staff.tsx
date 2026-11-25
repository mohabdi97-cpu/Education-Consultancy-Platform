import { useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  Avatar, Badge, Banner, Button, Card, DateInput, Dialog, DialogHeader,
  EmptyState, FileInput, Heading, Icon, Selector, Table, Text, TextArea, TextInput,
} from '@astryxdesign/core';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import type { BadgeVariant, TableColumn } from '@astryxdesign/core';
import {
  CalendarClock, CircleCheck, ClipboardList, FileText,
  Flag, GraduationCap, Plus, Route, ShieldCheck, Users,
} from 'lucide-react';
import {
  DOCUMENT_KINDS, LEVELS, documentLabel, formatDate, isMinor,
  isPlacementConfirmed, levelLabel, statusLabel,
} from './types';
import type {
  Application, CaseCommand, CaseEvent, Course, DocumentKind, Learner, Level,
  Locale, Result, State, Status, VisaKind,
} from './types';
import './staff.css';

type StaffProps = {
  state: State;
  locale: Locale;
  onCommand: (appId: string, command: CaseCommand) => Result;
  onCreateApplication: (learnerId: string, courseId: string) => Result;
  initialApplicationId?: string;
};

type StudentsProps = {
  state: State;
  locale: Locale;
  onAddLearner: (learner: Omit<Learner, 'id'>) => Result;
};

type CaseAction = 'request' | 'attach' | 'submit' | 'decision' | 'deposit' | 'visa' | 'officer' | 'deadline';
type TextPair = readonly [string, string];
type OpenAction = (action: CaseAction) => void;

const labels = {
  staffTitle: ['Applications', 'الطلبات'],
  staffSubtitle: ['Manage applications, review documents and track each placement.', 'أدر الطلبات وراجع المستندات وتابع قبول الطلاب.'],
  queue: ['Application queue', 'قائمة الطلبات'],
  newApplication: ['New application', 'طلب جديد'],
  newApplicationHelp: ['Create an application on behalf of a student in the register.', 'أنشئ طلباً بالنيابة عن طالب مسجّل.'],
  chooseStudent: ['Select a student', 'اختر طالباً'],
  chooseCourse: ['Select a programme', 'اختر برنامجاً'],
  search: ['Search applications', 'البحث في الطلبات'],
  searchHint: ['Student, course or reference', 'الطالب أو البرنامج أو الرقم المرجعي'],
  filter: ['Application status', 'حالة الطلب'],
  filterAll: ['All statuses', 'جميع الحالات'],
  noMatches: ['No matching applications', 'لا توجد طلبات مطابقة'],
  noMatchesHelp: ['Try another search or status.', 'جرّب عبارة بحث أو حالة أخرى.'],
  noCase: ['No application selected', 'لم يتم اختيار طلب'],
  highPriority: ['High priority', 'أولوية عالية'],
  deadline: ['Deadline', 'الموعد النهائي'],
  reminder: ['Seven-day reminder', 'التذكير قبل سبعة أيام'],
  received: ['Received', 'تم الاستلام'],
  requested: ['Requested', 'تم الطلب'],
  documents: ['Documents', 'المستندات'],
  documentsSubtitle: ['Uploaded files and outstanding requests.', 'الملفات المرفوعة والطلبات القائمة.'],
  academicRecord: ['Academic record', 'السجل الدراسي'],
  noDocuments: ['No documents yet.', 'لا توجد مستندات حتى الآن.'],
  noRequests: ['No document requests.', 'لا توجد طلبات مستندات.'],
  documentRequests: ['Document requests', 'طلبات المستندات'],
  documentsOnFile: ['Files on record', 'الملفات المسجّلة'],
  course: ['Programme', 'البرنامج'],
  applicant: ['Applicant', 'مقدم الطلب'],
  applicationRoute: ['Application workflow', 'سير الطلب'],
  applicationRouteHelp: ['Record the handoff to the university and its decision.', 'سجّل إرسال الطلب إلى الجامعة وقرارها.'],
  review: ['Start review', 'بدء المراجعة'],
  reviewTitle: ['Application review', 'مراجعة الطلب'],
  reviewHelp: ['Review the student record and supporting evidence.', 'راجع سجل الطالب والمستندات الداعمة.'],
  externalSubmit: ['Record submission', 'تسجيل الإرسال'],
  externalTitle: ['University submission', 'الإرسال إلى الجامعة'],
  externalHelp: ['Submit through the university portal and record the date here.', 'أرسل الطلب عبر بوابة الجامعة وسجّل التاريخ هنا.'],
  decision: ['Record decision', 'تسجيل القرار'],
  decisionTitle: ['University decision', 'قرار الجامعة'],
  decisionHelp: ['Record the outcome once the university responds.', 'سجّل النتيجة بعد تلقي رد الجامعة.'],
  placement: ['Placement confirmation', 'تأكيد القبول'],
  placementHelp: ['A successful application, initial deposit and visa evidence are required.', 'يتطلب التأكيد نجاح الطلب وسداد الدفعة الأولى وإصدار مستند التأشيرة.'],
  placementDone: ['Confirmed', 'مؤكد'],
  placementPending: ['Awaiting conditions', 'بانتظار استيفاء الشروط'],
  successful: ['Successful application', 'طلب ناجح'],
  deposit: ['Initial deposit paid', 'سُدّدت الدفعة الأولى'],
  recordDeposit: ['Record deposit', 'تسجيل الدفعة'],
  visa: ['CAS or visa invitation issued', 'صَدَر خطاب CAS أو دعوة التأشيرة'],
  recordVisa: ['Record visa evidence', 'تسجيل مستند التأشيرة'],
  actionPending: ['Pending', 'قيد الانتظار'],
  minor: ['Under 18', 'دون 18 عاماً'],
  minorTitle: ['Qualified officer handling', 'إشراف مسؤول مؤهل'],
  minorHelp: ['This applicant is under 18 and needs an assigned qualified officer.', 'مقدم الطلب دون 18 عاماً ويحتاج إلى مسؤول مؤهل.'],
  officerHelp: ['Qualified officer assigned', 'تم تعيين مسؤول مؤهل'],
  officer: ['Qualified officer', 'المسؤول المؤهل'],
  officerAssign: ['Assign officer', 'تعيين مسؤول'],
  officerChange: ['Change officer', 'تغيير المسؤول'],
  activity: ['Activity', 'النشاط'],
  date: ['Date', 'التاريخ'],
  record: ['Save record', 'حفظ السجل'],
  cancel: ['Cancel', 'إلغاء'],
  changeDeadline: ['Change deadline', 'تغيير الموعد'],
  request: ['Request document', 'طلب مستند'],
  attach: ['Add document', 'إضافة مستند'],
  demoAttachment: ['Use a placeholder PDF, JPG or PNG. The demo records the file name and size only.', 'استخدم ملفاً تجريبياً بصيغة PDF أو JPG أو PNG. تسجّل النسخة التجريبية اسم الملف وحجمه فقط.'],
  docType: ['Document type', 'نوع المستند'],
  docNote: ['Instructions for the student', 'تعليمات للطالب'],
  docNoteHint: ['For example, upload the latest academic transcript.', 'مثال: ارفع أحدث كشف درجات.'],
  decisionField: ['Decision', 'القرار'],
  offered: ['Successful / offer issued', 'ناجح / صَدَر العرض'],
  rejected: ['Failed / unsuccessful', 'غير ناجح'],
  visaType: ['Visa evidence type', 'نوع مستند التأشيرة'],
  schoolInvitation: ['School visa invitation', 'دعوة تأشيرة من المؤسسة التعليمية'],
  requiredDate: ['Choose a valid date.', 'اختر تاريخاً صالحاً.'],
  failedSave: ['Could not save the change', 'تعذّر حفظ التغيير'],
  studentsTitle: ['Student register', 'سجل الطلاب'],
  studentsSubtitle: ['Add student profiles and keep academic details together.', 'أضف ملفات الطلاب واحتفظ ببياناتهم الأكاديمية في مكان واحد.'],
  addStudent: ['Add student', 'إضافة طالب'],
  fictional: ['Use fictional student information for this demo.', 'استخدم بيانات طلاب وهمية في هذه النسخة التجريبية.'],
  searchStudents: ['Search students', 'البحث عن الطلاب'],
  searchStudentsHint: ['Name, email or nationality', 'الاسم أو البريد الإلكتروني أو الجنسية'],
  noStudents: ['No matching students', 'لا يوجد طلاب مطابقون'],
  fullName: ['Full name', 'الاسم الكامل'],
  email: ['Email', 'البريد الإلكتروني'],
  dateOfBirth: ['Date of birth', 'تاريخ الميلاد'],
  nationality: ['Nationality', 'الجنسية'],
  studyLevel: ['Study level', 'المستوى الدراسي'],
  achievements: ['Academic achievements', 'الإنجازات الأكاديمية'],
  achievementsHint: ['Qualifications, grades and relevant study history.', 'المؤهلات والدرجات والسجل الدراسي ذي الصلة.'],
  handling: ['Case handling', 'متابعة الحالة'],
  standard: ['Standard', 'اعتيادي'],
  noOfficer: ['Officer required', 'يلزم تعيين مسؤول'],
  added: ['Student added to the register.', 'تمت إضافة الطالب إلى السجل.'],
  missingStudent: ['Enter the student’s name, email, nationality and date of birth.', 'أدخل اسم الطالب وبريده الإلكتروني وجنسيته وتاريخ ميلاده.'],
  invalidEmail: ['Enter a valid email address.', 'أدخل بريداً إلكترونياً صالحاً.'],
} as const satisfies Record<string, TextPair>;

const byLocale = (pair: TextPair, locale: Locale) => pair[locale === 'ar' ? 1 : 0];
const copy = (locale: Locale) => (key: keyof typeof labels) => byLocale(labels[key], locale);
const statusColors: Record<Status, BadgeVariant> = {
  pending: 'warning', processing: 'info', successful: 'success', failed: 'error',
};
const allStatuses: Status[] = ['pending', 'processing', 'successful', 'failed'];

const eventLabels: Record<CaseEvent['type'], TextPair> = {
  applied: ['Application created', 'أُنشئ الطلب'],
  review: ['Review started', 'بدأت المراجعة'],
  request: ['Document requested', 'طُلب مستند'],
  document: ['Document received', 'تم استلام مستند'],
  submitted: ['Submitted to university', 'أُرسل الطلب إلى الجامعة'],
  successful: ['Successful decision recorded', 'سُجّل قرار ناجح'],
  failed: ['Unsuccessful decision recorded', 'سُجّل قرار غير ناجح'],
  deposit: ['Initial deposit recorded', 'سُجّلت الدفعة الأولى'],
  visa: ['Visa evidence recorded', 'سُجّل مستند التأشيرة'],
  officer: ['Qualified officer assigned', 'عُيّن مسؤول مؤهل'],
  deadline: ['Application deadline updated', 'حُدّث الموعد النهائي'],
};

function currentDate() {
  return new Date().toISOString().slice(0, 10) as ISODateString;
}

function reminderDate(deadline: string) {
  const reminder = new Date(deadline + 'T12:00:00Z');
  if (Number.isNaN(reminder.valueOf())) return '';
  reminder.setUTCDate(reminder.getUTCDate() - 7);
  return reminder.toISOString().slice(0, 10);
}

function deadlineOrder(a: Application, b: Application) {
  const active = (app: Application) => app.status === 'pending' || app.status === 'processing';
  return Number(active(b)) - Number(active(a))
    || Number(b.priority === 'high') - Number(a.priority === 'high')
    || a.deadline.localeCompare(b.deadline);
}

function courseName(course: Course, locale: Locale) {
  return locale === 'ar' ? course.titleAr || course.title : course.title;
}

function universityName(course: Course, locale: Locale) {
  return locale === 'ar' ? course.universityAr || course.university : course.university;
}

function CaseStatus({ status, locale }: { status: Status; locale: Locale }) {
  return <Badge label={statusLabel(status, locale)} variant={statusColors[status]} />;
}

function SectionTitle({ title, description, icon, action }: {
  title: string; description?: string; icon: ReactNode; action?: ReactNode;
}) {
  return <div className="staff-section-heading">
    <span className="staff-section-icon">{icon}</span>
    <div className="staff-section-copy">
      <Text as="h3" className="staff-section-title" weight="semibold">{title}</Text>
      {description && <Text as="p" type="supporting" className="staff-section-note">{description}</Text>}
    </div>
    {action}
  </div>;
}

export function Staff({ state, locale, onCommand, onCreateApplication, initialApplicationId }: StaffProps) {
  const t = copy(locale);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(initialApplicationId ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState<{ learnerId: string; courseId: string } | null>(null);
  const queue = useMemo(() => state.applications
    .filter((app) => filter === 'all' || app.status === filter)
    .map((app) => ({
      app,
      learner: state.learners.find((learner) => learner.id === app.learnerId),
      course: state.courses.find((course) => course.id === app.courseId),
    }))
    .filter((entry): entry is {app: Application; learner: Learner; course: Course} =>
      !!entry.learner && !!entry.course)
    .filter(({ app, learner, course }) => [
      app.id, learner.name, course.title, course.titleAr, course.university, course.universityAr,
    ].some((value) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
    .sort((a, b) => deadlineOrder(a.app, b.app)), [state, filter, query]);
  const selected = queue.find(({ app }) => app.id === selectedId)
    ?? queue.find(({ app }) => app.learnerId === created?.learnerId && app.courseId === created.courseId)
    ?? queue[0];

  return <div className="page-content staff-page">
    <header className="page-heading">
      <div>
        <Text as="h1" type="display-2" className="page-title">{t('staffTitle')}</Text>
        <Text as="p" type="supporting" className="page-subtitle">{t('staffSubtitle')}</Text>
      </div>
      <Button label={t('newApplication')} variant="primary" icon={<Icon icon={Plus} />}
        isDisabled={!state.courses.length || !state.learners.length} onClick={() => setCreateOpen(true)} />
    </header>
    <div className="staff-workspace">
      <Card className="staff-queue" padding={0}>
        <div className="staff-queue-header">
          <div className="staff-queue-title">
            <Text as="h2" weight="semibold">{t('queue')}</Text>
            <Badge label={new Intl.NumberFormat(locale).format(queue.length)} />
          </div>
          <TextInput label={t('search')} isLabelHidden type="search" value={query}
            startIcon="search" onChange={setQuery} placeholder={t('searchHint')} width="100%" />
          <Selector label={t('filter')} isLabelHidden width="100%" value={filter} onChange={setFilter}
            options={[{ value: 'all', label: t('filterAll') },
              ...allStatuses.map((status) => ({ value: status, label: statusLabel(status, locale) }))]} />
        </div>
        {queue.length ? <ul className="staff-queue-list">
          {queue.map(({ app, learner, course }) => <li key={app.id}>
            <Button label={learner.name} variant="ghost" width="100%" className="staff-queue-row"
              aria-current={selected?.app.id === app.id ? 'true' : undefined}
              onClick={() => setSelectedId(app.id)}>
              <span className="staff-queue-row-content">
                <span className="staff-queue-person">
                  <Avatar name={learner.name} size={36} tooltip={false} />
                  <span className="staff-queue-name">
                    <Text weight="semibold" display="block">{learner.name}</Text>
                    <Text type="supporting" maxLines={1} display="block">{courseName(course, locale)}</Text>
                  </span>
                </span>
                <span className="staff-queue-meta">
                  <CaseStatus status={app.status} locale={locale} />
                  <span className="staff-queue-date">
                    {app.priority === 'high' && <Icon icon={Flag} size="xsm" color="warning" label={t('highPriority')} />}
                    <Text type="supporting">{formatDate(app.deadline, locale, { day: 'numeric', month: 'short' })}</Text>
                  </span>
                </span>
              </span>
            </Button>
          </li>)}
        </ul> : <EmptyState title={t('noMatches')} description={t('noMatchesHelp')} isCompact
          icon={<Icon icon={ClipboardList} />} />}
      </Card>
      {selected
        ? <CaseDetail key={selected.app.id} {...selected} locale={locale} onCommand={(appId, command) => {
          setSelectedId(appId);
          return onCommand(appId, command);
        }} />
        : <Card className="staff-case-empty"><EmptyState title={t('noCase')} icon={<Icon icon={ClipboardList} />} /></Card>}
    </div>
    {createOpen && <CreateApplicationDialog state={state} locale={locale} submit={onCreateApplication}
      close={() => setCreateOpen(false)} done={(learnerId, courseId) => {
        setCreated({ learnerId, courseId });
        setSelectedId('');
        setFilter('all');
        setQuery('');
        setCreateOpen(false);
      }} />}
  </div>;
}

function CreateApplicationDialog({ state, locale, submit, close, done }: {
  state: State; locale: Locale; submit: StaffProps['onCreateApplication'];
  close: () => void; done: (learnerId: string, courseId: string) => void;
}) {
  const t = copy(locale);
  const [learnerId, setLearnerId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [error, setError] = useState('');
  const onOpenChange = (open: boolean) => { if (!open) close(); };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!learnerId || !courseId) return;
    const result = submit(learnerId, courseId);
    if (result.ok) done(learnerId, courseId);
    else setError(localizedError(result, locale));
  }

  return <Dialog isOpen onOpenChange={onOpenChange} purpose="form" width={500}>
    <DialogHeader title={t('newApplication')} subtitle={t('newApplicationHelp')} onOpenChange={onOpenChange} />
    <form className="staff-dialog-form" onSubmit={handleSubmit}>
      <Selector label={t('applicant')} placeholder={t('chooseStudent')} width="100%" value={learnerId || undefined}
        onChange={setLearnerId} options={state.learners.map((learner) => ({ value: learner.id, label: learner.name }))} />
      <Selector label={t('course')} placeholder={t('chooseCourse')} width="100%" value={courseId || undefined}
        onChange={setCourseId} options={state.courses.map((course) => ({
          value: course.id, label: courseName(course, locale), description: universityName(course, locale),
        }))} />
      {error && <Banner status="error" title={t('failedSave')} description={error} />}
      <div className="staff-dialog-actions">
        <Button label={t('cancel')} variant="ghost" onClick={close} />
        <Button label={t('newApplication')} variant="primary" type="submit" isDisabled={!learnerId || !courseId} />
      </div>
    </form>
  </Dialog>;
}

function CaseDetail({ app, learner, course, locale, onCommand }: {
  app: Application; learner: Learner; course: Course; locale: Locale; onCommand: StaffProps['onCommand'];
}) {
  const t = copy(locale);
  const [action, setAction] = useState<CaseAction | null>(null);
  const [reviewError, setReviewError] = useState('');
  const minor = isMinor(learner.birthDate);
  const canProgress = !minor || !!learner.officer;
  const canChangeDeadline = !app.externalSubmittedAt && (app.status === 'pending' || app.status === 'processing');
  const date = (item: string | undefined) => item ? formatDate(item, locale) : '—';
  const confirmed = isPlacementConfirmed(app);
  const run = (command: CaseCommand) => onCommand(app.id, command);
  const review = () => {
    const result = run({ type: 'review' });
    setReviewError(result.ok ? '' : localizedError(result, locale));
  };

  return <article className="staff-case">
    <Card className="staff-case-header" padding={5}>
      <div className="staff-case-identity">
        <Avatar name={learner.name} size={48} tooltip={false} />
        <div className="staff-case-identity-copy">
          <Text as="p" type="supporting" className="staff-case-reference"><bdi>{app.id}</bdi></Text>
          <Text as="h2" weight="semibold" className="staff-case-name">{learner.name}</Text>
          <Text as="p" type="supporting" className="staff-case-course">{courseName(course, locale)} · {universityName(course, locale)}</Text>
        </div>
        <div className="staff-case-badges">
          <CaseStatus status={app.status} locale={locale} />
          {minor && <Badge variant="warning" label={t('minor')} />}
        </div>
      </div>
      <div className="staff-case-facts">
        <div><Text type="supporting">{t('deadline')}</Text><Text weight="medium"><bdi>{date(app.deadline)}</bdi></Text></div>
        {canChangeDeadline && <>
          <div><Text type="supporting">{t('reminder')}</Text><Text weight="medium"><bdi>{date(reminderDate(app.deadline))}</bdi></Text></div>
          <Button label={t('changeDeadline')} variant="ghost" size="sm"
            icon={<Icon icon="calendar" />} onClick={() => setAction('deadline')} />
        </>}
      </div>
    </Card>
    {minor && <Banner status={learner.officer ? 'info' : 'warning'} title={t('minorTitle')}
      description={learner.officer ? t('officerHelp') + ' · ' + learner.officer : t('minorHelp')}
      endContent={<Button variant="secondary" size="sm" label={learner.officer ? t('officerChange') : t('officerAssign')}
        onClick={() => { setReviewError(''); setAction('officer'); }} />}
    />}
    {reviewError && <Banner status="error" title={t('failedSave')} description={reviewError} />}
    <Card className="staff-content-card" padding={4}>
      <SectionTitle title={t('applicationRoute')} description={t('applicationRouteHelp')} icon={<Icon icon={Route} />} />
      <div className="staff-workflow">
        <WorkflowStep status={app.status === 'pending' ? 'current' : 'complete'} title={t('reviewTitle')}
          description={app.status === 'pending' ? t('reviewHelp') : date(app.events.find((event) => event.type === 'review')?.at ?? app.appliedAt)}
          action={app.status === 'pending' &&
            <Button label={t('review')} variant="primary" size="sm" onClick={review} isDisabled={!canProgress} />} />
        <WorkflowStep status={app.externalSubmittedAt ? 'complete' : app.status === 'processing' ? 'current' : 'future'}
          title={t('externalTitle')} description={app.externalSubmittedAt ? date(app.externalSubmittedAt) : t('externalHelp')}
          action={!app.externalSubmittedAt && app.status === 'processing' &&
            <Button label={t('externalSubmit')} size="sm" onClick={() => setAction('submit')} isDisabled={!canProgress} />} />
        <WorkflowStep status={app.decidedAt ? 'complete' : app.externalSubmittedAt ? 'current' : 'future'}
          title={t('decisionTitle')} description={app.decidedAt ? date(app.decidedAt) : t('decisionHelp')}
          action={app.externalSubmittedAt && !app.decidedAt &&
            <Button label={t('decision')} size="sm" onClick={() => setAction('decision')} isDisabled={!canProgress} />} />
      </div>
    </Card>
    <div className="staff-case-grid">
      <DocumentPanel app={app} learner={learner} locale={locale} open={setAction} canProgress={canProgress} />
      <Card className="staff-content-card" padding={4}>
        <SectionTitle title={t('placement')} icon={<Icon icon={GraduationCap} />}
          action={<Badge label={confirmed ? t('placementDone') : t('placementPending')} variant={confirmed ? 'success' : 'neutral'} />} />
        <Text as="p" type="supporting" className="staff-placement-note">{t('placementHelp')}</Text>
        <div className="staff-conditions">
          <PlacementStep done={app.status === 'successful'} title={t('successful')}
            detail={app.status === 'successful' ? date(app.decidedAt) : t('actionPending')} />
          <PlacementStep done={!!app.depositPaidAt} title={t('deposit')}
            detail={app.depositPaidAt ? date(app.depositPaidAt) : t('actionPending')}
            action={!app.depositPaidAt && app.status === 'successful' &&
              <Button label={t('recordDeposit')} size="sm" variant="secondary" onClick={() => setAction('deposit')} />} />
          <PlacementStep done={!!app.visaIssuedAt} title={t('visa')}
            detail={app.visaIssuedAt ? visaName(app.visaKind, locale) + ' · ' + date(app.visaIssuedAt) : t('actionPending')}
            action={!app.visaIssuedAt && app.status === 'successful' &&
              <Button label={t('recordVisa')} size="sm" variant="secondary" onClick={() => setAction('visa')} />} />
        </div>
      </Card>
    </div>
    {app.events.length > 0 && <Card className="staff-content-card" padding={4}>
      <SectionTitle title={t('activity')} icon={<Icon icon={CalendarClock} />} />
      <ol className="staff-activity">
        {[...app.events].reverse().map((event) => <li key={event.id}>
          <span className="staff-activity-dot" aria-hidden="true" />
          <Text>{byLocale(eventLabels[event.type], locale)}</Text>
          <Text type="supporting"><bdi>{date(event.at)}</bdi></Text>
        </li>)}
      </ol>
    </Card>}
    {action && <CaseActionDialog key={action} action={action} app={app} learner={learner} locale={locale}
      close={() => setAction(null)} submit={run} />}
  </article>;
}

function WorkflowStep({ status, title, description, action }: {
  status: 'complete' | 'current' | 'future'; title: string; description: string; action?: ReactNode;
}) {
  return <div className="staff-timeline-row" data-step-status={status}>
    <span className="staff-timeline-dot" aria-hidden="true">{status === 'complete' && <Icon icon="check" size="xsm" />}</span>
    <div className="staff-timeline-copy">
      <Text weight="medium" display="block">{title}</Text>
      <Text type="supporting" display="block">{description}</Text>
    </div>
    {action}
  </div>;
}

function PlacementStep({ done, title, detail, action }: {
  done: boolean; title: string; detail: string; action?: ReactNode;
}) {
  return <div className="staff-condition">
    <div className="staff-condition-details">
      <Icon icon={done ? CircleCheck : 'clock'} size="sm" color={done ? 'success' : 'secondary'} />
      <div>
        <Text weight="medium" display="block">{title}</Text>
        <Text type="supporting" display="block">{detail}</Text>
      </div>
    </div>
    {action}
  </div>;
}

function DocumentPanel({ app, learner, locale, open, canProgress }: {
  app: Application; learner: Learner; locale: Locale; open: OpenAction; canProgress: boolean;
}) {
  const t = copy(locale);
  const canRequest = canProgress && (app.status === 'pending' || app.status === 'processing');
  return <Card className="staff-content-card" padding={4}>
    <SectionTitle title={t('documents')} icon={<Icon icon={FileText} />}
      action={canRequest && <div className="staff-document-actions">
        <Button label={t('request')} size="sm" variant="secondary" onClick={() => open('request')} />
        <Button label={t('attach')} size="sm" variant="ghost" onClick={() => open('attach')} />
      </div>} />
    <Text as="p" type="supporting" className="staff-placement-note">{t('documentsSubtitle')}</Text>
    <div className="staff-docs">
      {learner.achievements && <>
        <Heading level={4} className="staff-doc-heading">{t('academicRecord')}</Heading>
        <Text as="p" type="supporting">{learner.achievements}</Text>
      </>}
      <Heading level={4} className="staff-doc-heading">{t('documentRequests')}</Heading>
      {app.requests.length ? <ul className="staff-doc-list">
        {app.requests.map((request) => <li key={request.id}>
          <div>
            <Text display="block">{documentLabel(request.kind, locale)}</Text>
            {request.note && <Text type="supporting" display="block">{request.note}</Text>}
          </div>
          <Badge label={request.documentId ? t('received') : t('requested')}
            variant={request.documentId ? 'success' : 'warning'} />
        </li>)}
      </ul> : <Text as="p" type="supporting">{t('noRequests')}</Text>}
      <Heading level={4} className="staff-doc-heading">{t('documentsOnFile')}</Heading>
      {app.documents.length ? <ul className="staff-doc-list">
        {app.documents.map((document) => <li key={document.id}>
          <div className="staff-file">
            <Icon icon={FileText} size="sm" color="secondary" />
            <div>
              <Text display="block">{documentLabel(document.kind, locale)}</Text>
              <Text type="supporting" display="block"><bdi>{document.fileName}</bdi></Text>
            </div>
          </div>
          <Text type="supporting"><bdi>{formatDate(document.addedAt, locale, { day: 'numeric', month: 'short' })}</bdi></Text>
        </li>)}
      </ul> : <Text as="p" type="supporting">{t('noDocuments')}</Text>}
    </div>
  </Card>;
}

const actionTitles: Record<CaseAction, keyof typeof labels> = {
  request: 'request', attach: 'attach', submit: 'externalSubmit', decision: 'decision', deposit: 'recordDeposit',
  visa: 'recordVisa', officer: 'officerAssign', deadline: 'changeDeadline',
};

const visaName = (kind: VisaKind | undefined, locale: Locale) => kind === 'School visa invitation'
  ? copy(locale)('schoolInvitation') : 'CAS';

function localizedError(result: Extract<Result, { ok: false }>, locale: Locale) {
  return locale === 'ar' ? result.messageAr : result.message;
}

function CaseActionDialog({ action, app, learner, locale, close, submit }: {
  action: CaseAction; app: Application; learner: Learner; locale: Locale; close: () => void;
  submit: (command: CaseCommand) => Result;
}) {
  const t = copy(locale);
  const [date, setDate] = useState<ISODateString | undefined>(
    action === 'deadline' ? app.deadline as ISODateString : currentDate(),
  );
  const [docKind, setDocKind] = useState<DocumentKind>('Transcript');
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [decision, setDecision] = useState<'successful' | 'failed'>('successful');
  const [visa, setVisa] = useState<VisaKind>('CAS');
  const [officer, setOfficer] = useState(learner.officer);
  const [error, setError] = useState('');
  const usesDate = action !== 'request' && action !== 'officer' && action !== 'attach';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let command: CaseCommand;
    if (action === 'request') {
      command = { type: action, kind: docKind, note: note.trim() };
    } else if (action === 'attach') {
      if (!file) return;
      const request = app.requests.find((item) => item.kind === docKind && !item.documentId);
      command = { type: action, attachment: { kind: docKind, name: file.name, size: file.size, requestId: request?.id } };
    } else if (action === 'officer') {
      command = { type: action, name: officer.trim() };
    } else {
      if (!date) { setError(t('requiredDate')); return; }
      if (action === 'decision') command = { type: action, date, status: decision };
      else if (action === 'visa') command = { type: action, date, kind: visa };
      else command = { type: action, date };
    }
    const result = submit(command);
    if (result.ok) close();
    else setError(localizedError(result, locale));
  }

  return <Dialog isOpen onOpenChange={(open) => { if (!open) close(); }} width={480} purpose="form">
    <DialogHeader title={t(actionTitles[action])} onOpenChange={(open) => { if (!open) close(); }} />
    <form className="staff-dialog-form" onSubmit={handleSubmit}>
      {(action === 'request' || action === 'attach') &&
        <Selector label={t('docType')} width="100%" value={docKind} onChange={(value) => setDocKind(value as DocumentKind)}
          options={DOCUMENT_KINDS.map((kind) => ({ value: kind, label: documentLabel(kind, locale) }))} />}
      {action === 'request' && <TextArea label={t('docNote')} value={note} onChange={setNote} placeholder={t('docNoteHint')} />}
      {action === 'attach' && <FileInput label={t('documents')} value={file} width="100%" mode="dropzone"
        accept=".pdf,.jpg,.jpeg,.png" maxSize={10_000_000} description={t('demoAttachment')}
        onChange={(value) => setFile(Array.isArray(value) ? value[0] ?? null : value)} />}
      {action === 'officer' && <TextInput label={t('officer')} value={officer} onChange={setOfficer} width="100%" isRequired />}
      {action === 'decision' && <Selector label={t('decisionField')} width="100%" value={decision}
        onChange={(value) => setDecision(value as typeof decision)}
        options={[{ value: 'successful', label: t('offered') }, { value: 'failed', label: t('rejected') }]} />}
      {action === 'visa' && <Selector label={t('visaType')} width="100%" value={visa}
        onChange={(value) => setVisa(value as VisaKind)}
        options={[{ value: 'CAS', label: 'CAS' }, { value: 'School visa invitation', label: t('schoolInvitation') }]} />}
      {usesDate && <DateInput label={t('date')} value={date} onChange={setDate}
        format="system_date" width="100%" isRequired max={action === 'deadline' ? undefined : currentDate()} />}
      {error && <Banner status="error" title={t('failedSave')} description={error} />}
      <div className="staff-dialog-actions">
        <Button label={t('cancel')} variant="ghost" onClick={close} />
        <Button label={action === 'request' || action === 'attach' ? t(action) : t('record')} variant="primary" type="submit"
          isDisabled={(action === 'officer' && !officer.trim()) || (action === 'attach' && !file)} />
      </div>
    </form>
  </Dialog>;
}

type StudentRow = {
  id: string; name: string; email: string; nationality: string; level: Level; birthDate: string; officer: string;
};

export function Students({ state, locale, onAddLearner }: StudentsProps) {
  const t = copy(locale);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const rows: StudentRow[] = state.learners.filter((learner) => [learner.name, learner.email, learner.nationality]
    .some((value) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const columns: TableColumn<StudentRow>[] = [
    { key: 'name', header: t('applicant'), renderCell: (row) => <div className="staff-student-cell">
      <Avatar name={row.name} size={36} tooltip={false} />
      <div>
        <Text weight="semibold" display="block">{row.name}</Text>
        <Text type="supporting" display="block"><bdi>{row.email}</bdi></Text>
      </div>
    </div> },
    { key: 'nationality', header: t('nationality') },
    { key: 'level', header: t('studyLevel'), renderCell: (row) => <Badge label={levelLabel(row.level, locale)} /> },
    { key: 'birthDate', header: t('dateOfBirth'), renderCell: (row) => formatDate(row.birthDate, locale) },
    { key: 'officer', header: t('handling'), renderCell: (row) => isMinor(row.birthDate)
      ? <Badge variant={row.officer ? 'info' : 'warning'} label={row.officer || t('noOfficer')} />
      : <Text type="supporting">{t('standard')}</Text> },
  ];

  return <div className="page-content staff-page">
    <header className="page-heading">
      <div>
        <Text as="h1" type="display-2" className="page-title">{t('studentsTitle')}</Text>
        <Text as="p" type="supporting" className="page-subtitle">{t('studentsSubtitle')}</Text>
      </div>
      <Button label={t('addStudent')} variant="primary" icon={<Icon icon={Plus} />} onClick={() => { setAdded(false); setOpen(true); }} />
    </header>
    {added && <Banner status="success" title={t('added')} isDismissable onDismiss={() => setAdded(false)} />}
    <Card className="staff-student-register" padding={4}>
      <div className="staff-register-tools">
        <TextInput label={t('searchStudents')} isLabelHidden type="search" value={query}
          onChange={setQuery} placeholder={t('searchStudentsHint')} startIcon="search" width="100%" />
        <Badge label={new Intl.NumberFormat(locale).format(rows.length)} />
      </div>
      <Table data={rows} columns={columns} idKey="id" density="compact" hasHover aria-label={t('studentsTitle')}
        emptyState={<EmptyState title={t('noStudents')} icon={<Icon icon={Users} />} isCompact />} />
    </Card>
    {open && <StudentDialog locale={locale} onAdd={onAddLearner} close={() => setOpen(false)}
      done={() => { setOpen(false); setQuery(''); setAdded(true); }} />}
  </div>;
}

function StudentDialog({ locale, onAdd, close, done }: {
  locale: Locale; onAdd: StudentsProps['onAddLearner']; close: () => void; done: () => void;
}) {
  const t = copy(locale);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nationality, setNationality] = useState('');
  const [birthDate, setBirthDate] = useState<ISODateString | undefined>();
  const [level, setLevel] = useState<Level>('Undergraduate');
  const [achievements, setAchievements] = useState('');
  const [officer, setOfficer] = useState('');
  const [error, setError] = useState('');
  const minor = !!birthDate && isMinor(birthDate);
  const onOpenChange = (open: boolean) => { if (!open) close(); };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !nationality.trim() || !birthDate) {
      setError(t('missingStudent')); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('invalidEmail')); return;
    }
    const result = onAdd({
      name: name.trim(), email: email.trim(), nationality: nationality.trim(), birthDate, level,
      achievements: achievements.trim(), officer: minor ? officer.trim() : '',
    });
    if (result.ok) done();
    else setError(localizedError(result, locale));
  }

  return <Dialog isOpen onOpenChange={onOpenChange} purpose="form" width={620}>
    <DialogHeader title={t('addStudent')} subtitle={t('fictional')} onOpenChange={onOpenChange} />
    <form className="staff-dialog-form" onSubmit={handleSubmit}>
      <div className="staff-student-form-grid">
        <TextInput label={t('fullName')} value={name} onChange={setName} width="100%" isRequired />
        <TextInput label={t('email')} type="email" value={email} onChange={setEmail} width="100%" isRequired />
        <DateInput label={t('dateOfBirth')} value={birthDate} onChange={setBirthDate}
          format="system_date" width="100%" isRequired max={currentDate()} />
        <TextInput label={t('nationality')} value={nationality} onChange={setNationality} width="100%" isRequired />
      </div>
      <Selector label={t('studyLevel')} value={level} onChange={(value) => setLevel(value as Level)} width="100%"
        options={LEVELS.map((level) => ({ value: level, label: levelLabel(level, locale) }))} />
      <TextArea label={t('achievements')} value={achievements} onChange={setAchievements} placeholder={t('achievementsHint')} isRequired />
      {minor && <>
        <Banner status="warning" title={t('minorTitle')} description={t('minorHelp')} icon={<Icon icon={ShieldCheck} />} />
        <TextInput label={t('officer')} value={officer} onChange={setOfficer} width="100%" isRequired />
      </>}
      {error && <Banner status="error" title={t('failedSave')} description={error} />}
      <div className="staff-dialog-actions">
        <Button label={t('cancel')} variant="ghost" onClick={close} />
        <Button label={t('addStudent')} variant="primary" type="submit" />
      </div>
    </form>
  </Dialog>;
}
