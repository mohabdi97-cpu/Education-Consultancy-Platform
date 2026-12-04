import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, Dialog, DialogHeader, Heading, Icon, Text, TextInput } from '@astryxdesign/core';
import { ArrowUpRight, BookOpen, Check, Circle, ClipboardCheck, FileText, GraduationCap, House, ShieldCheck, Wallet } from 'lucide-react';
import type { CaseView, Command, JourneyStep, Locale, Person, Proof } from './types';
import { dateLabel, roleLabel, stepLabel } from './labels';
import './journey.css';

type Props = {
  item: CaseView;
  actor: Person;
  people: Person[];
  locale: Locale;
  busy: boolean;
  onCommand: (caseId: string, command: Command) => Promise<boolean>;
};

const documents: JourneyStep[] = ['onboard', 'attach_passport', 'attach_transcript', 'review_documents'];
const admissions: JourneyStep[] = ['submit_application', 'record_offer', 'accept_offer'];
const housing: JourneyStep[] = ['request_homestay', 'offer_quote', 'accept_quote', 'confirm_booking'];
const paymentSteps = new Set<JourneyStep>(['offer_quote', 'change_booking', 'issue_commission', 'receive_commission', 'record_supplier_invoice', 'pay_supplier']);
const notes: Partial<Record<JourneyStep, { label: [string, string]; example: string; required?: boolean }>> = {
  submit_application: { label: ['Submission reference', 'مرجع تقديم الطلب'], example: 'DEMO-SUB-1042', required: true },
  record_offer: { label: ['Offer reference', 'مرجع عرض القبول'], example: 'DEMO-OFFER-231' },
  record_cas: { label: ['CAS or invitation reference', 'مرجع خطاب القبول أو الدعوة'], example: 'DEMO-CAS-1234' },
  record_visa: { label: ['Visa decision reference', 'مرجع قرار التأشيرة'], example: 'DEMO-VISA-502' },
  exempt_visa: { label: ['Reason for exemption', 'سبب الإعفاء'], example: 'Sample visa exemption checked' },
  safeguarding: { label: ['Guardian and safeguarding checks', 'التحقق من ولي الأمر والحماية'], example: 'Demo guardian and approved host checks complete', required: true },
  confirm_booking: { label: ['Check-in instructions', 'تعليمات تسجيل الدخول'], example: 'Meet the host at the fictional reception at 16:00.' },
  reconfirm_booking: { label: ['Updated check-in instructions', 'تعليمات تسجيل الدخول المحدثة'], example: 'Meet the host at the fictional reception at 17:00.' },
  change_booking: { label: ['Reason for the booking change', 'سبب تعديل الحجز'], example: 'Extend the demo booking by one night', required: true },
  issue_commission: { label: ['Invoice reference', 'مرجع الفاتورة'], example: 'DEMO-INV-101' },
  receive_commission: { label: ['Receipt reference', 'مرجع الإيصال'], example: 'DEMO-REC-101' },
  record_supplier_invoice: { label: ['Supplier invoice reference', 'مرجع فاتورة المورّد'], example: 'DEMO-SUP-201' },
  pay_supplier: { label: ['Payment reference', 'مرجع الدفعة'], example: 'DEMO-PAY-201' },
};

const money = (amount: number, locale: Locale) => new Intl.NumberFormat(locale === 'ar' ? 'ar-GB' : 'en-GB', {
  style: 'currency', currency: 'GBP',
}).format(amount / 100);

export function Journey({ item, actor, people, locale, busy, onCommand }: Props) {
  const { record } = item;
  const [selected, setSelected] = useState<JourneyStep>();
  const t = (en: string, ar: string) => locale === 'ar' ? ar : en;
  const english = record.route === 'english';
  const provider = actor.role === 'provider';
  const finance = actor.role === 'finance';
  const showLedger = actor.role === 'admin' || finance || actor.role === 'consultant' || actor.role === 'officer';
  const showBooking = english && !finance;
  const visaStep = record.steps.exempt_visa || (english && !record.steps.record_visa) ? 'exempt_visa' : 'record_visa';
  const bookingChanged = Boolean(record.steps.change_booking && !record.steps.reconfirm_booking);
  const actions = item.actions;
  const mainAction = item.next && actions.includes(item.next.step) ? item.next.step : actions[0];
  const nextPerson = people.find(person => person.id === item.next?.ownerId);
  const nextLabel = nextPerson ? t(nextPerson.name, nextPerson.nameAr) : item.next ? roleLabel(item.next.role, locale) : null;

  async function act(step: JourneyStep) {
    if (paymentSteps.has(step) || notes[step]) {
      setSelected(step);
    } else {
      await onCommand(record.id, { type: 'step', step });
    }
  }

  const placement: JourneyStep[] = english ? [] : ['record_deposit', 'record_cas'];
  const safeguard: JourneyStep[] = record.isMinor ? ['safeguarding'] : [];
  const visa: JourneyStep[] = [...placement, visaStep, ...safeguard];
  const changes: JourneyStep[] = record.steps.change_booking ? ['change_booking', 'reconfirm_booking'] : [];
  const travel: JourneyStep[] = english ? ['decline_pickup', 'confirm_arrival'] : ['confirm_arrival'];
  const groups: { title: string; icon: typeof BookOpen; steps: JourneyStep[] }[] = finance ? [] : [
    ...(!provider ? [
      { title: t('Onboarding and documents', 'التسجيل والوثائق'), icon: FileText, steps: documents.filter(step => !english || step !== 'attach_transcript') },
      { title: t('Admissions', 'القبول'), icon: GraduationCap, steps: admissions },
      { title: t('Visa and placement checks', 'التحقق من التأشيرة والمقعد الدراسي'), icon: ShieldCheck,
        steps: visa },
    ] : []),
    ...(showBooking ? [{ title: t('Homestay', 'الإقامة مع عائلة'), icon: House,
      steps: [...housing, ...changes] }] : []),
    ...(!provider ? [{ title: t('Travel and arrival', 'السفر والوصول'), icon: ClipboardCheck,
      steps: travel }] : []),
  ];

  return <section className="stage-journey" aria-label={t('Student journey', 'رحلة الطالب')}>
    <Card padding={0} className="journey-actions-card">
      <div className="journey-actions-head">
        <span className="journey-icon"><Icon icon={ArrowUpRight} size="sm" /></span>
        <div>
          <Heading level={3}>{t('Journey actions', 'إجراءات الرحلة')}</Heading>
          <Text type="supporting">
            {actions.length ? t('Available to your demo account.', 'متاحة لحسابك التجريبي.') :
              item.next && nextLabel ? `${stepLabel(item.next.step, locale)} · ${nextLabel}` : t('You have no outstanding actions.', 'لا توجد إجراءات معلقة لهذا الحساب.')}
          </Text>
        </div>
      </div>
      {actions.length > 0 && <div className="journey-actions">
        {actions.map(step => <Button key={step} label={stepLabel(step, locale)}
          variant={step === mainAction ? 'primary' : 'secondary'} isDisabled={busy}
          onClick={() => void act(step)} />)}
      </div>}
    </Card>

    {showBooking && (record.booking.quote || record.booking.reference) ? <Card padding={0} className="journey-panel">
      <div className="journey-panel-title">
        <span className="journey-icon"><Icon icon={House} size="sm" /></span>
        <Heading level={3}>{t('Homestay booking', 'حجز الإقامة مع عائلة')}</Heading>
        <Badge variant={bookingChanged ? 'warning' : record.booking.reference ? 'success' : 'info'}
          label={bookingChanged ? t('Change pending', 'التعديل معلق') : record.booking.reference ? t('Confirmed', 'مؤكد') : t('Quoted', 'تم تقديم العرض')} />
      </div>
      <dl className="journey-metrics">
        <div><dt>{t('Agreed total', 'المجموع المتفق عليه')}</dt><dd>{money(record.booking.quote, locale)}</dd></div>
        {bookingChanged && <div><dt>{t('Proposed change', 'التعديل المقترح')}</dt><dd>{money(record.booking.change, locale)}</dd></div>}
        {record.booking.reference && <div><dt>{t('Booking reference', 'مرجع الحجز')}</dt><dd><bdi>{record.booking.reference}</bdi></dd></div>}
      </dl>
      {record.booking.checkIn && !bookingChanged && <Text className="journey-note" type="supporting">{record.booking.checkIn}</Text>}
    </Card> : null}

    {showLedger && <Card padding={0} className="journey-panel">
      <div className="journey-panel-title">
        <span className="journey-icon"><Icon icon={Wallet} size="sm" /></span>
        <Heading level={3}>{english ? t('Supplier payable', 'مستحقات المورّد') : t('University commission', 'عمولة الجامعة')}</Heading>
      </div>
      <dl className="journey-metrics">
        <div><dt>{t('Invoiced', 'إجمالي الفاتورة')}</dt><dd>{money(english ? record.supplier.invoiced : record.commission.invoiced, locale)}</dd></div>
        <div><dt>{english ? t('Paid', 'المدفوع') : t('Received', 'المستلم')}</dt><dd>{money(english ? record.supplier.paid : record.commission.received, locale)}</dd></div>
        <div><dt>{t('Outstanding', 'المبلغ المستحق')}</dt><dd>{money(english ? record.supplier.invoiced - record.supplier.paid : record.commission.invoiced - record.commission.received, locale)}</dd></div>
      </dl>
    </Card>}

    {groups.length > 0 && <div className="journey-groups">
      {groups.map(group => <Card padding={0} className="journey-panel journey-group" key={group.title}>
        <div className="journey-panel-title">
          <span className="journey-icon"><Icon icon={group.icon} size="sm" /></span>
          <Heading level={3}>{group.title}</Heading>
        </div>
        <ul>
          {group.steps.map(step => <JourneyLine key={step} step={step} proof={record.steps[step]} locale={locale} active={step === item.next?.step} />)}
        </ul>
      </Card>)}
    </div>}
    {selected && <StepDialog item={item} stage={selected} locale={locale} busy={busy}
      onClose={() => setSelected(undefined)} onSubmit={command => onCommand(record.id, command)} />}
  </section>;
}

function JourneyLine({ step, proof, locale, active }: { step: JourneyStep; proof?: Proof; locale: Locale; active: boolean }) {
  return <li className={active ? 'journey-line active' : 'journey-line'}>
    <span className={proof ? 'journey-check done' : 'journey-check'} aria-hidden="true"><Icon icon={proof ? Check : Circle} size="sm" /></span>
    <span className="journey-line-body">
      <Text weight={active ? 'semibold' : undefined}>{stepLabel(step, locale)}</Text>
      {proof?.note && <span className="journey-line-note"><bdi>{proof.note}</bdi></span>}
    </span>
    {proof && <time dateTime={proof.at}>{dateLabel(proof.at, locale)}</time>}
  </li>;
}

function defaultAmount(item: CaseView, stage: JourneyStep) {
  const { record } = item;
  switch (stage) {
    case 'offer_quote': return '560';
    case 'change_booking': return '75';
    case 'issue_commission': return '600';
    case 'receive_commission': return String((record.commission.invoiced - record.commission.received) / 100);
    case 'record_supplier_invoice': return String(record.booking.quote / 100);
    case 'pay_supplier': return String((record.supplier.invoiced - record.supplier.paid) / 100);
    default: return '';
  }
}

function parsePounds(value: string) {
  const ascii = value.trim().replace(/[٠-٩]/g, char => String(char.charCodeAt(0) - 1632)).replaceAll('٫', '.');
  if (!/^-?\d{1,6}(\.\d{1,2})?$/.test(ascii)) return null;
  return Math.round(Number(ascii) * 100);
}

function StepDialog({ item, stage, locale, busy, onClose, onSubmit }: {
  item: CaseView; stage: JourneyStep; locale: Locale; busy: boolean;
  onClose: () => void; onSubmit: (command: Command) => Promise<boolean>;
}) {
  const [amount, setAmount] = useState(() => defaultAmount(item, stage));
  const [note, setNote] = useState('');
  const [error, setError] = useState(false);
  const t = (en: string, ar: string) => locale === 'ar' ? ar : en;
  const spec = notes[stage];
  const hasAmount = paymentSteps.has(stage);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pennies = hasAmount ? parsePounds(amount) : undefined;
    if (pennies === null) { setError(true); return; }
    setError(false);
    if (await onSubmit({ type: 'step', step: stage, note: note.trim(), amount: pennies })) onClose();
  }
  return <Dialog isOpen width={460} purpose="form" onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogHeader title={stepLabel(stage, locale)} onOpenChange={open => { if (!open && !busy) onClose(); }} />
    <form className="stage-step-form" onSubmit={submit}>
      {hasAmount && <TextInput label={stage === 'change_booking' ? t('Adjustment in GBP', 'التعديل بالجنيه الإسترليني') : t('Amount in GBP', 'المبلغ بالجنيه الإسترليني')}
        value={amount} onChange={setAmount} width="100%" isRequired />}
      {spec && <TextInput label={t(...spec.label)} value={note} onChange={setNote} placeholder={spec.example}
        width="100%" isRequired={Boolean(spec.required)} />}
      {error && <Text role="alert">{t('Enter an amount with up to two decimal places.', 'أدخل مبلغًا بمنزلتين عشريتين على الأكثر.')}</Text>}
      <div className="stage-step-footer">
        <Button label={t('Cancel', 'إلغاء')} variant="ghost" onClick={onClose} isDisabled={busy} />
        <Button label={t('Save action', 'حفظ الإجراء')} type="submit" variant="primary"
          isLoading={busy} isDisabled={Boolean(spec?.required && !note.trim())} />
      </div>
    </form>
  </Dialog>;
}
