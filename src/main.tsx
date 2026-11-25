import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Heading, Switch, Text } from '@astryxdesign/core';
import { Shell } from './Shell';
import { Notifications, Overview, visibleNotices } from './Overview';
import { Staff, Students } from './Staff';
import { Student } from './Student';
import { Catalogue } from './Catalogue';
import { createSeed } from './seed';
import { addCourse, addLearner, createApplication, loadState, refreshReminders, saveState, updateCase } from './workflow';
import type { Attachment, CaseCommand, Locale, Notice, Page, Result, Role, State } from './types';
import './styles.css';

const error: Result = { ok: false, message: 'This application is unavailable in this demo account.', messageAr: 'هذا الطلب غير متاح في الحساب التجريبي.' };

function storedLocale(): Locale {
  try {
    return localStorage.getItem('bridgeway-locale') === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

function App() {
  const [state, setState] = useState(loadState);
  const current = useRef(state);
  const [locale, setLocale] = useState(storedLocale);
  const [role, setRole] = useState<Role>('staff');
  const [page, setPage] = useState<Page>('overview');
  const [caseId, setCaseId] = useState<string>();
  const [confirmReset, setConfirmReset] = useState(false);
  const [persisted, setPersisted] = useState(true);
  const arabic = locale === 'ar';
  const t = (en: string, ar: string) => arabic ? ar : en;

  useEffect(() => {
    try {
      localStorage.setItem('bridgeway-locale', locale);
    } catch {
      // The active session still supports language switching.
    }
  }, [locale]);

  useEffect(() => {
    setPersisted(saveState(state));
  }, [state]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const updated = refreshReminders(current.current);
      if (updated.notices.length !== current.current.notices.length || updated.lastReminderCheck !== current.current.lastReminderCheck) {
        current.current = updated;
        setState(updated);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function patch(next: State) {
    current.current = next;
    setState(next);
  }

  function change(action: (data: State) => [State, Result]) {
    const [next, result] = action(current.current);
    if (result.ok) patch(next);
    return result;
  }

  function navigate(next: Page, selected?: string) {
    setCaseId(selected);
    setPage(next);
    setConfirmReset(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function switchRole(next: Role) {
    if (role === next) return;
    setRole(next);
    navigate(next === 'staff' ? 'overview' : 'applications');
  }

  function closeDocumentRequest(appId: string, attachment: Attachment) {
    if (role !== 'student' || !current.current.applications.some(app => app.id === appId && app.learnerId === current.current.learnerId)) return error;
    return change(data => updateCase(data, appId, { type: 'attach', attachment }));
  }

  function newApplication(learnerId: string, courseId: string) {
    const result = change(data => createApplication(data, learnerId, courseId));
    if (result.ok && role === 'student') {
      navigate('applications', current.current.applications[0].id);
    }
    return result;
  }

  function markNotices(read: (notice: Notice) => boolean) {
    patch({ ...current.current, notices: current.current.notices.map(item => read(item) ? { ...item, read: true } : item) });
  }

  const notices = visibleNotices(state, role);
  let content;
  if (page === 'catalogue') {
    content = <Catalogue
      state={state} locale={locale} role={role}
      onAddCourse={course => role === 'staff' ? change(data => addCourse(data, course)) : error}
      onApply={course => newApplication(state.learnerId, course)}
    />;
  } else if (page === 'notifications') {
    content = <Notifications
      state={state} role={role} locale={locale}
      onReadAll={() => markNotices(item => notices.some(visible => visible.id === item.id))}
      onOpen={item => { markNotices(notice => notice.id === item.id); navigate('applications', item.applicationId); }}
    />;
  } else if (page === 'settings') {
    content = <div className="settings-page">
      <div className="page-heading">
        <div><Heading level={1}>{t('Settings', 'الإعدادات')}</Heading><Text>{t('Manage demo preferences and restore sample records.', 'إدارة التفضيلات واستعادة السجلات التجريبية.')}</Text></div>
      </div>
      <Card className="overview-panel" padding={0}>
        <div className="settings-card-content">
          <Heading level={2}>{t('Notifications', 'الإشعارات')}</Heading>
          <Switch
            label={t('Email notification preference', 'تفضيل الإشعارات بالبريد الإلكتروني')}
            description={t('Your preference is saved. Email delivery is simulated in this demo.', 'يُحفظ تفضيلك. إرسال البريد الإلكتروني محاكاة في هذه النسخة التجريبية.')}
            value={state.emailOptIn}
            onChange={value => patch({ ...current.current, emailOptIn: value })}
          />
        </div>
      </Card>
      <Card className="overview-panel" padding={0}>
        <div className="settings-card-content">
          <Heading level={2}>{t('Sample records', 'السجلات التجريبية')}</Heading>
          <p>{t('This presentation uses fictional data. Changes stay in this browser. Please use sample files only.', 'يستخدم هذا العرض بيانات وهمية. تبقى التغييرات في هذا المتصفح. يرجى استخدام ملفات تجريبية فقط.')}</p>
          {confirmReset && <Text>{t('Restore the original sample records and replace your demo changes?', 'استعادة السجلات التجريبية الأصلية واستبدال تغييراتك؟')}</Text>}
          <div className="settings-actions">
            {confirmReset ? <>
              <Button label={t('Restore sample records', 'استعادة السجلات التجريبية')} variant="destructive" onClick={() => { patch(refreshReminders(createSeed())); setConfirmReset(false); }} />
              <Button label={t('Cancel', 'إلغاء')} variant="secondary" onClick={() => setConfirmReset(false)} />
            </> : <Button label={t('Reset demo', 'إعادة ضبط العرض')} variant="secondary" onClick={() => setConfirmReset(true)} />}
          </div>
        </div>
      </Card>
    </div>;
  } else if (role === 'student') {
    content = <Student key={caseId || 'student'} initialApplicationId={caseId} state={state} locale={locale} onAttach={closeDocumentRequest} onBrowse={() => navigate('catalogue')} />;
  } else if (page === 'applications') {
    content = <Staff
      key={caseId || 'staff'} initialApplicationId={caseId} state={state} locale={locale}
      onCommand={(appId: string, command: CaseCommand) => change(data => updateCase(data, appId, command))}
      onCreateApplication={newApplication}
    />;
  } else if (page === 'students') {
    content = <Students state={state} locale={locale} onAddLearner={learner => change(data => addLearner(data, learner))} />;
  } else {
    content = <Overview state={state} locale={locale} onPage={navigate} onCase={id => navigate('applications', id)} />;
  }

  return <Shell locale={locale} role={role} page={page} onLocale={setLocale} onRole={switchRole} onPage={navigate} unread={notices.filter(item => !item.read).length}>
    {!persisted && <Text role="status">{t('Browser storage is unavailable. Changes last until you close this page.', 'تخزين المتصفح غير متاح. تستمر التغييرات حتى إغلاق الصفحة.')}</Text>}
    {content}
  </Shell>;
}

createRoot(document.getElementById('root')!).render(<App />);
