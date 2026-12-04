import type {
  CaseEvent, CaseRecord, CaseView, Command, CommandResult, Handoff,
  JourneyStep, NextAction, Person, Proof, Role, Signal,
} from './types.ts';

const studentSteps = new Set<JourneyStep>([
  'onboard', 'attach_passport', 'attach_transcript', 'accept_offer',
  'request_homestay', 'accept_quote', 'decline_pickup', 'confirm_arrival',
]);

const providerSteps = new Set<JourneyStep>([
  'offer_quote', 'confirm_booking', 'reconfirm_booking',
]);

const financeSteps = new Set<JourneyStep>([
  'issue_commission', 'receive_commission', 'record_supplier_invoice', 'pay_supplier',
]);

const admissionSteps: JourneyStep[] = [
  'onboard', 'attach_passport', 'attach_transcript', 'review_documents',
  'submit_application', 'record_offer', 'accept_offer',
];

const universitySteps: JourneyStep[] = [
  ...admissionSteps, 'record_deposit', 'record_cas', 'record_visa', 'confirm_arrival',
];

const englishSteps: JourneyStep[] = [
  ...admissionSteps.filter(step => step !== 'attach_transcript'),
  'exempt_visa', 'safeguarding', 'request_homestay', 'offer_quote', 'accept_quote',
  'confirm_booking', 'decline_pickup', 'confirm_arrival',
];

const followThrough: JourneyStep[] = [
  'change_booking', 'reconfirm_booking', 'issue_commission', 'receive_commission',
  'record_supplier_invoice', 'pay_supplier',
];

const providerVisibleSteps = new Set<JourneyStep>([
  'request_homestay', 'offer_quote', 'accept_quote', 'confirm_booking',
  'change_booking', 'reconfirm_booking',
]);

const financeVisibleSteps = new Set<JourneyStep>([
  ...financeSteps, 'accept_offer', 'confirm_booking', 'confirm_arrival', 'reconfirm_booking',
]);

function isStaff(actor: Person) {
  return actor.role === 'admin' || actor.role === 'consultant' || actor.role === 'officer';
}

function isAssignedStaff(record: CaseRecord, actor: Person) {
  return isStaff(actor) && (actor.role === 'admin' ||
    record.assignedTo === actor.id ||
    (record.handoff?.ownerId === actor.id && !record.handoff.completedAt));
}

export function canViewCase(record: CaseRecord, actor: Person): boolean {
  switch (actor.role) {
    case 'admin':
      return true;
    case 'finance':
      return !record.isMinor || Boolean(record.steps.confirm_booking);
    case 'consultant':
      return !record.isMinor && (!record.assignedTo || isAssignedStaff(record, actor));
    case 'officer':
      return record.isMinor || !record.assignedTo || isAssignedStaff(record, actor);
    case 'student':
      return record.studentActorId === actor.id;
    case 'provider':
      return record.providerId === actor.id && Boolean(record.steps.request_homestay);
  }
}

function tracksVisa(record: CaseRecord) {
  return Boolean(record.steps.record_visa || record.steps.exempt_visa);
}

function safeguardsCleared(record: CaseRecord) {
  return !record.isMinor || Boolean(record.steps.safeguarding);
}

function hasPlacementEvidence(record: CaseRecord) {
  return record.route === 'english' || Boolean(record.steps.record_deposit && record.steps.record_cas);
}

function bookingChanged(record: CaseRecord) {
  return Boolean(record.steps.change_booking && !record.steps.reconfirm_booking);
}

function arrangementComplete(record: CaseRecord) {
  return record.route === 'university' ||
    Boolean(record.steps.confirm_booking && record.steps.decline_pickup && !bookingChanged(record));
}

function assignedAuthority(record: CaseRecord, actor: Person, step: JourneyStep) {
  if (studentSteps.has(step)) return actor.role === 'student' && record.studentActorId === actor.id;
  if (providerSteps.has(step)) {
    return (actor.role === 'provider' && record.providerId === actor.id) || isAssignedStaff(record, actor);
  }
  if (financeSteps.has(step)) return actor.role === 'finance' || actor.role === 'admin';
  if (step === 'safeguarding') return actor.role === 'officer' && record.isMinor;
  return isAssignedStaff(record, actor);
}

function stepAvailable(record: CaseRecord, step: JourneyStep): boolean {
  const { steps, route } = record;
  const university = route === 'university';

  if (step === 'receive_commission') {
    return university && record.commission.invoiced > record.commission.received;
  }
  if (step === 'pay_supplier') {
    return !university && !bookingChanged(record) && record.supplier.invoiced > record.supplier.paid;
  }
  if (step === 'change_booking') {
    return !university && Boolean(steps.confirm_booking) && !bookingChanged(record);
  }
  if (steps[step]) return false;

  switch (step) {
    case 'onboard': return true;
    case 'attach_passport': return Boolean(steps.onboard);
    case 'attach_transcript': return university && Boolean(steps.onboard);
    case 'review_documents': return Boolean(steps.attach_passport && (!university || steps.attach_transcript));
    case 'submit_application': return Boolean(steps.review_documents) && (!university || safeguardsCleared(record));
    case 'record_offer': return Boolean(steps.submit_application);
    case 'accept_offer': return Boolean(steps.record_offer);
    case 'record_deposit':
    case 'record_cas': return university && Boolean(steps.accept_offer);
    case 'record_visa': return Boolean(steps.accept_offer) && hasPlacementEvidence(record) && !tracksVisa(record);
    case 'exempt_visa': return Boolean(steps.accept_offer) && !tracksVisa(record);
    case 'safeguarding': return record.isMinor && Boolean(steps.onboard);
    case 'request_homestay': return !university && Boolean(steps.accept_offer);
    case 'offer_quote': return !university && Boolean(steps.request_homestay);
    case 'accept_quote': return !university && Boolean(steps.offer_quote);
    case 'confirm_booking': return !university && Boolean(steps.accept_quote) && safeguardsCleared(record);
    case 'decline_pickup': return !university && Boolean(steps.accept_quote);
    case 'confirm_arrival': return Boolean(steps.accept_offer) && hasPlacementEvidence(record) && tracksVisa(record) && safeguardsCleared(record) && arrangementComplete(record);
    case 'reconfirm_booking': return !university && bookingChanged(record) && safeguardsCleared(record);
    case 'issue_commission': return university && Boolean(steps.confirm_arrival);
    case 'record_supplier_invoice': return !university && Boolean(steps.confirm_booking) && !bookingChanged(record);
  }
}

function journeySteps(record: CaseRecord): JourneyStep[] {
  const baseline = record.route === 'university' ? universitySteps : englishSteps;
  const ordered = baseline.map(step => {
    if (step === 'record_visa' && record.steps.exempt_visa) return 'exempt_visa';
    if (step === 'exempt_visa' && record.steps.record_visa) return 'record_visa';
    return step;
  }).filter(step => step !== 'safeguarding' || record.isMinor);
  if (record.route === 'university' && record.isMinor) {
    ordered.splice(ordered.indexOf('submit_application'), 0, 'safeguarding');
  }
  if (bookingChanged(record)) ordered.push('reconfirm_booking');
  return ordered;
}

function responsibility(record: CaseRecord, step: JourneyStep, people: Person[]): NextAction {
  if (studentSteps.has(step)) return { step, role: 'student', ownerId: record.studentActorId };
  if (providerSteps.has(step)) return { step, role: 'provider', ownerId: record.providerId };
  if (financeSteps.has(step)) return { step, role: 'finance', ownerId: people.find(person => person.role === 'finance')?.id ?? null };
  if (step === 'safeguarding') return { step, role: 'officer', ownerId: people.find(person => person.role === 'officer')?.id ?? null };
  return { step, role: people.find(person => person.id === record.assignedTo)?.role ?? 'consultant', ownerId: record.assignedTo };
}

function operationalNext(record: CaseRecord, people: Person[]): NextAction | null {
  const ordered = journeySteps(record);
  const available = ordered.filter(step => stepAvailable(record, step));
  const studentAction = available.find(step => studentSteps.has(step));
  const next = studentAction ?? available[0];
  return next ? responsibility(record, next, people) : null;
}

function signalFor(record: CaseRecord, next: NextAction | null): Signal {
  if (next?.role === 'student') return 'pending';
  return journeySteps(record).every(step => Boolean(record.steps[step])) ? 'completed' : 'progressing';
}

function allowedAssignees(record: CaseRecord, people: Person[]) {
  return people.filter(person => person.role === 'officer' || (person.role === 'consultant' && !record.isMinor));
}

function redactSteps(steps: CaseRecord['steps'], allow: (step: JourneyStep) => boolean) {
  return Object.fromEntries(Object.entries(steps).filter(([step]) => allow(step as JourneyStep))) as CaseRecord['steps'];
}

function visibleRecord(record: CaseRecord, actor: Person): CaseRecord {
  if (isStaff(actor)) return record;
  const emptyCommission = { invoiced: 0, received: 0 };
  const emptySupplier = { invoiced: 0, paid: 0 };
  const emptyBooking = { quote: 0, change: 0, reference: '', checkIn: '' };

  if (actor.role === 'finance') {
    return {
      ...record,
      studentActorId: '',
      steps: redactSteps(record.steps, step => financeVisibleSteps.has(step)),
      handoff: null,
      override: null,
      history: record.history
        .filter(event => event.step && financeVisibleSteps.has(event.step))
        .map(event => event.step && financeSteps.has(event.step) ? event : { ...event, detail: undefined }),
      booking: { ...record.booking, checkIn: '' },
    };
  }
  if (actor.role === 'provider') {
    return {
      ...record,
      studentName: record.steps.accept_quote ? record.studentName : 'Demo applicant',
      studentActorId: '',
      assignedTo: null,
      steps: redactSteps(record.steps, step => providerVisibleSteps.has(step)),
      handoff: null,
      override: null,
      history: record.history.filter(event => event.step && providerVisibleSteps.has(event.step)),
      commission: emptyCommission,
      supplier: emptySupplier,
    };
  }
  const steps = redactSteps(record.steps, step => !financeSteps.has(step));
  if (steps.safeguarding) steps.safeguarding = { ...steps.safeguarding, note: undefined };
  return {
    ...record,
    steps,
    handoff: record.handoff?.ownerId === actor.id ? record.handoff : null,
    override: null,
    history: record.history
      .filter(event => event.kind === 'step' && event.step && !financeSteps.has(event.step))
      .map(event => ({ ...event, detail: undefined })),
    commission: emptyCommission,
    supplier: emptySupplier,
    booking: record.route === 'english' ? record.booking : emptyBooking,
  };
}

export function viewCase(record: CaseRecord, actor: Person, people: Person[]): CaseView {
  if (!canViewCase(record, actor)) throw new Error('Case is outside this account’s permissions.');
  const operational = operationalNext(record, people);
  const isProvider = actor.role === 'provider';
  const bookingStatus: Signal = record.steps.confirm_booking && !bookingChanged(record) ? 'completed' :
    record.steps.offer_quote && !record.steps.accept_quote ? 'pending' : 'progressing';
  const calculatedStatus = isProvider ? bookingStatus : signalFor(record, operational);
  const assignment = isStaff(actor) && (!record.assignedTo || actor.role === 'admin' || record.assignedTo === actor.id);
  const all = [
    ...journeySteps(record), 'exempt_visa', 'record_visa', ...followThrough,
  ] satisfies JourneyStep[];
  const actions = [...new Set(all)].filter(step => stepAvailable(record, step) && assignedAuthority(record, actor, step));
  const next = actor.role === 'provider'
    ? (actions[0] ? responsibility(record, actions[0], people) : null)
    : actor.role === 'finance'
      ? (actions[0] ? responsibility(record, actions[0], people) : null)
      : operational;
  return {
    record: visibleRecord(record, actor),
    status: record.override && !isProvider ? 'completed' : calculatedStatus,
    calculatedStatus,
    next,
    actions,
    canAssign: assignment,
    canHandoff: assignment,
    canFinishHandoff: Boolean(
      record.handoff && !record.handoff.completedAt && (record.handoff.ownerId === actor.id || actor.role === 'admin'),
    ),
    canOverride: actor.role === 'admin' || (actor.role === 'consultant' && record.assignedTo === actor.id),
    assignablePeople: assignment ? allowedAssignees(record, people) : [],
  };
}

const rejected = (error: string, errorAr: string): CommandResult => ({ ok: false, error, errorAr });

function text(value: unknown, maximum: number) {
  return typeof value === 'string' ? value.trim().slice(0, maximum) : '';
}

function dueDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function positiveMinorUnits(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0 && amount <= 10_000_000;
}

function signedMinorUnits(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount !== 0 && Math.abs(amount) <= 10_000_000;
}

function event(actorId: string, at: string, kind: CaseEvent['kind'], detail?: string, step?: JourneyStep): CaseEvent {
  return { id: globalThis.crypto.randomUUID(), kind, actorId, at, ...(detail ? { detail } : {}), ...(step ? { step } : {}) };
}

function commandStep(next: CaseRecord, command: Extract<Command, { type: 'step' }>, actor: Person, at: string): CommandResult | null {
  const { step, amount } = command;
  if (!stepAvailable(next, step) || !assignedAuthority(next, actor, step)) {
    return rejected('This action is unavailable to this role or its required checks are incomplete.', 'هذا الإجراء غير متاح لهذا الدور أو أن الفحوصات المطلوبة غير مكتملة.');
  }

  const note = text(command.note, 500);
  const proof: Proof = { actorId: actor.id, at, ...(note ? { note } : {}) };
  switch (step) {
    case 'offer_quote':
    case 'issue_commission':
    case 'receive_commission':
    case 'record_supplier_invoice':
    case 'pay_supplier': {
      if (!positiveMinorUnits(amount)) return rejected('Enter a positive amount.', 'أدخل مبلغًا موجبًا.');
      proof.amount = amount;
      if (step === 'offer_quote') next.booking.quote = amount;
      if (step === 'issue_commission') next.commission.invoiced = amount;
      if (step === 'record_supplier_invoice') {
        if (amount !== next.booking.quote) {
          return rejected('The sample supplier invoice must match the confirmed booking total.', 'يجب أن تطابق فاتورة المورد التجريبية إجمالي الحجز المؤكد.');
        }
        next.supplier.invoiced = amount;
      }
      if (step === 'receive_commission') {
        if (amount > next.commission.invoiced - next.commission.received) {
          return rejected('The receipt exceeds the outstanding commission.', 'يتجاوز الإيصال العمولة المستحقة.');
        }
        next.commission.received += amount;
      }
      if (step === 'pay_supplier') {
        if (amount > next.supplier.invoiced - next.supplier.paid) {
          return rejected('The payment exceeds the outstanding supplier balance.', 'تتجاوز الدفعة الرصيد المستحق للمورد.');
        }
        next.supplier.paid += amount;
      }
      break;
    }
    case 'change_booking':
      if (!signedMinorUnits(amount) || !positiveMinorUnits(next.booking.quote + amount)) {
        return rejected('Enter an adjustment that leaves a positive booking total.', 'أدخل تعديلاً يترك إجمالي الحجز موجبًا.');
      }
      if (!note) return rejected('Enter a reason for the booking change.', 'أدخل سبب تغيير الحجز.');
      proof.amount = amount;
      next.booking.change = amount;
      delete next.steps.reconfirm_booking;
      break;
    case 'reconfirm_booking': {
      next.booking.quote += next.booking.change;
      if (next.steps.record_supplier_invoice) next.supplier.invoiced += next.booking.change;
      proof.amount = next.booking.change;
      if (note) next.booking.checkIn = note;
      break;
    }
    case 'confirm_booking':
      next.booking.reference = `HOME-${next.id.replace('BW-', '')}`;
      next.booking.checkIn = note || 'Demo check-in: meet the host at the fictional Willow Homestay reception on arrival.';
      break;
    case 'submit_application':
      if (!note) return rejected('Enter a sample institutional submission reference.', 'أدخل مرجعًا تجريبيًا للتقديم إلى المؤسسة.');
      break;
    case 'safeguarding':
      if (!note) return rejected('Record the completed guardian and safeguarding check.', 'سجّل إتمام التحقق من ولي الأمر والحماية.');
      break;
    case 'attach_passport':
      proof.note = 'DEMO-PASSPORT.pdf';
      break;
    case 'attach_transcript':
      proof.note = 'DEMO-TRANSCRIPT.pdf';
      break;
  }

  next.steps[step] = proof;
  const amountLabel = proof.amount === undefined ? '' : 'GBP ' + (proof.amount / 100).toFixed(2);
  const detail = [note, amountLabel].filter(Boolean).join(' · ');
  next.history.push(event(actor.id, at, 'step', detail || undefined, step));
  return null;
}

export function applyCommand(record: CaseRecord, actor: Person, people: Person[], command: Command, now = new Date().toISOString()): CommandResult {
  if (!canViewCase(record, actor)) return rejected('This account cannot access the case.', 'لا يمكن لهذا الحساب الوصول إلى الحالة.');
  if (!command || typeof command !== 'object') return rejected('Invalid case action.', 'إجراء غير صالح للحالة.');
  const view = viewCase(record, actor, people);
  const next = structuredClone(record);

  switch (command.type) {
    case 'assign':
    case 'handoff': {
      if (!(command.type === 'assign' ? view.canAssign : view.canHandoff)) {
        return rejected('This account cannot assign the case.', 'لا يمكن لهذا الحساب تعيين الحالة.');
      }
      const assignee = view.assignablePeople.find(person => person.id === command.to);
      if (!assignee) {
        return record.isMinor
          ? rejected('Select a qualified officer for this under-18 case.', 'اختر مسؤولًا مؤهلاً لهذه الحالة التي تقل عن 18 عامًا.')
          : rejected('Select a consultant or qualified officer.', 'اختر مستشارًا أو مسؤولًا مؤهلاً.');
      }
      if (command.type === 'assign') {
        if (assignee.id === record.assignedTo) return rejected('This person already owns the case.', 'هذا الشخص مسؤول عن الحالة بالفعل.');
        next.assignedTo = assignee.id;
        next.history.push(event(actor.id, now, 'assign', assignee.name));
        break;
      }
      if (record.handoff && !record.handoff.completedAt) {
        return rejected('Complete the open handoff before creating another.', 'أكمل تسليم المهمة المفتوح قبل إنشاء آخر.');
      }
      const title = text(command.title, 100);
      const note = text(command.note, 350);
      if (!title || !note || !dueDate(command.dueOn)) {
        return rejected('Enter a task, handoff note and valid due date.', 'أدخل مهمة وملاحظة تسليم وتاريخًا صالحًا.');
      }
      const handoff: Handoff = { title, note, dueOn: command.dueOn, ownerId: assignee.id, createdBy: actor.id, createdAt: now };
      next.handoff = handoff;
      next.history.push(event(actor.id, now, 'handoff', `${title} → ${assignee.name} (${command.dueOn}) · ${note}`));
      break;
    }
    case 'finish_handoff':
      if (!view.canFinishHandoff || !next.handoff) return rejected('This account cannot close the handoff.', 'لا يمكن لهذا الحساب إغلاق تسليم المهمة.');
      next.handoff.completedAt = now;
      next.history.push(event(actor.id, now, 'finish_handoff', text(command.note, 350) || next.handoff.title));
      break;
    case 'step': {
      const failure = commandStep(next, command, actor, now);
      if (failure) return failure;
      if (command.step === 'change_booking' && next.override) {
        next.override = null;
        next.history.push(event(actor.id, now, 'clear_override', 'Booking changed'));
      }
      break;
    }
    case 'override':
    case 'clear_override': {
      if (!view.canOverride) return rejected('Only an authorised administrator or assigned consultant can record an override.', 'يمكن للمسؤول المخول أو المستشار المعين فقط تسجيل التجاوز.');
      const reason = text(command.reason, 350);
      if (!reason) return rejected('Provide a reason for the override.', 'أدخل سبب التجاوز.');
      if (command.type === 'override') {
        if (record.override || view.calculatedStatus === 'completed') return rejected('This case already shows as completed.', 'تظهر الحالة كمكتملة بالفعل.');
        next.override = { actorId: actor.id, at: now, note: reason, previousStatus: view.calculatedStatus };
      } else {
        if (!record.override) return rejected('There is no active override.', 'لا يوجد تجاوز نشط.');
        next.override = null;
      }
      next.history.push(event(actor.id, now, command.type, reason));
      break;
    }
    default:
      return rejected('Invalid case action.', 'إجراء غير صالح للحالة.');
  }
  return { ok: true, record: next };
}
