import type { JourneyStep, Locale, Role, Signal } from './types';

type Copy = readonly [string, string];
const select = (pair: Copy, locale: Locale) => pair[locale === 'ar' ? 1 : 0];

const roles: Record<Role, Copy> = {
  admin: ['Administrator', 'مسؤول النظام'],
  consultant: ['Consultant', 'مستشار'],
  officer: ['Admissions & safeguarding officer', 'مسؤول القبول والحماية'],
  student: ['Student', 'الطالب'],
  provider: ['Accommodation provider', 'مزود السكن'],
  finance: ['Finance', 'المالية'],
};

const signals: Record<Signal, Copy> = {
  pending: ['Pending', 'قيد الانتظار'],
  progressing: ['Progressing', 'قيد التنفيذ'],
  completed: ['Completed', 'مكتمل'],
};

const journeySteps: Record<JourneyStep, Copy> = {
  onboard: ['Complete onboarding', 'إكمال التسجيل'],
  attach_passport: ['Attach sample passport', 'إرفاق جواز سفر تجريبي'],
  attach_transcript: ['Attach sample transcript', 'إرفاق سجل أكاديمي تجريبي'],
  review_documents: ['Review documents', 'مراجعة الوثائق'],
  submit_application: ['Record external submission', 'تسجيل تقديم الطلب خارجيًا'],
  record_offer: ['Record the offer', 'تسجيل عرض القبول'],
  accept_offer: ['Accept the offer', 'قبول العرض'],
  record_deposit: ['Record initial deposit', 'تسجيل الدفعة الأولى'],
  record_cas: ['Record CAS or school invitation', 'تسجيل خطاب القبول أو دعوة المؤسسة'],
  record_visa: ['Record official visa approval', 'تسجيل الموافقة الرسمية على التأشيرة'],
  exempt_visa: ['Record visa exemption', 'تسجيل الإعفاء من التأشيرة'],
  safeguarding: ['Confirm safeguarding checks', 'تأكيد إجراءات الحماية'],
  request_homestay: ['Request a homestay quote', 'طلب عرض إقامة مع عائلة'],
  offer_quote: ['Send a homestay quote', 'إرسال عرض الإقامة مع عائلة'],
  accept_quote: ['Accept quote and terms', 'قبول العرض والشروط'],
  confirm_booking: ['Confirm homestay booking', 'تأكيد حجز الإقامة'],
  decline_pickup: ['Decline airport pickup', 'رفض خدمة الاستقبال في المطار'],
  confirm_arrival: ['Confirm arrival and check-in', 'تأكيد الوصول وتسجيل الدخول'],
  change_booking: ['Request a booking change', 'طلب تعديل الحجز'],
  reconfirm_booking: ['Reconfirm changed booking', 'إعادة تأكيد الحجز المعدل'],
  issue_commission: ['Record commission invoice', 'تسجيل فاتورة العمولة'],
  receive_commission: ['Record commission receipt', 'تسجيل تحصيل العمولة'],
  record_supplier_invoice: ['Record supplier invoice', 'تسجيل فاتورة المورّد'],
  pay_supplier: ['Record supplier payment', 'تسجيل دفعة المورّد'],
};

export const roleLabel = (role: Role, locale: Locale) => select(roles[role], locale);
export const signalLabel = (signal: Signal, locale: Locale) => select(signals[signal], locale);
export const stepLabel = (step: JourneyStep, locale: Locale) => select(journeySteps[step], locale);

export function dateLabel(value: string, locale: Locale) {
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (Number.isNaN(date.valueOf())) return '—';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London',
  }).format(date);
}

export function timeLabel(value: string, locale: Locale) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '—';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London',
  }).format(date);
}
