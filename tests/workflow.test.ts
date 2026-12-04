import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCommand, canViewCase, viewCase } from '../src/staging/domain.ts';
import { people, seedState } from '../src/staging/fixtures.ts';
import type { CaseRecord, Command, JourneyStep } from '../src/staging/types.ts';

const now = '2026-12-04T11:00:00.000Z';

function actor(id: string) {
  const person = people.find((candidate) => candidate.id === id);
  assert.ok(person, `Missing demo actor ${id}`);
  return person;
}

function fixture(id: string) {
  const record = seedState().cases.find((candidate) => candidate.id === id);
  assert.ok(record, `Missing demo case ${id}`);
  return record;
}

function run(record: CaseRecord, actorId: string, command: Command) {
  const result = applyCommand(record, actor(actorId), people, command, now);
  assert.ok(result.ok, result.ok ? undefined : result.error);
  return result.record;
}

function reject(record: CaseRecord, actorId: string, command: Command) {
  const before = structuredClone(record);
  const result = applyCommand(record, actor(actorId), people, command, now);
  assert.equal(result.ok, false);
  assert.deepEqual(record, before);
}

function step(record: CaseRecord, actorId: string, name: JourneyStep, note?: string, amount?: number) {
  return run(record, actorId, { type: 'step', step: name, note, amount });
}

function status(record: CaseRecord) {
  return viewCase(record, actor('admin'), people).status;
}

test('case ownership and an open handoff grant distinct access', () => {
  const original = fixture('BW-1001');
  assert.equal(canViewCase(original, actor('layla')), true);
  assert.equal(canViewCase(original, actor('mariam')), false);
  assert.equal(canViewCase(original, actor('host')), false);
  assert.equal(canViewCase(original, actor('sarah')), true);
  assert.equal(canViewCase(original, actor('omar')), false);
  reject(original, 'mariam', { type: 'step', step: 'attach_transcript' });

  const handoff = run(original, 'sarah', {
    type: 'handoff',
    to: 'omar',
    title: 'Follow up with the university',
    dueOn: '2026-12-09',
    note: 'Ask the admissions team to confirm the deadline.',
  });
  assert.equal(original.handoff, null);
  assert.equal(handoff.assignedTo, 'sarah');
  assert.equal(handoff.handoff?.ownerId, 'omar');
  assert.equal(canViewCase(handoff, actor('omar')), true);
  assert.deepEqual(handoff.history.at(-1)?.actorId, 'sarah');
  reject(handoff, 'layla', { type: 'finish_handoff' });

  const closed = run(handoff, 'omar', { type: 'finish_handoff', note: 'Follow-up recorded.' });
  assert.ok(closed.handoff?.completedAt);
  assert.equal(canViewCase(closed, actor('omar')), false);
  assert.equal(closed.history.at(-1)?.actorId, 'omar');

  const reassigned = run(closed, 'admin', { type: 'assign', to: 'omar' });
  assert.equal(reassigned.assignedTo, 'omar');
  assert.equal(canViewCase(reassigned, actor('sarah')), false);
  assert.equal(canViewCase(reassigned, actor('omar')), true);
});

test('an audited completion override preserves the calculated status and evidence requirements', () => {
  const record = fixture('BW-1001');
  assert.equal(status(record), 'pending');
  reject(record, 'layla', { type: 'override', reason: 'Set my application complete.' });
  reject(record, 'admin', { type: 'override', reason: '   ' });

  const overridden = run(record, 'admin', { type: 'override', reason: 'Verified an external exception.' });
  const view = viewCase(overridden, actor('admin'), people);
  assert.equal(view.status, 'completed');
  assert.equal(view.calculatedStatus, 'pending');
  assert.equal(overridden.override?.previousStatus, 'pending');
  assert.equal(overridden.override?.actorId, 'admin');
  assert.equal(overridden.override?.at, now);
  assert.equal(overridden.override?.note, 'Verified an external exception.');
  assert.deepEqual(overridden.steps, record.steps);
  reject(overridden, 'sarah', { type: 'step', step: 'submit_application', note: 'REF-1' });

  const cleared = run(overridden, 'admin', { type: 'clear_override', reason: 'Return to calculated status.' });
  assert.equal(cleared.override, null);
  assert.equal(status(cleared), 'pending');
  assert.deepEqual(cleared.history.slice(-2).map((event) => event.kind), ['override', 'clear_override']);
});

test('the university journey records CAS, official visa and commission as separate milestones', () => {
  let record = fixture('BW-1001');
  assert.equal(status(record), 'pending');
  reject(record, 'sarah', { type: 'step', step: 'submit_application', note: 'UNI-701' });

  if (!record.steps.attach_passport) record = step(record, 'layla', 'attach_passport', 'sample-passport.pdf');
  record = step(record, 'layla', 'attach_transcript', 'sample-transcript.pdf');
  record = step(record, 'sarah', 'review_documents');
  record = step(record, 'sarah', 'submit_application', 'UNI-701');
  assert.equal(status(record), 'progressing');
  record = step(record, 'sarah', 'record_offer', 'Sample conditional offer');
  record = step(record, 'layla', 'accept_offer');
  record = step(record, 'sarah', 'record_deposit', 'Example deposit reference');
  record = step(record, 'sarah', 'record_cas', 'Example CAS reference');
  assert.ok(record.steps.record_cas);
  assert.equal(record.steps.record_visa, undefined);
  assert.notEqual(status(record), 'completed');
  reject(record, 'layla', { type: 'step', step: 'record_visa', note: 'Cannot self-approve' });

  record = step(record, 'sarah', 'record_visa', 'Sample official outcome recorded');
  record = step(record, 'layla', 'confirm_arrival');
  assert.equal(status(record), 'completed');
  reject(record, 'sarah', { type: 'step', step: 'issue_commission', amount: 120_000 });
  reject(record, 'finance', { type: 'step', step: 'issue_commission' });
  record = step(record, 'finance', 'issue_commission', 'INV-UNI-01', 120_000);
  record = step(record, 'finance', 'receive_commission', 'RECEIPT-UNI-01', 45_000);
  assert.equal(record.commission.invoiced - record.commission.received, 75_000);
  assert.equal(record.supplier.invoiced, 0);
  assert.equal(status(record), 'completed');
  assert.equal(viewCase(record, actor('layla'), people).record.commission.invoiced, 0);
  assert.equal(viewCase(record, actor('finance'), people).record.steps.attach_passport, undefined);
  reject(record, 'finance', { type: 'step', step: 'receive_commission', amount: 75_001 });
  record = step(record, 'finance', 'receive_commission', 'RECEIPT-UNI-02', 75_000);
  assert.equal(record.commission.invoiced, record.commission.received);
  assert.equal(status(record), 'completed');
});

test('the English journey needs guardian clearance and reopens a changed booking', () => {
  let record = fixture('BW-1002');
  assert.equal(record.isMinor, true);
  assert.equal(record.assignedTo, null);
  assert.equal(canViewCase(record, actor('sarah')), false);
  assert.equal(canViewCase(record, actor('finance')), false);
  if (!record.steps.onboard) record = step(record, 'mariam', 'onboard');
  assert.equal(record.assignedTo, null);
  reject(record, 'admin', { type: 'assign', to: 'sarah' });
  record = run(record, 'admin', { type: 'assign', to: 'officer' });
  if (!record.steps.attach_passport) record = step(record, 'mariam', 'attach_passport', 'sample-passport.pdf');
  record = step(record, 'officer', 'review_documents');
  record = step(record, 'officer', 'submit_application', 'ENG-201');
  record = step(record, 'officer', 'record_offer', 'Sample school acceptance');
  record = step(record, 'mariam', 'accept_offer');
  record = step(record, 'officer', 'exempt_visa', 'Demo case exemption');
  record = step(record, 'mariam', 'request_homestay', 'Two weeks near the language school');
  const providerView = viewCase(record, actor('host'), people);
  assert.equal(providerView.record.studentName, 'Demo applicant');
  assert.equal(providerView.record.studentActorId, '');
  assert.equal(providerView.record.steps.attach_passport, undefined);
  assert.equal(providerView.record.steps.exempt_visa, undefined);
  record = step(record, 'host', 'offer_quote', 'Homestay quote with breakfast', 90_000);
  record = step(record, 'mariam', 'accept_quote');
  reject(record, 'host', { type: 'step', step: 'confirm_booking', note: 'Check-in instructions' });
  reject(record, 'sarah', { type: 'step', step: 'safeguarding', note: 'Unqualified check' });

  record = step(record, 'officer', 'safeguarding', 'Demo guardian and approved-host checks recorded');
  record = step(record, 'host', 'confirm_booking', 'Check-in information for the demo host');
  record = step(record, 'mariam', 'decline_pickup');
  record = step(record, 'mariam', 'confirm_arrival');
  assert.equal(status(record), 'completed');
  assert.ok(record.booking.reference);
  assert.ok(record.booking.checkIn);

  record = step(record, 'finance', 'record_supplier_invoice', 'INV-HOST-01', 90_000);
  record = step(record, 'finance', 'pay_supplier', 'RECEIPT-HOST-01', 25_000);
  record = step(record, 'officer', 'change_booking', 'Extend the agreed booking by one night', 12_000);
  assert.notEqual(status(record), 'completed');
  assert.equal(record.supplier.invoiced - record.supplier.paid, 65_000);
  reject(record, 'finance', { type: 'step', step: 'pay_supplier', amount: 1 });

  record = step(record, 'host', 'reconfirm_booking', 'Check-in and changed dates confirmed');
  assert.equal(status(record), 'completed');
  assert.equal(record.supplier.invoiced - record.supplier.paid, 77_000);
  assert.equal(record.commission.invoiced, 0);
  reject(record, 'sarah', { type: 'step', step: 'pay_supplier', amount: 1 });
});
