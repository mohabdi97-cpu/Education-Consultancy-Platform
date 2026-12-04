export type Locale = 'en' | 'ar';
export type Role = 'consultant' | 'officer' | 'student' | 'provider' | 'finance' | 'admin';
export type Route = 'university' | 'english';
export type Signal = 'pending' | 'progressing' | 'completed';

export interface Person {
  id: string;
  name: string;
  nameAr: string;
  role: Role;
}

export const steps = [
  'onboard', 'attach_passport', 'attach_transcript', 'review_documents', 'submit_application',
  'record_offer', 'accept_offer', 'record_deposit', 'record_cas', 'record_visa', 'exempt_visa',
  'safeguarding', 'request_homestay', 'offer_quote', 'accept_quote', 'confirm_booking',
  'decline_pickup', 'confirm_arrival', 'change_booking', 'reconfirm_booking',
  'issue_commission', 'receive_commission', 'record_supplier_invoice', 'pay_supplier',
] as const;
export type JourneyStep = typeof steps[number];
export interface Proof {
  actorId: string;
  at: string;
  note?: string;
  amount?: number;
}

export interface Handoff {
  title: string;
  ownerId: string;
  dueOn: string;
  note: string;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface CaseEvent {
  id: string;
  at: string;
  actorId: string;
  kind: 'assign' | 'handoff' | 'finish_handoff' | 'step' | 'override' | 'clear_override';
  step?: JourneyStep;
  detail?: string;
}

export interface CaseRecord {
  id: string;
  studentName: string;
  studentActorId: string;
  route: Route;
  programme: string;
  programmeAr: string;
  institution: string;
  intake: string;
  isMinor: boolean;
  assignedTo: string | null;
  providerId: string | null;
  steps: Partial<Record<JourneyStep, Proof>>;
  handoff: Handoff | null;
  override: (Proof & { previousStatus: Signal }) | null;
  history: CaseEvent[];
  commission: { invoiced: number; received: number };
  supplier: { invoiced: number; paid: number };
  booking: { quote: number; change: number; reference: string; checkIn: string };
}

export type Command =
  | { type: 'assign'; to: string }
  | { type: 'handoff'; to: string; title: string; dueOn: string; note: string }
  | { type: 'finish_handoff'; note?: string }
  | { type: 'step'; step: JourneyStep; note?: string; amount?: number }
  | { type: 'override'; reason: string }
  | { type: 'clear_override'; reason: string };

export interface NextAction {
  step: JourneyStep;
  role: Role;
  ownerId: string | null;
}

export interface CaseView {
  record: CaseRecord;
  status: Signal;
  calculatedStatus: Signal;
  next: NextAction | null;
  actions: JourneyStep[];
  canAssign: boolean;
  canHandoff: boolean;
  canFinishHandoff: boolean;
  canOverride: boolean;
  assignablePeople: Person[];
}

export interface Snapshot {
  actor: Person | null;
  people: Person[];
  cases: CaseView[];
  revision: number;
}

export interface StageState {
  cases: CaseRecord[];
  revision: number;
}

export type CommandResult = { ok: true; record: CaseRecord } | { ok: false; error: string; errorAr?: string };
