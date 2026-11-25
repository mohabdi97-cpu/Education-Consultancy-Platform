import { useId, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ArrowRight, BookOpen, Check, Clock3, GraduationCap, MapPin, Plus, Search, SlidersHorizontal, University } from 'lucide-react';
import { LEVELS, levelLabel, type Course, type Level, type Locale, type Result, type Role, type State } from './types';
import './student.css';

interface CatalogueProps {
  state: State;
  locale: Locale;
  role: Role;
  onAddCourse: (course: Omit<Course, 'id'>) => Result;
  onApply: (courseId: string) => Result;
}

const copy = {
  en: {
    title: 'Course catalogue', studentTitle: 'Explore courses',
    subtitle: 'Manage partner universities and study programmes.',
    studentSubtitle: 'Find a programme that fits your next step, from English language courses to PhD study.',
    add: 'Add course', search: 'Search courses', searchHint: 'Course, university or subject',
    level: 'Study level', country: 'Country', city: 'City', subject: 'Subject', duration: 'Duration',
    tuition: 'Tuition fees', allLevels: 'All study levels', allCountries: 'All countries',
    allSubjects: 'All subjects', allDurations: 'Any duration', allFees: 'Any tuition',
    filterMore: 'More filters', filterLess: 'Fewer filters', clear: 'Clear filters',
    noResults: 'No courses match these filters', noResultsBody: 'Try a different search or clear the filters to see all courses.',
    noCourses: 'No courses added yet', noCoursesStaff: 'Add your first course to make it available in the catalogue.',
    noCoursesStudent: 'Partner courses will appear here as they are added.', view: 'View course',
    alreadyApplied: 'Application started', apply: 'Apply for this course', close: 'Close',
    cancel: 'Cancel', addTitle: 'Add a course', save: 'Save course', saved: 'Course added to the catalogue.',
    entry: 'Entry requirements', noRequirements: 'Ask the admissions team about the entry requirements for this course.',
    addSubtitle: 'Enter programme details and select or add the partner university.',
    enterUniversity: 'Choose a university', newUniversity: 'Add a university',
    university: 'University name', universityAr: 'University name in Arabic',
    courseTitle: 'Course title', courseTitleAr: 'Course title in Arabic',
    currency: 'Currency', requirementsAr: 'Requirements in Arabic',
    required: 'Enter a university, course title, location, subject, duration, entry requirements and valid tuition fee.',
    upTo: 'Up to', above: 'Above', sampleFee: 'Published tuition',
  },
  ar: {
    title: 'دليل البرامج', studentTitle: 'استكشف البرامج',
    subtitle: 'أدر الجامعات الشريكة والبرامج الدراسية.',
    studentSubtitle: 'اعثر على البرنامج المناسب لخطوتك التالية، من دورات اللغة الإنجليزية إلى الدكتوراه.',
    add: 'إضافة برنامج', search: 'ابحث عن برامج', searchHint: 'البرنامج أو الجامعة أو التخصص',
    level: 'المستوى الدراسي', country: 'الدولة', city: 'المدينة', subject: 'التخصص', duration: 'المدة',
    tuition: 'الرسوم الدراسية', allLevels: 'جميع المستويات', allCountries: 'جميع الدول',
    allSubjects: 'جميع التخصصات', allDurations: 'أي مدة', allFees: 'أي رسوم',
    filterMore: 'المزيد من عوامل التصفية', filterLess: 'عرض عوامل تصفية أقل', clear: 'مسح عوامل التصفية',
    noResults: 'لا توجد برامج تطابق هذه الخيارات', noResultsBody: 'جرّب بحثاً مختلفاً أو امسح عوامل التصفية لعرض جميع البرامج.',
    noCourses: 'لم تُضف برامج بعد', noCoursesStaff: 'أضف البرنامج الأول ليصبح متاحاً في الدليل.',
    noCoursesStudent: 'ستظهر برامج الجامعات الشريكة هنا عند إضافتها.', view: 'عرض البرنامج',
    alreadyApplied: 'بدأت طلباً', apply: 'قدّم لهذا البرنامج', close: 'إغلاق',
    cancel: 'إلغاء', addTitle: 'إضافة برنامج', save: 'حفظ البرنامج', saved: 'أُضيف البرنامج إلى الدليل.',
    entry: 'شروط القبول', noRequirements: 'تواصل مع فريق القبول للاستفسار عن شروط هذا البرنامج.',
    addSubtitle: 'أدخل تفاصيل البرنامج واختر الجامعة الشريكة أو أضفها.',
    enterUniversity: 'اختر الجامعة', newUniversity: 'إضافة جامعة',
    university: 'اسم الجامعة', universityAr: 'اسم الجامعة بالعربية',
    courseTitle: 'اسم البرنامج', courseTitleAr: 'اسم البرنامج بالعربية',
    currency: 'العملة', requirementsAr: 'شروط القبول بالعربية',
    required: 'أدخل الجامعة واسم البرنامج والموقع والتخصص والمدة وشروط القبول والرسوم الدراسية الصحيحة.',
    upTo: 'حتى', above: 'أكثر من', sampleFee: 'الرسوم المعلنة',
  },
} as const;

const arabicLabels: Record<string, string> = {
  'United Kingdom': 'المملكة المتحدة', 'United States': 'الولايات المتحدة', Canada: 'كندا',
  Australia: 'أستراليا', Ireland: 'أيرلندا', Germany: 'ألمانيا', London: 'لندن', Manchester: 'مانشستر',
  Leeds: 'ليدز', Dublin: 'دبلن', Languages: 'اللغات', 'General Studies': 'الدراسات العامة',
  Bristol: 'بريستول', Birmingham: 'برمنغهام', Edinburgh: 'إدنبرة', Toronto: 'تورونتو',
  'Computer Science': 'علوم الحاسوب', Computing: 'الحوسبة', Business: 'الأعمال',
  Engineering: 'الهندسة', Education: 'التعليم', 'English language': 'اللغة الإنجليزية',
  'English Language': 'اللغة الإنجليزية', 'Academic English': 'اللغة الإنجليزية الأكاديمية',
  'Health Sciences': 'العلوم الصحية', 'Data Science': 'علوم البيانات', Arts: 'الفنون',
};

const levelTone = { 'English language': 'teal', Foundation: 'yellow', Undergraduate: 'purple', Postgraduate: 'blue', PhD: 'pink' } as const satisfies Record<Level, string>;
const filterDefault = { search: '', level: '', country: '', subject: '', duration: '', feeBand: '' };
const currencies = ['GBP', 'USD', 'EUR', 'CAD', 'AUD'];

function labelFor(value: string, locale: Locale) {
  return locale === 'ar' ? arabicLabels[value] ?? value : value;
}

function universityName(course: Course, locale: Locale) {
  return locale === 'ar' ? course.universityAr || course.university : course.university;
}

function titleFor(course: Course, locale: Locale) {
  return locale === 'ar' ? course.titleAr || course.title : course.title;
}

function feeText(fee: number, currency: string, locale: Locale) {
  if (!/^[A-Z]{3}$/.test(currency)) return `${new Intl.NumberFormat(locale).format(fee)} ${currency}`;
  return new Intl.NumberFormat(locale === 'ar' ? 'ar' : 'en-GB', {
    style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(fee);
}

function durationText(duration: string, locale: Locale) {
  if (locale === 'en') return duration;
  const match = duration.trim().match(/^([\d.]+)\s+(weeks?|months?|years?)$/i);
  if (!match) return duration;
  const units = { week: 'week', weeks: 'week', month: 'month', months: 'month', year: 'year', years: 'year' } as const;
  const unit = units[match[2].toLowerCase() as keyof typeof units];
  return new Intl.NumberFormat('ar', { style: 'unit', unit, unitDisplay: 'long' }).format(Number(match[1]));
}

export function Catalogue({ state, locale, role, onAddCourse, onApply }: CatalogueProps) {
  const words = copy[locale];
  const isStaff = role === 'staff';
  const [filters, setFilters] = useState(filterDefault);
  const [moreFilters, setMoreFilters] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const search = filters.search.trim().toLocaleLowerCase(locale);
  const [feeCurrency, feeBand] = filters.feeBand.split(':');
  const [minimumFee, maximumFee] = (feeBand || '0-Infinity').split('-').map(Number);
  const selectedCourse = state.courses.find((course) => course.id === selectedCourseId);
  const applications = new Set(state.applications.filter((app) => app.learnerId === state.learnerId).map((app) => app.courseId));
  const filteredCourses = state.courses.filter((course) => (
    (!filters.level || filters.level === course.level) &&
    (!filters.country || filters.country === course.country) &&
    (!filters.subject || filters.subject === course.subject) &&
    (!filters.duration || filters.duration === course.duration) &&
    (!filters.feeBand || (course.currency === feeCurrency && course.fee >= minimumFee && course.fee <= maximumFee)) &&
    (!search || [course.title, course.titleAr, course.university, course.universityAr, course.city, course.subject, labelFor(course.subject, locale)]
      .some((term) => term.toLocaleLowerCase(locale).includes(search)))
  ));
  const localizedCount = new Intl.NumberFormat(locale).format(filteredCourses.length);
  const resultLabel = locale === 'ar' ? `البرامج المعروضة: ${localizedCount}` : `${localizedCount} ${filteredCourses.length === 1 ? 'course' : 'courses'}`;
  const anyFilters = Object.values(filters).some(Boolean);
  const levelOptions = [{ value: '', label: words.allLevels }, ...LEVELS.map((value) => ({ value, label: levelLabel(value, locale) }))];
  const countryOptions = [{ value: '', label: words.allCountries }, ...[...new Set(state.courses.map((course) => course.country))].sort().map((value) => ({ value, label: labelFor(value, locale) }))];
  const subjectOptions = [{ value: '', label: words.allSubjects }, ...[...new Set(state.courses.map((course) => course.subject))].sort().map((value) => ({ value, label: labelFor(value, locale) }))];
  const durationOptions = [{ value: '', label: words.allDurations }, ...[...new Set(state.courses.map((course) => course.duration))].map((value) => ({ value, label: durationText(value, locale) }))];
  const feeOptions = [
    { value: '', label: words.allFees },
    ...[...new Set(state.courses.map((course) => course.currency))].flatMap((currency) => [
      { value: `${currency}:0-15000`, label: `${words.upTo} ${feeText(15000, currency, locale)}` },
      { value: `${currency}:15000.01-25000`, label: `${feeText(15000, currency, locale)} – ${feeText(25000, currency, locale)}` },
      { value: `${currency}:25000.01-Infinity`, label: `${words.above} ${feeText(25000, currency, locale)}` },
    ]),
  ];

  function changeFilter<K extends keyof typeof filterDefault>(key: K, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function addCourse(course: Omit<Course, 'id'>) {
    const result = onAddCourse(course);
    if (result.ok) {
      setAddOpen(false);
      setFilters(filterDefault);
      setSaved(true);
    }
    return result;
  }

  return (
    <div className="catalogue-page">
      <header className="page-heading student-page-heading">
        <div>
          <Heading level={1} className="page-title">{isStaff ? words.title : words.studentTitle}</Heading>
          <Text as="p" type="supporting" className="page-subtitle">{isStaff ? words.subtitle : words.studentSubtitle}</Text>
        </div>
        {isStaff ? <Button label={words.add} variant="primary" size="lg" icon={<Icon icon={Plus} size="sm" color="inherit" />} onClick={() => setAddOpen(true)} /> : null}
      </header>

      {saved ? <Banner status="success" title={words.saved} isDismissable onDismiss={() => setSaved(false)} /> : null}

      <Card padding={4} className="student-card catalogue-filters">
        <div className="catalogue-filter-row">
          <TextInput type="search" label={words.search} isLabelHidden placeholder={words.searchHint} value={filters.search} onChange={(value) => changeFilter('search', value)} startIcon={Search} hasClear width="100%" />
          <Selector label={words.level} isLabelHidden value={filters.level} options={levelOptions} onChange={(value) => changeFilter('level', value)} width="100%" />
          <Selector label={words.country} isLabelHidden value={filters.country} options={countryOptions} onChange={(value) => changeFilter('country', value)} width="100%" />
          <Button label={moreFilters ? words.filterLess : words.filterMore} aria-expanded={moreFilters} variant="secondary" icon={<Icon icon={SlidersHorizontal} size="sm" color="inherit" />} onClick={() => setMoreFilters((open) => !open)} />
        </div>
        {moreFilters ? (
          <div className="catalogue-filter-extra">
            <Selector label={words.subject} value={filters.subject} options={subjectOptions} onChange={(value) => changeFilter('subject', value)} width="100%" />
            <Selector label={words.duration} value={filters.duration} options={durationOptions} onChange={(value) => changeFilter('duration', value)} width="100%" />
            <Selector label={words.tuition} value={filters.feeBand} options={feeOptions} onChange={(value) => changeFilter('feeBand', value)} width="100%" />
          </div>
        ) : null}
      </Card>

      <div className="catalogue-results">
        <Text type="supporting" aria-live="polite">{resultLabel}</Text>
        {anyFilters ? <Button label={words.clear} variant="ghost" size="sm" onClick={() => setFilters(filterDefault)} /> : null}
      </div>

      {filteredCourses.length ? (
        <div className="catalogue-cards">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} locale={locale} applied={!isStaff && applications.has(course.id)} onOpen={() => setSelectedCourseId(course.id)} />
          ))}
        </div>
      ) : (
        <Card padding={8} className="student-card">
          <EmptyState
            title={state.courses.length ? words.noResults : words.noCourses}
            description={state.courses.length ? words.noResultsBody : isStaff ? words.noCoursesStaff : words.noCoursesStudent}
            icon={<Icon icon={state.courses.length ? Search : BookOpen} size="lg" color="accent" />}
            actions={state.courses.length ? <Button label={words.clear} variant="secondary" onClick={() => setFilters(filterDefault)} /> : isStaff ? <Button label={words.add} variant="primary" onClick={() => setAddOpen(true)} /> : undefined}
          />
        </Card>
      )}

      {addOpen && isStaff ? <AddCourseDialog locale={locale} courses={state.courses} onClose={() => setAddOpen(false)} onSave={addCourse} /> : null}
      {selectedCourse ? (
        <CourseDialog key={selectedCourse.id} course={selectedCourse} locale={locale} role={role} applied={applications.has(selectedCourse.id)} onClose={() => setSelectedCourseId('')} onApply={onApply} />
      ) : null}
    </div>
  );
}

function CourseCard({ course, locale, applied, onOpen }: { course: Course; locale: Locale; applied: boolean; onOpen: () => void }) {
  const words = copy[locale];
  return (
    <Card padding={5} className="student-card catalogue-course-card">
      <div className="catalogue-card-main">
        <div className="catalogue-card-top">
          <div className="student-icon-tile catalogue-course-icon" data-tone={levelTone[course.level]}><Icon icon={GraduationCap} size="md" color="inherit" /></div>
          <Badge variant={levelTone[course.level]} label={levelLabel(course.level, locale)} />
        </div>
        <div className="student-heading-stack">
          <Text type="supporting">{universityName(course, locale)}</Text>
          <Heading level={3} className="catalogue-course-title">{titleFor(course, locale)}</Heading>
        </div>
        <div className="catalogue-card-meta">
          <Text type="supporting"><Icon icon={MapPin} size="sm" color="secondary" />{labelFor(course.city, locale)}, {labelFor(course.country, locale)}</Text>
          <Text type="supporting"><Icon icon={Clock3} size="sm" color="secondary" />{durationText(course.duration, locale)}</Text>
        </div>
      </div>
      <div className="catalogue-card-footer">
        <div className="student-heading-stack">
          <Text type="supporting">{words.tuition}</Text>
          <Text weight="semibold"><bdi>{feeText(course.fee, course.currency, locale)}</bdi></Text>
        </div>
        {applied ? <Badge variant="success" label={words.alreadyApplied} icon={<Icon icon={Check} size="sm" color="inherit" />} /> : null}
        <Button label={words.view} variant="secondary" size="sm" onClick={onOpen} endContent={<Icon icon={ArrowRight} size="sm" color="inherit" className="catalogue-arrow" />} />
      </div>
    </Card>
  );
}

function CourseDialog({ course, locale, role, applied, onClose, onApply }: {
  course: Course; locale: Locale; role: Role; applied: boolean; onClose: () => void; onApply: CatalogueProps['onApply'];
}) {
  const words = copy[locale];
  const [error, setError] = useState('');
  const city = labelFor(course.city, locale);
  const country = labelFor(course.country, locale);
  const requirements = (locale === 'ar' && course.requirementsAr ? course.requirementsAr : course.requirements) || words.noRequirements;

  function apply() {
    const result = onApply(course.id);
    if (result.ok) onClose();
    else setError(locale === 'ar' ? result.messageAr : result.message);
  }

  return (
    <Dialog isOpen onOpenChange={(open) => { if (!open) onClose(); }} width={580}>
      <Layout
        header={<DialogHeader title={titleFor(course, locale)} subtitle={universityName(course, locale)} onOpenChange={onClose} />}
        content={(
          <LayoutContent>
            <div className="student-dialog-fields">
              <dl className="catalogue-summary">
                {[
                  { label: words.level, value: levelLabel(course.level, locale) },
                  { label: words.country, value: `${city}, ${country}` },
                  { label: words.duration, value: durationText(course.duration, locale) },
                  { label: words.tuition, value: feeText(course.fee, course.currency, locale) },
                ].map((item) => (
                  <div key={item.label}><dt>{item.label}</dt><dd><bdi>{item.value}</bdi></dd></div>
                ))}
              </dl>
              <div className="student-heading-stack">
                <Heading level={3}>{words.entry}</Heading>
                <Text as="p" type="supporting" className="student-wrap">{requirements}</Text>
              </div>
              {error ? <Banner status="error" title={error} /> : null}
            </div>
          </LayoutContent>
        )}
        footer={(
          <LayoutFooter hasDivider>
            <div className="student-dialog-actions">
              <Button label={words.close} variant="secondary" onClick={onClose} />
              {role === 'student' ? (
                applied ? <Badge variant="success" label={words.alreadyApplied} /> : <Button label={words.apply} variant="primary" onClick={apply} />
              ) : null}
            </div>
          </LayoutFooter>
        )}
      />
    </Dialog>
  );
}

const initialCourse: Omit<Course, 'id' | 'fee'> & { fee: number | null } = {
  university: '', universityAr: '', title: '', titleAr: '', country: '', city: '',
  level: 'Undergraduate', subject: '', duration: '', fee: null, currency: 'GBP', requirements: '', requirementsAr: '',
};

function AddCourseDialog({ locale, courses, onClose, onSave }: {
  locale: Locale; courses: Course[]; onClose: () => void; onSave: CatalogueProps['onAddCourse'];
}) {
  const words = copy[locale];
  const formId = useId();
  const [draft, setDraft] = useState(initialCourse);
  const [university, setUniversity] = useState('');
  const [error, setError] = useState('');
  const existingUniversities = [...new Map(courses.map((course) => [course.university, course])).values()];
  const universityOptions = [{ value: '', label: words.newUniversity }, ...existingUniversities.map((course) => ({ value: course.university, label: universityName(course, locale) }))];
  const isNewUniversity = !university;

  function setField<K extends keyof typeof initialCourse>(key: K, value: (typeof initialCourse)[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  function selectUniversity(value: string) {
    const existing = existingUniversities.find((course) => course.university === value);
    setUniversity(value);
    setDraft((previous) => ({ ...previous, university: existing?.university ?? '', universityAr: existing?.universityAr ?? '', country: existing?.country ?? '', city: existing?.city ?? '' }));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const required = [draft.university, draft.title, draft.country, draft.city, draft.subject, draft.duration, draft.requirements];
    if (required.some((item) => !item.trim()) || draft.fee === null || !Number.isFinite(draft.fee) || draft.fee < 0) {
      setError(words.required);
      return;
    }
    const result = onSave({
      ...draft,
      fee: draft.fee,
      university: draft.university.trim(), universityAr: draft.universityAr.trim(),
      title: draft.title.trim(), titleAr: draft.titleAr.trim(),
      country: draft.country.trim(), city: draft.city.trim(), subject: draft.subject.trim(), duration: draft.duration.trim(),
      requirements: draft.requirements.trim(), requirementsAr: draft.requirementsAr.trim(),
    });
    if (!result.ok) setError(locale === 'ar' ? result.messageAr : result.message);
  }

  return (
    <Dialog isOpen onOpenChange={(open) => { if (!open) onClose(); }} width={680} purpose="form" maxHeight="88dvh">
      <Layout
        header={<DialogHeader title={words.addTitle} subtitle={words.addSubtitle} onOpenChange={onClose} />}
        content={(
          <LayoutContent>
            <form id={formId} onSubmit={save} className="student-dialog-fields">
              <Selector label={words.enterUniversity} value={university} options={universityOptions} onChange={selectUniversity} startIcon={University} width="100%" />
              <div className="catalogue-form-grid">
                {isNewUniversity ? <>
                  <TextInput label={words.university} value={draft.university} onChange={(value) => setField('university', value)} isRequired width="100%" />
                  <TextInput label={words.universityAr} value={draft.universityAr} onChange={(value) => setField('universityAr', value)} width="100%" />
                </> : null}
                <TextInput label={words.country} value={draft.country} onChange={(value) => setField('country', value)} isRequired width="100%" />
                <TextInput label={words.city} value={draft.city} onChange={(value) => setField('city', value)} isRequired width="100%" />
                <TextInput label={words.courseTitle} value={draft.title} onChange={(value) => setField('title', value)} isRequired width="100%" />
                <TextInput label={words.courseTitleAr} value={draft.titleAr} onChange={(value) => setField('titleAr', value)} width="100%" />
                <Selector label={words.level} value={draft.level} options={LEVELS.map((value) => ({ value, label: levelLabel(value, locale) }))} onChange={(value) => setField('level', value as Level)} width="100%" />
                <TextInput label={words.subject} value={draft.subject} onChange={(value) => setField('subject', value)} isRequired width="100%" />
                <TextInput label={words.duration} value={draft.duration} onChange={(value) => setField('duration', value)} isRequired width="100%" />
                <div className="catalogue-fee-fields">
                  <NumberInput label={words.tuition} value={draft.fee} onChange={(value) => setField('fee', value)} hasClear min={0} isRequired width="100%" />
                  <Selector label={words.currency} value={draft.currency} options={currencies} onChange={(value) => setField('currency', value)} width="100%" />
                </div>
                <TextArea label={words.entry} value={draft.requirements} onChange={(value) => setField('requirements', value)} rows={3} isRequired width="100%" />
                <TextArea label={words.requirementsAr} value={draft.requirementsAr} onChange={(value) => setField('requirementsAr', value)} rows={3} width="100%" />
              </div>
              {error ? <Banner status="error" title={error} /> : null}
            </form>
          </LayoutContent>
        )}
        footer={(
          <LayoutFooter hasDivider>
            <div className="student-dialog-actions">
              <Button label={words.cancel} variant="secondary" onClick={onClose} />
              <Button label={words.save} type="submit" form={formId} variant="primary" />
            </div>
          </LayoutFooter>
        )}
      />
    </Dialog>
  );
}
