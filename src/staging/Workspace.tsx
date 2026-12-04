import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  AppShell, Avatar, Badge, Banner, Button, Card, DateInput, Dialog, DialogHeader, EmptyState,
  Icon, LayerProvider, Selector, SideNav, SideNavItem, SideNavSection, TextArea, TextInput, TopNav,
} from '@astryxdesign/core';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import arSA from '@astryxdesign/core/locales/ar-SA.generated.js';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import {
  ArrowRightLeft, CircleCheck, ClipboardList, Globe2, GraduationCap, History, Inbox, LogOut,
  ShieldCheck, UsersRound,
} from 'lucide-react';
import { dateLabel, roleLabel, signalLabel, stepLabel, timeLabel } from './labels';
import type { CaseEvent, CaseView, Command, Locale, Person, Signal, Snapshot } from './types';
import './workspace.css';

type Copy = (typeof labels)['en'] | (typeof labels)['ar'];
type Page = 'cases' | 'team';
type QueueFilter = 'all' | 'intake' | 'mine' | 'pending' | 'progressing' | 'completed';
type Action = 'assign' | 'handoff' | 'finish_handoff' | 'override' | 'clear_override';
type WorkspaceProps = {
  snapshot: Snapshot;
  locale: Locale;
  onLocale: (locale: Locale) => void;
  onSignIn: (personId: string) => void;
  onSignOut: () => void;
  onCommand: (caseId: string, command: Command) => Promise<boolean>;
  busy: boolean;
  message?: string;
  children: (item: CaseView) => ReactNode;
};

const brandName = 'EN Education';

const labels = {
  en: {
    environment: 'Staging', tagline: 'Education consultancy',
    signInTitle: 'Choose a demo account', signInCaption: 'Each account sees the cases and actions available to its role.',
    demoCaption: 'Follow a fictional student from their first enquiry to arrival and settlement.',
    switchActor: 'Switch account', signOut: 'Sign out', switchLanguage: 'Switch to Arabic',
    workspace: 'Admissions workspace', nav: 'Workspace navigation', tools: 'Workspace controls',
    cases: 'Shared cases', myCases: 'My cases', team: 'Demo team', sampleOnly: 'Fictional records only',
    heroStaff: 'Student cases', heroStudent: 'Your student journey', heroProvider: 'Accommodation bookings', heroFinance: 'Finance cases',
    heroStaffText: 'See who owns each case, what needs doing next and which tasks have been handed over.',
    heroStudentText: 'Follow your progress and complete the steps that need your attention.',
    providerText: 'Review requests shared with you, send a quote and confirm the stay.',
    financeText: 'Record invoices, receipts and outstanding balances for student cases.',
    bookingReference: 'Booking reference',
    active: 'Active cases', queue: 'Case queue', studentQueue: 'Your cases',
    search: 'Find a case', searchPlaceholder: 'Name, case ID or programme',
    filter: 'Queue filter', all: 'All cases', intake: 'Unassigned intake', mine: 'Assigned to me',
    pending: 'Student action', progressing: 'In progress', completed: 'Completed', empty: 'No cases to show',
    emptyCaption: 'Try a different search or filter.', university: 'University placement', english: 'English language',
    owner: 'Case owner', next: 'Next action', responsible: 'Next action owner', unassigned: 'Intake queue',
    minor: 'Under 18', overrideMarker: 'Manually completed', calculated: 'Calculated status',
    assign: 'Assign case', reassign: 'Reassign case', claim: 'Take ownership', handoff: 'Hand off task',
    finish_handoff: 'Complete handoff', override: 'Mark case complete', clear_override: 'Clear override',
    handoffs: 'Staff handoff', noHandoff: 'No staff handoff recorded.', handoffOpen: 'Open',
    handoffDone: 'Done', due: 'Due', assignedBy: 'Assigned by', doneAt: 'Completed',
    actionOwner: 'Assign to', taskTitle: 'Task title', taskHint: 'For example, check the intake cutoff',
    taskNote: 'Handoff note', closingNote: 'Completion note', reason: 'Reason',
    overrideHelp: 'The case status changes and this decision is recorded in the activity log.',
    clearHelp: 'The case returns to its calculated status. This decision is recorded in the activity log.',
    cancel: 'Cancel', save: 'Save', history: 'Activity history', emptyHistory: 'No activity recorded.',
    eventAssign: 'Case assigned', eventHandoff: 'Task handed over', eventFinish: 'Handoff completed',
    eventOverride: 'Completion override applied', eventClear: 'Completion override cleared',
    unknownName: 'Team member', messageTitle: 'Workspace update',
    teamTitle: 'Demo accounts', teamCaption: 'Open an account to see its journey and permissions.',
    staffGroup: 'Staff', portalGroup: 'Student and provider accounts',
  },
  ar: {
    environment: 'بيئة الاختبار', tagline: 'للاستشارات التعليمية',
    signInTitle: 'اختر حساباً تجريبياً', signInCaption: 'يعرض كل حساب الحالات والإجراءات المتاحة لدوره.',
    demoCaption: 'تابع رحلة طالب افتراضي من أول استفسار حتى الوصول والتسوية.',
    switchActor: 'تبديل الحساب', signOut: 'تسجيل الخروج', switchLanguage: 'التبديل إلى الإنجليزية',
    workspace: 'مساحة القبول', nav: 'التنقل في مساحة العمل', tools: 'أدوات مساحة العمل',
    cases: 'الحالات المشتركة', myCases: 'حالاتي', team: 'الفريق التجريبي', sampleOnly: 'سجلات افتراضية فقط',
    heroStaff: 'حالات الطلاب', heroStudent: 'رحلتك الدراسية', heroProvider: 'حجوزات السكن', heroFinance: 'الحالات المالية',
    heroStaffText: 'اطّلع على المسؤول عن كل حالة والمطلوب تالياً والمهام التي تم تسليمها.',
    heroStudentText: 'تابع تقدمك وأكمل الخطوات التي تتطلب إجراءً منك.',
    providerText: 'راجع الطلبات المشتركة معك وأرسل عرضاً وأكّد الإقامة.',
    financeText: 'سجّل الفواتير والمدفوعات والأرصدة المستحقة لحالات الطلاب.',
    bookingReference: 'مرجع الحجز',
    active: 'الحالات النشطة', queue: 'قائمة الحالات', studentQueue: 'حالاتك',
    search: 'البحث عن حالة', searchPlaceholder: 'الاسم أو رقم الحالة أو البرنامج',
    filter: 'تصفية قائمة الحالات', all: 'جميع الحالات', intake: 'الطلبات غير المعيّنة', mine: 'المعيّنة لي',
    pending: 'إجراء مطلوب من الطالب', progressing: 'قيد المعالجة', completed: 'مكتملة', empty: 'لا توجد حالات للعرض',
    emptyCaption: 'جرّب عبارة بحث أو تصفية أخرى.', university: 'القبول الجامعي', english: 'اللغة الإنجليزية',
    owner: 'مسؤول الحالة', next: 'الإجراء التالي', responsible: 'مسؤول الإجراء التالي', unassigned: 'قائمة الاستقبال',
    minor: 'دون 18 عاماً', overrideMarker: 'أُكملت يدوياً', calculated: 'الحالة المحسوبة',
    assign: 'تعيين الحالة', reassign: 'إعادة تعيين الحالة', claim: 'تولّي الحالة', handoff: 'تسليم مهمة',
    finish_handoff: 'إكمال المهمة المسلّمة', override: 'وضع الحالة كمكتملة', clear_override: 'إلغاء التجاوز',
    handoffs: 'تسليم المهام', noHandoff: 'لا توجد مهمة مسلّمة.', handoffOpen: 'مفتوحة',
    handoffDone: 'مكتملة', due: 'تاريخ الاستحقاق', assignedBy: 'عيّنها', doneAt: 'أُكملت',
    actionOwner: 'التعيين إلى', taskTitle: 'عنوان المهمة', taskHint: 'مثال: تحقق من آخر موعد للقبول',
    taskNote: 'ملاحظة التسليم', closingNote: 'ملاحظة الإكمال', reason: 'السبب',
    overrideHelp: 'تتغير الحالة ويُسجّل هذا القرار في سجل النشاط.',
    clearHelp: 'تعود الحالة إلى وضعها المحسوب ويُسجّل هذا القرار في سجل النشاط.',
    cancel: 'إلغاء', save: 'حفظ', history: 'سجل النشاط', emptyHistory: 'لا يوجد نشاط مسجّل.',
    eventAssign: 'تعيين الحالة', eventHandoff: 'تسليم المهمة', eventFinish: 'إكمال المهمة المسلّمة',
    eventOverride: 'تطبيق تجاوز الإكمال', eventClear: 'إلغاء تجاوز الإكمال',
    unknownName: 'عضو الفريق', messageTitle: 'تحديث مساحة العمل',
    teamTitle: 'الحسابات التجريبية', teamCaption: 'افتح حساباً لعرض رحلته وصلاحياته.',
    staffGroup: 'الموظفون', portalGroup: 'حسابات الطلاب والمزوّدين',
  },
} as const;

const badgeVariant = {
  pending: 'error',
  progressing: 'warning',
  completed: 'success',
} as const satisfies Record<Signal, 'error' | 'warning' | 'success'>;

function personLabel(person: Person, locale: Locale) {
  return (locale === 'ar' && person.nameAr) || person.name;
}

function caseName(item: CaseView, people: Person[], locale: Locale) {
  const student = people.find((person) => person.id === item.record.studentActorId);
  return student ? personLabel(student, locale) : item.record.studentName;
}

function ownerLabel(personId: string | null | undefined, people: Person[], locale: Locale) {
  if (!personId) return labels[locale].unassigned;
  const owner = people.find((person) => person.id === personId);
  return owner ? personLabel(owner, locale) : labels[locale].unknownName;
}

function StatusBadge({ status, locale }: { status: Signal; locale: Locale }) {
  return <Badge variant={badgeVariant[status]} label={signalLabel(status, locale)} />;
}

function LocaleButton({ locale, onLocale }: Pick<WorkspaceProps, 'locale' | 'onLocale'>) {
  return <Button
    aria-label={labels[locale].switchLanguage}
    className="language-switch"
    label={locale === 'ar' ? 'EN' : 'العربية'}
    icon={<Icon icon={Globe2} size="sm" />}
    onClick={() => onLocale(locale === 'ar' ? 'en' : 'ar')}
    size="sm"
    variant="ghost"
  />;
}

function Brand({ t }: { t: Copy }) {
  return <div className="bridgeway-brand">
    <span className="brand-mark"><Icon icon={GraduationCap} size="lg" /></span>
    <span className="brand-text">
      <strong className="brand-name" dir="ltr" lang="en">{brandName}</strong>
      <span className="brand-caption">{t.tagline}</span>
    </span>
  </div>;
}

function AccountChoices({ people, locale, activeId, busy, onChoose }: {
  people: Person[]; locale: Locale; activeId?: string; busy: boolean; onChoose: (id: string) => void;
}) {
  return <div className="stage-persona-grid">
    {people.map((person) => {
      const name = personLabel(person, locale);
      return <Button
        className="stage-persona-option"
        label={name}
        variant="secondary"
        aria-current={person.id === activeId ? 'true' : undefined}
        isDisabled={busy || person.id === activeId}
        key={person.id}
        onClick={() => onChoose(person.id)}
      >
        <Avatar name={name} tooltip={false} size="sm" />
        <span className="stage-persona-copy">
          <strong>{name}</strong>
          <span>{roleLabel(person.role, locale)}</span>
        </span>
      </Button>;
    })}
  </div>;
}

function SignIn({ snapshot, locale, onLocale, onSignIn, busy, message }: Omit<WorkspaceProps, 'onSignOut' | 'onCommand' | 'children'>) {
  const t = labels[locale];
  return <main className="stage-login-root">
    <div className="stage-login-frame">
      <div className="stage-login-brand">
        <span className="brand-mark"><Icon icon={GraduationCap} size="lg" /></span>
        <h1><bdi dir="ltr" lang="en">{brandName}</bdi></h1>
        <Badge variant="purple" label={t.environment} />
        <p>{t.demoCaption}</p>
      </div>
      <div className="stage-login-choices">
        <div className="stage-login-top">
          <div><h2>{t.signInTitle}</h2><p>{t.signInCaption}</p></div>
          <LocaleButton locale={locale} onLocale={onLocale} />
        </div>
        {message && <Banner status="error" title={t.messageTitle} description={message} role="alert" />}
        <AccountChoices people={snapshot.people} locale={locale} busy={busy} onChoose={onSignIn} />
      </div>
    </div>
  </main>;
}

function pageLink(page: Page, current: Page, title: string, setPage: (value: Page) => void) {
  return <SideNavItem
    label={title}
    icon={<Icon icon={page === 'cases' ? ClipboardList : UsersRound} size="sm" />}
    isSelected={current === page}
    onClick={() => setPage(page)}
  />;
}

export function Workspace(props: WorkspaceProps) {
  const { snapshot, locale, onLocale, onSignIn, onSignOut, busy } = props;
  const t = labels[locale];
  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  const [page, setPage] = useState<Page>('cases');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    document.documentElement.dir = direction;
    document.documentElement.lang = locale;
  }, [direction, locale]);

  function showPage(next: Page) {
    setPage(next);
    setMobileOpen(false);
  }

  function changeAccount(personId: string) {
    setSwitching(false);
    showPage('cases');
    onSignIn(personId);
  }

  const accountName = snapshot.actor ? personLabel(snapshot.actor, locale) : '';
  const studentMode = snapshot.actor?.role === 'student';
  const casePage = studentMode ? t.myCases : t.cases;
  const workspaceName = page === 'cases' ? casePage : t.team;

  return <InternationalizationProvider locale={locale === 'ar' ? 'ar-SA' : 'en'} dir={direction} messages={{ 'ar-SA': arSA }}>
    <Theme theme={neutralTheme} mode="light">
      <LayerProvider>
        <div className="bridgeway stage-workspace" dir={direction} lang={locale}>
          {snapshot.actor
            ? <AppShell
              className="bridgeway-shell"
              height="auto"
              contentPadding={0}
              mobileNav={{ isOpen: mobileOpen, onOpenChange: setMobileOpen }}
              topNav={<TopNav
                label={t.tools}
                className="bridgeway-topnav"
                heading={<Brand t={t} />}
                startContent={<div className="top-context">
                  <span>{t.workspace}</span><Icon icon="chevronRight" size="xsm" /><strong>{workspaceName}</strong>
                </div>}
                endContent={<div className="top-controls">
                  <LocaleButton locale={locale} onLocale={onLocale} />
                  <Button label={t.switchActor} className="stage-change-persona" icon={<Icon icon={ArrowRightLeft} size="sm" />}
                    variant="secondary" size="sm" onClick={() => setSwitching(true)} isDisabled={busy} />
                  <div className="header-account stage-header-actor" aria-label={accountName}>
                    <Avatar name={accountName} size="sm" tooltip={false} />
                    <span className="stage-header-name">
                      <strong>{accountName}</strong>
                      <small>{roleLabel(snapshot.actor.role, locale)}</small>
                    </span>
                  </div>
                </div>}
              />}
              sideNav={<SideNav
                aria-label={t.nav}
                className="bridgeway-sidebar"
                footer={<div className="side-demo">
                  <span className="side-demo-dot" aria-hidden="true" />
                  <div><strong>{t.environment}</strong><span>{t.sampleOnly}</span></div>
                </div>}
              >
                <SideNavSection title={t.workspace}>
                  {pageLink('cases', page, casePage, showPage)}
                  {pageLink('team', page, t.team, showPage)}
                </SideNavSection>
                <SideNavItem label={t.signOut} icon={<Icon icon={LogOut} size="sm" />} onClick={onSignOut} />
              </SideNav>}
            >
              <div className="workspace workspace-content">
                {page === 'cases'
                  ? <CasesView key={snapshot.actor.id} {...props} />
                  : <TeamView snapshot={snapshot} locale={locale} busy={busy} onChoose={changeAccount} />}
              </div>
            </AppShell>
            : <SignIn snapshot={snapshot} locale={locale} onLocale={onLocale} onSignIn={changeAccount} busy={busy} message={props.message} />}
          {switching && snapshot.actor && <Dialog isOpen onOpenChange={setSwitching} width={590}>
            <DialogHeader title={t.signInTitle} subtitle={t.signInCaption} onOpenChange={setSwitching} />
            <AccountChoices people={snapshot.people} activeId={snapshot.actor.id} locale={locale} busy={busy} onChoose={changeAccount} />
          </Dialog>}
        </div>
      </LayerProvider>
    </Theme>
  </InternationalizationProvider>;
}

const filterIds: QueueFilter[] = ['all', 'intake', 'mine', 'pending', 'progressing', 'completed'];

function CasesView({ snapshot, locale, busy, message, onCommand, children }: WorkspaceProps) {
  const t = labels[locale];
  const actor = snapshot.actor;
  const [activeId, setActiveId] = useState('');
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [query, setQuery] = useState('');
  const studentMode = actor?.role === 'student';
  const providerMode = actor?.role === 'provider';
  const financeMode = actor?.role === 'finance';
  const heroTitle = studentMode ? t.heroStudent : providerMode ? t.heroProvider : financeMode ? t.heroFinance : t.heroStaff;
  const heroText = studentMode ? t.heroStudentText : providerMode ? t.providerText : financeMode ? t.financeText : t.heroStaffText;
  const counted = new Intl.NumberFormat(locale);
  const needle = query.trim().toLocaleLowerCase(locale);
  const queue = snapshot.cases.filter((item) => {
    const { record, status } = item;
    if (filter === 'intake' && record.assignedTo) return false;
    if (filter === 'mine' && record.assignedTo !== actor?.id && record.handoff?.ownerId !== actor?.id && item.next?.ownerId !== actor?.id) return false;
    if ((filter === 'pending' || filter === 'progressing' || filter === 'completed') && status !== filter) return false;

    return !needle || [caseName(item, snapshot.people, locale), record.studentName, record.programme, record.programmeAr, record.id]
      .some((value) => value.toLocaleLowerCase(locale).includes(needle));
  });
  const selected = queue.find((item) => item.record.id === activeId) ?? queue[0];
  const queueFilters = studentMode || providerMode || financeMode
    ? filterIds.filter((value) => value !== 'intake' && value !== 'mine')
    : filterIds;
  const options = { all: t.all, intake: t.intake, mine: t.mine, pending: t.pending, progressing: t.progressing, completed: t.completed };

  return <div className="stage-present">
    <section className="stage-welcome" aria-labelledby="stage-page-title">
      <div className="stage-welcome-copy">
        <span className="stage-welcome-kicker"><Icon icon={ClipboardList} size="sm" />{t.workspace}</span>
        <h1 id="stage-page-title">{heroTitle}</h1>
        <p>{heroText}</p>
      </div>
      <div className="stage-welcome-metric">
        <strong>{counted.format(snapshot.cases.filter((item) => item.status !== 'completed').length)}</strong>
        <span>{t.active}</span>
      </div>
    </section>
    {message && <Banner status="error" title={t.messageTitle} description={message} role="alert" />}
    <div className="stage-main-grid">
      <Card className="stage-queue" padding={0}>
        <div className="stage-queue-head">
          <div className="stage-queue-title">
            <h2>{studentMode ? t.studentQueue : t.queue}</h2>
            <Badge label={counted.format(queue.length)} />
          </div>
          <TextInput label={t.search} isLabelHidden placeholder={t.searchPlaceholder} type="search"
            width="100%" startIcon="search" value={query} onChange={setQuery} />
          <Selector label={t.filter} isLabelHidden width="100%" value={filter}
            onChange={(value) => setFilter(value as QueueFilter)}
            options={queueFilters.map((value) => ({ value, label: options[value] }))} />
        </div>
        {queue.length
          ? <ul className="stage-queue-body">
            {queue.map((item) => {
              const { record } = item;
              const name = caseName(item, snapshot.people, locale);
              return <li key={record.id}>
                <Button label={name} variant="ghost" aria-pressed={record.id === selected?.record.id}
                  onClick={() => setActiveId(record.id)}>
                  <span className="stage-case-button-content">
                    <span className="stage-case-button-main">
                      <strong>{name}</strong><StatusBadge status={item.status} locale={locale} />
                    </span>
                    <span className="stage-case-button-foot">
                      <span>{record.route === 'english' ? t.english : t.university}</span><bdi>{record.id}</bdi>
                    </span>
                  </span>
                </Button>
              </li>;
            })}
          </ul>
          : <EmptyState title={t.empty} description={t.emptyCaption} icon={<Icon icon={Inbox} />} isCompact />}
      </Card>
      {selected
        ? <CaseContents item={selected} key={selected.record.id} locale={locale} people={snapshot.people}
          actor={actor} busy={busy} message={message} execute={(command) => onCommand(selected.record.id, command)}>
          {children(selected)}
        </CaseContents>
        : <Card padding={4}><EmptyState title={t.empty} icon={<Icon icon={ClipboardList} />} isCompact /></Card>}
    </div>
  </div>;
}

function CaseContents({ item, locale, people, actor, execute, busy, message, children }: {
  item: CaseView; locale: Locale; people: Person[]; actor: Person | null; execute: (command: Command) => Promise<boolean>;
  busy: boolean; message?: string; children: ReactNode;
}) {
  const t = labels[locale];
  const [action, setAction] = useState<Action | null>(null);
  const { record, next } = item;
  const studentName = caseName(item, people, locale);
  const stageOwner = next
    ? next.ownerId ? ownerLabel(next.ownerId, people, locale) : roleLabel(next.role, locale)
    : '—';
  const handoff = record.handoff;
  const mayClaim = actor && !record.assignedTo && item.canAssign && item.assignablePeople.some((person) => person.id === actor.id);
  const canStartHandoff = item.canHandoff && (!handoff || !!handoff.completedAt);
  const hasControls = item.canAssign || canStartHandoff || item.canOverride || mayClaim;

  return <article className="stage-case-body">
    <Card className="stage-case-panel" padding={4}>
      <div className="stage-case-head">
        <div className="stage-case-title">
          <div className="stage-case-identity">
            <Avatar name={studentName} tooltip={false} size="md" />
            <div><h2>{studentName}</h2><p><bdi>{record.id}</bdi> · {locale === 'ar' ? record.programmeAr : record.programme}</p></div>
          </div>
          <div className="stage-case-badges">
            <StatusBadge status={item.status} locale={locale} />
            {record.isMinor && <Badge label={t.minor} variant="purple" />}
            {record.override && <Badge label={t.overrideMarker} variant="info" />}
          </div>
        </div>
        <dl className="stage-case-facts">
          <div>{actor?.role === 'provider'
            ? <><dt>{t.bookingReference}</dt><dd>{record.booking.reference || '—'}</dd></>
            : <><dt>{t.owner}</dt><dd>{ownerLabel(record.assignedTo, people, locale)}</dd></>}
          </div>
          <div><dt>{t.next}</dt><dd>{next ? stepLabel(next.step, locale) : '—'}</dd></div>
          <div><dt>{t.responsible}</dt><dd>{stageOwner}</dd></div>
        </dl>
        {record.override && <Banner
          status="info"
          title={t.overrideMarker}
          description={`${t.calculated} — ${signalLabel(item.calculatedStatus, locale)}. ${record.override.note ?? ''}`}
        />}
        {hasControls && <div className="stage-case-owner-actions">
          {mayClaim && <Button label={t.claim} isDisabled={busy} size="sm" variant="primary"
            onClick={() => void execute({ type: 'assign', to: actor.id })} />}
          {item.canAssign && <Button label={record.assignedTo ? t.reassign : t.assign} isDisabled={busy}
            size="sm" variant="secondary" onClick={() => setAction('assign')} />}
          {canStartHandoff && <Button label={t.handoff} icon={<Icon icon={ArrowRightLeft} size="sm" />}
            isDisabled={busy} size="sm" variant="secondary" onClick={() => setAction('handoff')} />}
          {item.canOverride && <Button label={record.override ? t.clear_override : t.override}
            isDisabled={busy} size="sm" variant="ghost" onClick={() => setAction(record.override ? 'clear_override' : 'override')} />}
        </div>}
      </div>
    </Card>

    {(handoff || item.canHandoff) && <Card padding={4}>
      <section className="stage-section" aria-label={t.handoffs}>
        <div className="stage-section-heading">
          <div className="stage-section-title"><Icon icon={ArrowRightLeft} size="sm" /><h3>{t.handoffs}</h3></div>
          {handoff && <Badge label={handoff.completedAt ? t.handoffDone : t.handoffOpen} variant={handoff.completedAt ? 'success' : 'info'} />}
        </div>
        {handoff
          ? <div className="stage-work-item">
            <div className="stage-work-copy">
              <strong>{handoff.title}</strong>
              <p className="stage-card-caption">
                {ownerLabel(handoff.ownerId, people, locale)} · {t.due} {dateLabel(handoff.dueOn, locale)}
              </p>
              {handoff.note && <p>{handoff.note}</p>}
              <p className="stage-card-caption">
                {t.assignedBy} {ownerLabel(handoff.createdBy, people, locale)}
                {handoff.completedAt ? ` · ${t.doneAt} ${timeLabel(handoff.completedAt, locale)}` : ''}
              </p>
            </div>
            {item.canFinishHandoff && <Button size="sm" label={t.finish_handoff} icon={<Icon icon={CircleCheck} size="sm" />}
              isDisabled={busy} variant="primary" onClick={() => setAction('finish_handoff')} />}
          </div>
          : <p className="stage-card-caption">{t.noHandoff}</p>}
      </section>
    </Card>}

    {children}

    <ActivityHistory item={item} people={people} locale={locale} />
    {action && <CaseActionDialog key={action} action={action} item={item} locale={locale}
      busy={busy} message={message} onClose={() => setAction(null)} execute={execute} />}
  </article>;
}

function eventLabel(event: CaseEvent, t: Copy, locale: Locale) {
  switch (event.kind) {
    case 'assign': return t.eventAssign;
    case 'handoff': return t.eventHandoff;
    case 'finish_handoff': return t.eventFinish;
    case 'step': return event.step ? stepLabel(event.step, locale) : t.history;
    case 'override': return t.eventOverride;
    case 'clear_override': return t.eventClear;
  }
}

function ActivityHistory({ item, people, locale }: { item: CaseView; people: Person[]; locale: Locale }) {
  const t = labels[locale];
  return <Card className="stage-history-panel" padding={4}>
    <section className="stage-section" aria-label={t.history}>
      <div className="stage-section-title"><Icon icon={History} size="sm" /><h3>{t.history}</h3></div>
      {item.record.history.length
        ? <ul className="stage-event-list">
          {[...item.record.history].sort((a, b) => b.at.localeCompare(a.at)).map((event) => (
            <li className="stage-event-item" key={event.id}>
              <span className="stage-event-dot" aria-hidden="true"><Icon icon={History} size="xsm" /></span>
              <div className="stage-event-copy">
                <strong>{eventLabel(event, t, locale)}</strong>
                {event.detail && <p>{event.detail}</p>}
                <span className="stage-card-caption">
                  {ownerLabel(event.actorId, people, locale)} · <time dateTime={event.at}>{timeLabel(event.at, locale)}</time>
                </span>
              </div>
            </li>
          ))}
        </ul>
        : <p className="stage-card-caption">{t.emptyHistory}</p>}
    </section>
  </Card>;
}

function CaseActionDialog({ action, item, locale, execute, busy, message, onClose }: {
  action: Action; item: CaseView; locale: Locale; execute: (command: Command) => Promise<boolean>;
  busy: boolean; message?: string; onClose: () => void;
}) {
  const t = labels[locale];
  const isAssignment = action === 'assign';
  const isHandoff = action === 'handoff';
  const isOverride = action === 'override' || action === 'clear_override';
  const [recipient, setRecipient] = useState(isAssignment ? item.record.assignedTo ?? '' : '');
  const [title, setTitle] = useState('');
  const [dueOn, setDueOn] = useState<ISODateString>();
  const [note, setNote] = useState('');
  const subtitle = action === 'override' ? t.overrideHelp : action === 'clear_override' ? t.clearHelp : undefined;
  const candidates = item.assignablePeople;
  const selectedRecipient = candidates.some((person) => person.id === recipient);
  const canSubmit = !busy && (!isAssignment || (selectedRecipient && recipient !== item.record.assignedTo)) &&
    (!isHandoff || (selectedRecipient && !!title.trim() && !!dueOn && !!note.trim())) && (!isOverride || !!note.trim());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    let command: Command;
    if (action === 'assign') command = { type: 'assign', to: recipient };
    else if (action === 'handoff' && dueOn) command = { type: 'handoff', to: recipient, title: title.trim(), dueOn, note: note.trim() };
    else if (action === 'override' || action === 'clear_override') command = { type: action, reason: note.trim() };
    else command = { type: 'finish_handoff', note: note.trim() };

    if (await execute(command)) onClose();
  }

  const handleOpen = (open: boolean) => { if (!open) onClose(); };
  const dialogTitle = isAssignment && item.record.assignedTo ? t.reassign : t[action];

  return <Dialog isOpen onOpenChange={handleOpen} purpose="form" width={480}>
    <DialogHeader title={dialogTitle} subtitle={subtitle} onOpenChange={handleOpen} />
    <form className="stage-dialog-form" onSubmit={(event) => void submit(event)}>
      {(isAssignment || isHandoff) && <Selector label={t.actionOwner} width="100%" isRequired
        value={recipient || undefined} onChange={setRecipient}
        options={candidates.map((person) => ({ value: person.id, label: personLabel(person, locale), description: roleLabel(person.role, locale) }))} />}
      {isHandoff && <>
        <TextInput label={t.taskTitle} placeholder={t.taskHint} value={title} onChange={setTitle} width="100%" isRequired />
        <DateInput label={t.due} value={dueOn} onChange={setDueOn} format="system_date" width="100%" isRequired />
      </>}
      {!isAssignment && <TextArea
        label={isOverride ? t.reason : isHandoff ? t.taskNote : t.closingNote}
        value={note} onChange={setNote} isRequired={isOverride || isHandoff} />
      }
      {message && <Banner status="error" title={t.messageTitle} description={message} role="alert" />}
      <div className="stage-dialog-actions">
        <Button label={t.cancel} variant="ghost" onClick={onClose} />
        <Button label={t.save} variant="primary" type="submit" isDisabled={!canSubmit} />
      </div>
    </form>
  </Dialog>;
}

function TeamView({ snapshot, locale, busy, onChoose }: {
  snapshot: Snapshot; locale: Locale; busy: boolean; onChoose: (id: string) => void;
}) {
  const t = labels[locale];
  return <div className="stage-present">
    <section className="stage-welcome" aria-labelledby="stage-team-title">
      <div className="stage-welcome-copy">
        <span className="stage-welcome-kicker"><Icon icon={ShieldCheck} size="sm" />{t.environment}</span>
        <h1 id="stage-team-title">{t.teamTitle}</h1><p>{t.teamCaption}</p>
      </div>
    </section>
    <Card className="stage-team-panel" padding={4}>
      <div className="stage-section">
        <div className="stage-section-title"><Icon icon={UsersRound} size="sm" /><h2>{t.staffGroup}</h2></div>
        <AccountChoices people={snapshot.people.filter(({ role }) => role !== 'student' && role !== 'provider')}
          activeId={snapshot.actor?.id} locale={locale} busy={busy} onChoose={onChoose} />
        <div className="stage-section-title"><Icon icon={GraduationCap} size="sm" /><h2>{t.portalGroup}</h2></div>
        <AccountChoices people={snapshot.people.filter(({ role }) => role === 'student' || role === 'provider')}
          activeId={snapshot.actor?.id} locale={locale} busy={busy} onChoose={onChoose} />
      </div>
    </Card>
  </div>;
}
