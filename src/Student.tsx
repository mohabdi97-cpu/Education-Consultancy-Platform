import { useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Selector } from '@astryxdesign/core/Selector';
import { Step, Stepper } from '@astryxdesign/core/Stepper';
import { Text } from '@astryxdesign/core/Text';
import {
  ArrowUpRight, BookOpen, CalendarDays, Check, CircleHelp, Clock3,
  FileCheck2, FileText, GraduationCap, Paperclip, ShieldCheck, Upload,
} from 'lucide-react';
import {
  DOCUMENT_KINDS, documentLabel, formatDate, isPlacementConfirmed, statusLabel,
  type Application, type Attachment, type CaseEvent, type Course, type DocumentKind,
  type DocumentRequest, type Locale, type Result, type State, type Status,
} from './types';
import './student.css';

interface StudentProps {
  state: State;
  locale: Locale;
  onAttach: (appId: string, attachment: Attachment) => Result;
  onBrowse: () => void;
  initialApplicationId?: string;
}

const copy = {
  en: {
    title: 'My applications', subtitle: 'Follow your applications and keep your documents up to date.',
    browse: 'Browse courses', select: 'Select application', noApplications: 'No applications yet',
    noApplicationsBody: 'Explore partner courses and start an application to see it here.',
    deadline: 'Application deadline', applied: 'Application started', course: 'University course',
    applicationProgress: 'Application progress', stages: ['Received', 'In review', 'With university', 'Decision', 'Placement'],
    next: 'Next action', attach: 'Attach document', add: 'Add document',
    requested: 'Document requested', requestSingle: 'Your admissions team asked for another document.',
    requests: 'Document requests', nothingOutstanding: 'No outstanding documents',
    awaiting: 'Your admissions team will review your application and let you know if anything is needed.',
    withUniversity: 'Your application is with the university. Check here for the decision.',
    offer: 'The university made an offer. Your placement is pending the deposit and visa documentation below.',
    declined: 'A decision has been recorded. You can explore other courses or speak to your admissions team.',
    placed: 'Your deposit and visa documentation have been recorded. Your placement is confirmed.',
    documents: 'Your documents', file: 'File', received: 'Received', noFiles: 'No documents attached yet.',
    noRequests: 'Your admissions team’s document requests will appear here.',
    history: 'Application activity', placement: 'Placement checklist',
    placementNote: 'Your admissions team records both checks before a placement is confirmed.',
    deposit: 'Initial deposit paid', visa: 'CAS or school visa invitation issued',
    confirmed: 'Confirmed', pending: 'Pending', complete: 'Recorded', outstanding: 'Outstanding',
    uploadTitle: 'Attach a document', uploadSubtitle: 'Use a sample file for this demonstration.',
    fileKind: 'Document type', sample: 'Use sample file', selectFile: 'Choose a sample file',
    fileTypes: 'PDF, PNG or JPG up to 10 MB. This demo saves the file name and size.',
    cancel: 'Cancel', attached: 'Document added to this application.', noChoice: 'Choose a document to attach.',
    cas: 'CAS', schoolVisa: 'School visa invitation', unavailableCourse: 'Course unavailable',
  },
  ar: {
    title: 'طلباتي', subtitle: 'تابع طلباتك وحافظ على تحديث مستنداتك.',
    browse: 'تصفح الدورات', select: 'اختر الطلب', noApplications: 'لا توجد طلبات بعد',
    noApplicationsBody: 'تصفح دورات الجامعات الشريكة وابدأ طلباً ليظهر هنا.',
    deadline: 'الموعد النهائي للتقديم', applied: 'تاريخ بدء الطلب', course: 'البرنامج الجامعي',
    applicationProgress: 'تقدم الطلب', stages: ['تم الاستلام', 'قيد المراجعة', 'لدى الجامعة', 'القرار', 'المقعد الدراسي'],
    next: 'الإجراء التالي', attach: 'إرفاق مستند', add: 'إضافة مستند',
    requested: 'مستند مطلوب', requestSingle: 'طلب فريق القبول مستنداً إضافياً.',
    requests: 'طلبات المستندات', nothingOutstanding: 'لا توجد مستندات مطلوبة',
    awaiting: 'سيراجع فريق القبول طلبك ويخبرك إذا احتاج إلى أي معلومات إضافية.',
    withUniversity: 'طلبك لدى الجامعة. تابع هذه الصفحة للاطلاع على القرار.',
    offer: 'قدمت الجامعة عرضاً. يتوقف تأكيد مقعدك على الدفعة الأولية ووثائق التأشيرة الموضحة أدناه.',
    declined: 'تم تسجيل القرار. يمكنك تصفح برامج أخرى أو التواصل مع فريق القبول.',
    placed: 'تم تسجيل الدفعة وصدور وثيقة التأشيرة، وأُكّد مقعدك الدراسي.',
    documents: 'مستنداتك', file: 'الملف', received: 'تم الاستلام', noFiles: 'لم تُرفق مستندات بعد.',
    noRequests: 'ستظهر هنا طلبات المستندات من فريق القبول.',
    history: 'سجل نشاط الطلب', placement: 'متطلبات تأكيد المقعد',
    placementNote: 'يسجّل فريق القبول الشرطين قبل تأكيد المقعد الدراسي.',
    deposit: 'سُددت الدفعة الأولية', visa: 'صدرت وثيقة CAS أو دعوة التأشيرة',
    confirmed: 'مؤكد', pending: 'قيد الانتظار', complete: 'مسجّل', outstanding: 'مطلوب',
    uploadTitle: 'إرفاق مستند', uploadSubtitle: 'استخدم ملفاً نموذجياً لهذا العرض.',
    fileKind: 'نوع المستند', sample: 'استخدام ملف نموذجي', selectFile: 'اختر ملفاً نموذجياً',
    fileTypes: 'ملفات PDF أو PNG أو JPG حتى 10 ميغابايت. يحفظ العرض اسم الملف وحجمه.',
    cancel: 'إلغاء', attached: 'أُضيف المستند إلى هذا الطلب.', noChoice: 'اختر المستند الذي تريد إرفاقه.',
    cas: 'تأكيد القبول للدراسة (CAS)', schoolVisa: 'دعوة تأشيرة من المؤسسة', unavailableCourse: 'البرنامج غير متاح',
  },
} as const;

const eventLabels: Record<CaseEvent['type'], Record<Locale, string>> = {
  applied: { en: 'Application started', ar: 'بدأ الطلب' },
  review: { en: 'Admissions review started', ar: 'بدأت مراجعة القبول' },
  request: { en: 'Additional document requested', ar: 'طُلب مستند إضافي' },
  document: { en: 'Document attached', ar: 'أُرفق مستند' },
  submitted: { en: 'Submitted to the university', ar: 'أُرسل الطلب إلى الجامعة' },
  successful: { en: 'University offer recorded', ar: 'سُجّل عرض الجامعة' },
  failed: { en: 'Unsuccessful decision recorded', ar: 'سُجّل قرار عدم القبول' },
  deposit: { en: 'Initial deposit recorded', ar: 'سُجّلت الدفعة الأولية' },
  visa: { en: 'Visa documentation recorded', ar: 'سُجّلت وثيقة التأشيرة' },
  officer: { en: 'Admissions officer assigned', ar: 'عُيّن مسؤول القبول' },
  deadline: { en: 'Application deadline updated', ar: 'حُدّث الموعد النهائي' },
};

const statusTone = { pending: 'warning', processing: 'purple', successful: 'success', failed: 'error' } as const satisfies Record<Status, string>;

function courseTitle(course: Course | undefined, locale: Locale) {
  return (locale === 'ar' && course?.titleAr ? course.titleAr : course?.title) || copy[locale].unavailableCourse;
}

function requestNote(note: string, locale: Locale) {
  if (locale === 'ar' && note === 'Please add the latest official record of your secondary school grades.') {
    return 'يرجى إضافة آخر سجل رسمي لدرجاتك في المرحلة الثانوية.';
  }
  return note;
}

function activeStep(app: Application) {
  if (isPlacementConfirmed(app)) return 4;
  if (app.status === 'successful' || app.status === 'failed') return 3;
  if (app.externalSubmittedAt) return 2;
  return app.status === 'processing' ? 1 : 0;
}

function nextMessage(app: Application, locale: Locale) {
  const words = copy[locale];
  if (isPlacementConfirmed(app)) return words.placed;
  if (app.status === 'successful') return words.offer;
  if (app.status === 'failed') return words.declined;
  return app.externalSubmittedAt ? words.withUniversity : words.awaiting;
}

export function Student({ state, locale, onAttach, onBrowse, initialApplicationId }: StudentProps) {
  const words = copy[locale];
  const [selection, setSelection] = useState(initialApplicationId ?? '');
  const applications = state.applications
    .filter((app) => app.learnerId === state.learnerId)
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  const application = applications.find((app) => app.id === selection) ?? applications[0];
  const course = state.courses.find((item) => item.id === application?.courseId);

  return (
    <div className="student-page">
      <header className="page-heading student-page-heading">
        <div>
          <Heading level={1} className="page-title">{words.title}</Heading>
          <Text as="p" type="supporting" className="page-subtitle">{words.subtitle}</Text>
        </div>
        <Button label={words.browse} variant="secondary" icon={<Icon icon={BookOpen} size="sm" color="inherit" />} onClick={onBrowse} />
      </header>
      {applications.length > 1 ? (
        <div className="student-application-select">
          <Selector
            label={words.select}
            value={application?.id}
            options={applications.map((app) => ({
              value: app.id,
              label: `${courseTitle(state.courses.find((item) => item.id === app.courseId), locale)} · ${statusLabel(app.status, locale)}`,
            }))}
            width="100%"
            onChange={setSelection}
          />
        </div>
      ) : null}
      {application ? (
        <ApplicationDetail key={application.id} app={application} course={course} locale={locale} onAttach={onAttach} />
      ) : (
        <Card padding={8} className="student-card">
          <EmptyState
            title={words.noApplications}
            description={words.noApplicationsBody}
            icon={<Icon icon={GraduationCap} size="lg" color="accent" />}
            actions={<Button label={words.browse} variant="primary" onClick={onBrowse} />}
          />
        </Card>
      )}
    </div>
  );
}

function ApplicationDetail({ app, course, locale, onAttach }: {
  app: Application;
  course?: Course;
  locale: Locale;
  onAttach: StudentProps['onAttach'];
}) {
  const words = copy[locale];
  const [attachment, setAttachment] = useState<{ request?: DocumentRequest }>();
  const [attached, setAttached] = useState(false);
  const outstanding = app.requests.find((request) => !request.documentId);
  const university = locale === 'ar' ? course?.universityAr || course?.university : course?.university;
  const visaLabel = app.visaKind === 'CAS' ? words.cas : app.visaKind ? words.schoolVisa : undefined;
  const isConfirmed = isPlacementConfirmed(app);
  const events = [...app.events].sort((a, b) => b.at.localeCompare(a.at));
  const canAttach = app.status === 'pending' || app.status === 'processing';

  function attachDocument(file: Attachment) {
    const result = onAttach(app.id, file);
    if (result.ok) {
      setAttachment(undefined);
      setAttached(true);
    }
    return result;
  }

  return (
    <>
      <Card padding={6} className="student-card student-application-hero">
        <div className="student-hero-head">
          <div className="student-hero-body">
            <div className="student-icon-tile student-icon-lg"><Icon icon={GraduationCap} size="lg" color="inherit" /></div>
            <div className="student-heading-stack">
              <Text type="supporting">{university || words.course}</Text>
              <Heading level={2} className="student-course-title">{courseTitle(course, locale)}</Heading>
            </div>
          </div>
          <Badge label={statusLabel(app.status, locale)} variant={statusTone[app.status]} />
        </div>
        <div className="student-hero-meta">
          <div><Icon icon={CalendarDays} size="sm" color="accent" /><span>{words.deadline} <b>{formatDate(app.deadline, locale)}</b></span></div>
          <div><Icon icon={Clock3} size="sm" color="accent" /><span>{words.applied} <b>{formatDate(app.appliedAt, locale)}</b></span></div>
        </div>
        <div className="student-progress">
          <Stepper activeStep={activeStep(app)} label={words.applicationProgress} orientation="horizontal" indicatorPosition="on-track">
            {words.stages.map((label, index) => (
              <Step key={label} step={index} label={label} status={index === 3 && app.status === 'failed' ? 'error' : index === 4 && isConfirmed ? 'success' : undefined} />
            ))}
          </Stepper>
        </div>
      </Card>

      {attached ? (
        <Banner status="success" title={words.attached} isDismissable onDismiss={() => setAttached(false)} />
      ) : null}

      {outstanding && canAttach ? (
        <Banner
          status="warning"
          title={`${words.next} · ${documentLabel(outstanding.kind, locale)}`}
          description={requestNote(outstanding.note, locale) || words.requestSingle}
          endContent={<Button label={words.attach} variant="secondary" icon={<Icon icon={Upload} size="sm" color="inherit" />} onClick={() => setAttachment({ request: outstanding })} />}
        />
      ) : (
        <Card padding={4} variant="muted" className="student-next-card">
          <div className="student-inline">
            <div className="student-icon-tile"><Icon icon={isConfirmed ? ShieldCheck : CircleHelp} size="sm" color="inherit" /></div>
            <div className="student-heading-stack">
              <Text weight="semibold">{isConfirmed ? words.confirmed : words.next}</Text>
              <Text type="supporting" as="p">{nextMessage(app, locale)}</Text>
            </div>
          </div>
        </Card>
      )}

      <div className="student-detail-grid">
        <div className="student-panel-stack">
          <Card padding={5} className="student-card">
            <div className="student-panel-heading">
              <Heading level={3} className="section-title">{words.requests}</Heading>
              {outstanding ? <Badge variant="warning" label={app.requests.filter((request) => !request.documentId).length} /> : null}
            </div>
            {app.requests.length ? (
              <ul className="student-list">
                {app.requests.map((request) => (
                  <li key={request.id} className="student-list-row">
                    <div className="student-inline">
                      <div className="student-icon-tile"><Icon icon={request.documentId ? FileCheck2 : FileText} size="sm" color="inherit" /></div>
                      <div className="student-heading-stack">
                        <Text weight="semibold">{documentLabel(request.kind, locale)}</Text>
                        {request.note ? <Text type="supporting" as="p" className="student-wrap">{requestNote(request.note, locale)}</Text> : null}
                        <Text type="supporting">{formatDate(request.requestedAt, locale)}</Text>
                      </div>
                    </div>
                    {request.documentId ? <Badge variant="success" label={words.received} /> : canAttach ? (
                      <Button label={words.attach} size="sm" variant="secondary" onClick={() => setAttachment({ request })} />
                    ) : <Badge variant="neutral" label={words.outstanding} />}
                  </li>
                ))}
              </ul>
            ) : <Text type="supporting" as="p">{words.noRequests}</Text>}
          </Card>

          <Card padding={5} className="student-card">
            <div className="student-panel-heading">
              <Heading level={3} className="section-title">{words.documents}</Heading>
              {canAttach ? <Button label={words.add} size="sm" variant="secondary" icon={<Icon icon={Paperclip} size="sm" color="inherit" />} onClick={() => setAttachment({})} /> : null}
            </div>
            {app.documents.length ? (
              <ul className="student-list">
                {app.documents.map((document) => (
                  <li key={document.id} className="student-list-row">
                    <div className="student-inline">
                      <div className="student-icon-tile"><Icon icon={FileText} size="sm" color="inherit" /></div>
                      <div className="student-heading-stack">
                        <Text weight="semibold">{documentLabel(document.kind, locale)}</Text>
                        <Text type="supporting" className="student-wrap"><bdi>{document.fileName}</bdi></Text>
                      </div>
                    </div>
                    <Text type="supporting" className="student-row-date">{formatDate(document.addedAt, locale)}</Text>
                  </li>
                ))}
              </ul>
            ) : <Text type="supporting" as="p">{words.noFiles}</Text>}
          </Card>
        </div>

        <div className="student-panel-stack">
          <Card padding={5} className="student-card">
            <div className="student-panel-heading">
              <Heading level={3} className="section-title">{words.placement}</Heading>
              <Badge variant={isConfirmed ? 'success' : 'neutral'} label={isConfirmed ? words.confirmed : words.pending} />
            </div>
            <Text as="p" type="supporting">{words.placementNote}</Text>
            <ul className="student-list student-placement-list">
              {[{ title: words.deposit, date: app.depositPaidAt }, { title: visaLabel || words.visa, date: app.visaIssuedAt }].map((check) => (
                <li className="student-list-row" key={check.title}>
                  <div className="student-inline">
                    <Icon icon={check.date ? Check : Clock3} size="sm" color={check.date ? 'success' : 'secondary'} />
                    <Text>{check.title}</Text>
                  </div>
                  <Text type="supporting" className="student-row-date">{check.date ? formatDate(check.date, locale) : words.pending}</Text>
                </li>
              ))}
            </ul>
          </Card>

          <Card padding={5} className="student-card">
            <div className="student-panel-heading">
              <Heading level={3} className="section-title">{words.history}</Heading>
              <Icon icon={Clock3} size="sm" color="secondary" />
            </div>
            <ol className="student-timeline">
              {events.map((event) => (
                <li key={event.id}>
                  <div className="student-timeline-dot" aria-hidden="true" />
                  <div className="student-heading-stack">
                    <Text weight="semibold">{eventLabels[event.type][locale]}</Text>
                    <Text type="supporting">{formatDate(event.at, locale)}</Text>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
      {attachment ? <AttachDialog locale={locale} request={attachment.request} onClose={() => setAttachment(undefined)} onSave={attachDocument} /> : null}
    </>
  );
}

function AttachDialog({ locale, request, onClose, onSave }: {
  locale: Locale;
  request?: DocumentRequest;
  onClose: () => void;
  onSave: (file: Attachment) => Result;
}) {
  const words = copy[locale];
  const [kind, setKind] = useState<DocumentKind>(request?.kind ?? 'Passport');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  function save(candidate: { name: string; size: number } | null) {
    if (!candidate) {
      setError(words.noChoice);
      return;
    }
    const result = onSave({ kind, name: candidate.name, size: candidate.size, requestId: request?.id });
    if (!result.ok) setError(locale === 'ar' ? result.messageAr : result.message);
  }

  return (
    <Dialog isOpen onOpenChange={(open) => { if (!open) onClose(); }} purpose="form" width={480}>
      <Layout
        header={<DialogHeader title={words.uploadTitle} subtitle={words.uploadSubtitle} onOpenChange={onClose} />}
        content={(
          <LayoutContent>
            <div className="student-dialog-fields">
              <Selector label={words.fileKind} options={DOCUMENT_KINDS.map((value) => ({ value, label: documentLabel(value, locale) }))} value={kind} onChange={(value) => setKind(value as DocumentKind)} isReadOnly={Boolean(request)} width="100%" />
              <FileInput label={words.selectFile} description={words.fileTypes} value={file} onChange={(value) => { setFile(Array.isArray(value) ? value[0] ?? null : value); setError(''); }} accept=".pdf,.png,.jpg,.jpeg" maxSize={10_000_000} mode="dropzone" width="100%" />
              {error ? <Banner status="error" title={error} /> : null}
            </div>
          </LayoutContent>
        )}
        footer={(
          <LayoutFooter hasDivider>
            <div className="student-dialog-actions">
              <Button label={words.cancel} variant="ghost" onClick={onClose} />
              <Button label={words.sample} variant="secondary" onClick={() => save({ name: `sample-${kind.toLowerCase().replaceAll(' ', '-')}.pdf`, size: 138 * 1024 })} />
              <Button label={words.attach} variant="primary" isDisabled={!file} icon={<Icon icon={ArrowUpRight} size="sm" color="inherit" />} onClick={() => save(file)} />
            </div>
          </LayoutFooter>
        )}
      />
    </Dialog>
  );
}
