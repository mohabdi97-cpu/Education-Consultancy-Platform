import { Avatar, Badge, Button, Card, Heading, Icon, Table, Text } from '@astryxdesign/core';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bell, CalendarDays, CheckCircle2, ClipboardList, FileText, GraduationCap, ListFilter, UsersRound } from 'lucide-react';
import type { Locale, Notice, Page, Role, State, Status } from './types';
import { documentLabel, formatDate, isPlacementConfirmed, statusLabel } from './types';
import { dayFrom } from './seed';
import { openApplications } from './workflow';
import './overview.css';

const labels = {
  en: {
    workspace: 'Admissions workspace', title: 'Admissions overview', description: 'Track applications, upcoming deadlines and confirmed student placements.',
    openQueue: 'Open applications', catalogue: 'Course catalogue', learners: 'Student records', open: 'Open applications',
    deadlines: 'Due in 7 days', placements: 'Confirmed placements', allLearners: 'Across all study levels',
    activeSummary: 'Waiting for a decision', deadlineSummary: 'Awaiting university submission', placementSummary: 'Deposit and visa evidence recorded',
    recent: 'Recent applications', recentDescription: 'The latest cases across your admissions team.', all: 'View all',
    student: 'Student', course: 'Course', status: 'Status', deadline: 'Deadline', noApplications: 'No applications yet.',
    next: 'Upcoming deadlines', nextDescription: 'Applications still to submit.', noDeadlines: 'No upcoming deadlines.',
    view: 'Open case', today: 'Today', day: 'day left', days: 'days left',
    notifications: 'Notifications', noticeDescription: 'Get updates on cases, documents and deadlines.',
    markRead: 'Mark all as read', emptyNotices: 'You’re up to date.', placementNotice: 'Placement confirmed',
    reminderNotice: 'Application deadline approaching', docStaff: 'Document received', docStudent: 'Document requested',
    applicationStarted: 'Application received', inReview: 'Application in review', submitted: 'Submitted to the university', offer: 'University decision recorded',
  },
  ar: {
    workspace: 'مساحة القبول', title: 'نظرة عامة على القبول', description: 'تابع الطلبات والمواعيد النهائية والأماكن الدراسية المؤكدة.',
    openQueue: 'عرض الطلبات', catalogue: 'دليل البرامج', learners: 'سجلات الطلاب', open: 'الطلبات المفتوحة',
    deadlines: 'تستحق خلال ٧ أيام', placements: 'الأماكن الدراسية المؤكدة', allLearners: 'في جميع المستويات الدراسية',
    activeSummary: 'بانتظار القرار', deadlineSummary: 'بانتظار الإرسال إلى الجامعة', placementSummary: 'تم تسجيل العربون ومستند التأشيرة',
    recent: 'الطلبات الأخيرة', recentDescription: 'أحدث الحالات لدى فريق القبول.', all: 'عرض الكل',
    student: 'الطالب', course: 'البرنامج', status: 'الحالة', deadline: 'الموعد النهائي', noApplications: 'لا توجد طلبات بعد.',
    next: 'المواعيد القادمة', nextDescription: 'طلبات لم تُرسل بعد.', noDeadlines: 'لا توجد مواعيد قادمة.',
    view: 'فتح الطلب', today: 'اليوم', day: 'يوم متبقٍ', days: 'أيام متبقية',
    notifications: 'الإشعارات', noticeDescription: 'اطّلع على تحديثات الطلبات والوثائق والمواعيد.',
    markRead: 'تحديد الكل كمقروء', emptyNotices: 'لا توجد إشعارات جديدة.', placementNotice: 'تم تأكيد المكان الدراسي',
    reminderNotice: 'اقترب موعد الطلب', docStaff: 'تم استلام وثيقة', docStudent: 'طلب وثيقة',
    applicationStarted: 'تم استلام الطلب', inReview: 'الطلب قيد المراجعة', submitted: 'أُرسل إلى الجامعة', offer: 'تم تسجيل قرار الجامعة',
  },
};

type DashboardProps = { state: State; locale: Locale; onPage: (page: Page) => void; onCase: (id: string) => void };
const statusColors = { pending: 'warning', processing: 'info', successful: 'success', failed: 'error' } as const;
const countFormatter = (locale: Locale) => new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-GB');

function calendarDifference(end: string, start: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

export function Overview({ state, locale, onPage, onCase }: DashboardProps) {
  const t = labels[locale];
  const number = countFormatter(locale);
  const directionArrow = locale === 'ar' ? ArrowLeft : ArrowRight;
  const today = dayFrom(new Date(), 0);
  const queue = openApplications(state);
  const deadlines = queue.filter(app => !app.externalSubmittedAt && app.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const metrics = [
    { label: t.learners, value: state.learners.length, description: t.allLearners, icon: UsersRound, tone: 'lilac' },
    { label: t.open, value: queue.length, description: t.activeSummary, icon: ClipboardList, tone: 'blue' },
    { label: t.deadlines, value: deadlines.filter(app => calendarDifference(app.deadline, today) <= 7).length, description: t.deadlineSummary, icon: CalendarDays, tone: 'amber' },
    { label: t.placements, value: state.applications.filter(isPlacementConfirmed).length, description: t.placementSummary, icon: CheckCircle2, tone: 'green' },
  ];

  const recent = [...state.applications].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).slice(0, 5).map(app => {
    const course = state.courses.find(item => item.id === app.courseId);
    return {
      id: app.id, learner: state.learners.find(item => item.id === app.learnerId)?.name ?? '—',
      course: (locale === 'ar' ? course?.titleAr : course?.title) || course?.title || '—',
      state: app.status, deadline: app.deadline,
    };
  });

  return <div className="overview-page">
    <Card className="briefing-hero" padding={0}>
      <div className="briefing-copy">
        <span className="briefing-label"><Icon icon={GraduationCap} size="sm" />{t.workspace}</span>
        <Heading level={1} className="briefing-title">{t.title}</Heading>
        <Text className="briefing-description">{t.description}</Text>
        <div className="briefing-actions">
          <Button label={t.openQueue} className="briefing-primary" variant="primary" icon={<Icon icon={ListFilter} size="sm" />} size="lg" onClick={() => onPage('applications')} />
          <Button label={t.catalogue} className="briefing-secondary" variant="secondary" size="lg" onClick={() => onPage('catalogue')} />
        </div>
      </div>
      <div className="briefing-pattern" aria-hidden="true">
        <span className="orbit orbit-outer" /><span className="orbit orbit-middle" /><span className="orbit orbit-inner" />
        <span className="orbit-point orbit-point-top" /><span className="orbit-point orbit-point-end" />
        <span className="pattern-caption"><Icon icon={ArrowUpRight} size="sm" /></span>
        <span className="pattern-symbol"><Icon icon={GraduationCap} /></span>
        <span className="pattern-corner"><Icon icon={ArrowDownRight} size="sm" /></span>
      </div>
    </Card>

    <div className="metrics-grid">
      {metrics.map(metric => <Card className="metric-card" key={metric.label} padding={0}>
        <div className="metric-top">
          <span className={`metric-icon ${metric.tone}`}><Icon icon={metric.icon} size="sm" /></span>
          <Text className="metric-label">{metric.label}</Text>
        </div>
        <div className="metric-number">{number.format(metric.value)}</div>
        <Text className="metric-note">{metric.description}</Text>
      </Card>)}
    </div>

    <div className="workspace-columns">
      <Card className="overview-panel recent-panel" padding={0}>
        <div className="panel-heading">
          <div><Heading level={2}>{t.recent}</Heading><Text className="panel-description">{t.recentDescription}</Text></div>
          <Button label={t.all} variant="ghost" className="panel-link" size="sm" endContent={<Icon icon={directionArrow} size="sm" />} onClick={() => onPage('applications')} />
        </div>
        {recent.length === 0 ? <Text className="panel-empty">{t.noApplications}</Text> :
          <Table
            className="recent-table"
            aria-label={t.recent}
            data={recent}
            idKey="id"
            density="balanced"
            columns={[
              { key: 'learner', header: t.student, renderCell: row => <div className="learner-cell"><Avatar name={row.learner} size="sm" /><div><Button className="cell-link" label={row.learner} variant="ghost" size="sm" onClick={() => onCase(row.id)} /><small>{row.id}</small></div></div> },
              { key: 'course', header: t.course, renderCell: row => <span className="course-cell">{row.course}</span> },
              { key: 'state', header: t.status, renderCell: row => <Badge label={statusLabel(row.state as Status, locale)} variant={statusColors[row.state as Status]} /> },
              { key: 'deadline', header: t.deadline, renderCell: row => formatDate(row.deadline, locale, { day: 'numeric', month: 'short' }) },
            ]}
          />
        }
      </Card>
      <Card className="overview-panel deadline-panel" padding={0}>
        <div className="panel-heading">
          <div><Heading level={2}>{t.next}</Heading><Text className="panel-description">{t.nextDescription}</Text></div>
          <span className="metric-icon lilac" aria-hidden="true"><Icon icon={CalendarDays} size="sm" /></span>
        </div>
        {deadlines.length === 0 ? <Text className="panel-empty">{t.noDeadlines}</Text> :
          <ul className="deadline-list">
            {deadlines.slice(0, 4).map(app => {
              const course = state.courses.find(item => item.id === app.courseId);
              const learner = state.learners.find(item => item.id === app.learnerId);
              const days = calendarDifference(app.deadline, today);
              const countdown = days === 0 ? t.today : `${number.format(days)} ${days === 1 ? t.day : t.days}`;
              return <li key={app.id}>
                <div className={`date-tile${days <= 7 ? ' date-soon' : ''}`}>
                  <strong>{formatDate(app.deadline, locale, { day: 'numeric' })}</strong>
                  <span>{formatDate(app.deadline, locale, { month: 'short' })}</span>
                </div>
                <div className="deadline-details">
                  <Button className="cell-link" label={learner?.name ?? t.view} variant="ghost" size="sm" onClick={() => onCase(app.id)} />
                  <span>{(locale === 'ar' ? course?.titleAr : course?.title) || course?.title || countdown}</span>
                </div>
                <Badge variant={days <= 7 ? 'warning' : 'neutral'} label={countdown} />
              </li>;
            })}
          </ul>
        }
      </Card>
    </div>
  </div>;
}

export function visibleNotices(state: State, role: Role) {
  return state.notices.filter(item => item.role === role && (role === 'staff' || item.learnerId === state.learnerId));
}

type NoticeProps = { state: State; role: Role; locale: Locale; onReadAll: () => void; onOpen: (item: Notice) => void };
export function Notifications({ state, role, locale, onReadAll, onOpen }: NoticeProps) {
  const t = labels[locale];
  const notices = visibleNotices(state, role).sort((a, b) => b.at.localeCompare(a.at));
  const localeArrow = locale === 'ar' ? ArrowLeft : ArrowRight;
  return <div className="notifications-page">
    <div className="page-heading">
      <div><Heading level={1}>{t.notifications}</Heading><Text>{t.noticeDescription}</Text></div>
      <Button label={t.markRead} variant="secondary" isDisabled={!notices.some(item => !item.read)} onClick={onReadAll} />
    </div>
    <Card className="overview-panel" padding={0}>
      {notices.length === 0 ? <div className="panel-empty"><Icon icon={Bell} /><Text>{t.emptyNotices}</Text></div> :
        <ul className="notice-list">{notices.map(notice => {
          const learner = state.learners.find(item => item.id === notice.learnerId);
          const title = notice.type === 'placement' ? t.placementNotice :
            notice.type === 'reminder' ? t.reminderNotice :
            notice.type === 'document' ? (role === 'staff' ? t.docStaff : t.docStudent) :
            notice.detail === 'applied' ? t.applicationStarted :
            notice.detail === 'processing' ? t.inReview :
            notice.detail === 'submitted' ? t.submitted : t.offer;
          const description = notice.type === 'document' ? documentLabel(notice.detail as Parameters<typeof documentLabel>[0], locale) :
            notice.type === 'reminder' ? formatDate(notice.detail, locale) : learner?.name;
          return <li className={!notice.read ? 'notice-unread' : undefined} key={notice.id}>
            <span className={`metric-icon ${notice.type === 'placement' ? 'green' : notice.type === 'reminder' ? 'amber' : 'lilac'}`}><Icon icon={notice.type === 'document' ? FileText : notice.type === 'placement' ? CheckCircle2 : Bell} size="sm" /></span>
            <div className="notice-main"><strong>{title}</strong><span>{description}</span></div>
            <span className="notice-time">{formatDate(notice.at, locale)}</span>
            <Button label={t.view} isIconOnly icon={<Icon icon={localeArrow} size="sm" />} size="sm" variant="ghost" onClick={() => onOpen(notice)} />
          </li>;
        })}</ul>
      }
    </Card>
  </div>;
}
