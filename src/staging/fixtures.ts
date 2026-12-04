import type { CaseRecord, Person, StageState } from './types.ts';

export const people: Person[] = [
  { id: 'admin', name: 'Nadia Khan', nameAr: 'نادية خان', role: 'admin' },
  { id: 'sarah', name: 'Sarah Mitchell', nameAr: 'سارة ميتشل', role: 'consultant' },
  { id: 'omar', name: 'Omar Rahman', nameAr: 'عمر رحمن', role: 'consultant' },
  { id: 'officer', name: 'Reem Malik', nameAr: 'ريم مالك', role: 'officer' },
  { id: 'layla', name: 'Layla Hassan', nameAr: 'ليلى حسن', role: 'student' },
  { id: 'mariam', name: 'Mariam Saleh', nameAr: 'مريم صالح', role: 'student' },
  { id: 'host', name: 'Willow Homestay', nameAr: 'ويلو للإقامة العائلية', role: 'provider' },
  { id: 'finance', name: 'Daniel Reed', nameAr: 'دانيال ريد', role: 'finance' },
];

function caseRecord(caseDetails: Pick<CaseRecord, 'id' | 'studentName' | 'studentActorId' | 'route' | 'programme' | 'programmeAr' | 'institution' | 'intake' | 'isMinor' | 'assignedTo' | 'providerId'>): CaseRecord {
  return {
    ...caseDetails,
    steps: {},
    handoff: null,
    override: null,
    history: [],
    commission: { invoiced: 0, received: 0 },
    supplier: { invoiced: 0, paid: 0 },
    booking: { quote: 0, change: 0, reference: '', checkIn: '' },
  };
}

export function seedState(): StageState {
  const university = caseRecord({
    id: 'BW-1001',
    studentName: 'Layla Hassan',
    studentActorId: 'layla',
    route: 'university',
    programme: 'BSc Computer Science',
    programmeAr: 'بكالوريوس علوم الحاسوب',
    institution: 'Example North University',
    intake: '2027-09-20',
    isMinor: false,
    assignedTo: 'sarah',
    providerId: null,
  });
  university.steps = {
    onboard: { actorId: 'layla', at: '2026-12-01T09:00:00.000Z' },
    attach_passport: { actorId: 'layla', at: '2026-12-01T09:10:00.000Z', note: 'DEMO-PASSPORT.pdf' },
  };
  university.history = [
    { id: 'seed-1', kind: 'step', step: 'onboard', at: '2026-12-01T09:00:00.000Z', actorId: 'layla' },
    { id: 'seed-2', kind: 'assign', at: '2026-12-01T09:05:00.000Z', actorId: 'admin', detail: 'Sarah Mitchell' },
    { id: 'seed-3', kind: 'step', step: 'attach_passport', at: '2026-12-01T09:10:00.000Z', actorId: 'layla' },
  ];
  const english = caseRecord({
    id: 'BW-1002',
    studentName: 'Mariam Saleh',
    studentActorId: 'mariam',
    route: 'english',
    programme: 'General English with homestay',
    programmeAr: 'اللغة الإنجليزية العامة مع إقامة عائلية',
    institution: 'Example West Language School',
    intake: '2027-04-12',
    isMinor: true,
    assignedTo: null,
    providerId: 'host',
  });

  return { revision: 0, cases: [university, english] };
}
