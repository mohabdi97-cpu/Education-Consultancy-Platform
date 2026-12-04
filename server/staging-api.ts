import { createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { canViewCase, viewCase, applyCommand } from '../src/staging/domain.ts';
import { people } from '../src/staging/fixtures.ts';
import { steps, type Command, type Person, type Snapshot, type StageState } from '../src/staging/types.ts';
import { MissingStagingStorage, readStage, writeStage, type Room } from './staging-store.ts';

type Request = IncomingMessage & { body?: unknown };
const maxBody = 8_192;
const cookieLifetime = 6 * 60 * 60;

function json(response: ServerResponse, status: number, data: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
}

function cookieName(room: Room) {
  return `bridgeway_stage_${room}`;
}

function signature(secret: string, value: string) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

function setSession(request: Request, response: ServerResponse, room: Room, secret: string, actor: Person | null) {
  const expiry = Math.floor(Date.now() / 1000) + cookieLifetime;
  const value = actor ? `${actor.id}.${expiry}` : '';
  const token = actor ? `${value}.${signature(secret, `${room}/${value}`)}` : '';
  const secure = process.env.VERCEL || request.headers['x-forwarded-proto'] === 'https';
  response.setHeader('Set-Cookie', `${cookieName(room)}=${token}; Path=/api/staging; HttpOnly; SameSite=Strict; Max-Age=${actor ? cookieLifetime : 0}${secure ? '; Secure' : ''}`);
}

function sessionToken(request: Request, room: Room) {
  const name = cookieName(room) + '=';
  return request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(name))?.slice(name.length) ?? '';
}

function actorFromToken(token: string, secret: string, room: Room) {
  const [id, expiry, received, extra] = token.split('.');
  if (!id || !expiry || !received || extra || !/^\d{10}$/.test(expiry) || Number(expiry) <= Date.now() / 1000) return null;
  const expected = Buffer.from(signature(secret, `${room}/${id}.${expiry}`));
  const actual = Buffer.from(received);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  return people.find(person => person.id === id) ?? null;
}

function snapshot(state?: StageState, actor: Person | null = null): Snapshot {
  const cases = actor && state ? state.cases.filter(item => canViewCase(item, actor)).map(item => viewCase(item, actor, people)) : [];
  return { actor, people, cases, revision: state?.revision ?? 0 };
}

function sameOrigin(request: Request) {
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (!origin || !host) return false;
  const protocol = process.env.VERCEL || request.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return origin === `${protocol}://${host}`;
}

async function readBody(request: Request): Promise<unknown> {
  if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) throw new Error('Invalid format');
  if (Number(request.headers['content-length']) > maxBody) throw new Error('Request too large');
  if (request.body !== undefined) {
    const value = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
    if (Buffer.byteLength(value) > maxBody) throw new Error('Request too large');
    return JSON.parse(value);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.from(chunk as Uint8Array);
    size += buffer.length;
    if (size > maxBody) throw new Error('Request too large');
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const isObject = (data: unknown): data is Record<string, unknown> => !!data && typeof data === 'object' && !Array.isArray(data);
const isText = (data: unknown, limit: number): data is string => typeof data === 'string' && data.length <= limit;
const optionalNote = (data: unknown) => data === undefined || isText(data, 600);

function parseCommand(value: unknown): Command | null {
  if (!isObject(value)) return null;
  switch (value.type) {
    case 'assign':
      return isText(value.to, 50) ? { type: value.type, to: value.to } : null;
    case 'handoff':
      return isText(value.to, 50) && isText(value.title, 100) && isText(value.dueOn, 10) && isText(value.note, 600)
        ? { type: value.type, to: value.to, title: value.title, dueOn: value.dueOn, note: value.note } : null;
    case 'finish_handoff':
      return optionalNote(value.note) ? { type: value.type, note: value.note as string | undefined } : null;
    case 'step': {
      const step = steps.find(item => item === value.step);
      return step && optionalNote(value.note) && (value.amount === undefined || Number.isSafeInteger(value.amount))
        ? { type: value.type, step, note: value.note as string | undefined, amount: value.amount as number | undefined } : null;
    }
    case 'override':
    case 'clear_override':
      return isText(value.reason, 600) ? { type: value.type, reason: value.reason } : null;
    default:
      return null;
  }
}

export default async function stagingApi(request: Request, response: ServerResponse) {
  const room: Room = new URL(request.url ?? '/', 'https://bridgeway.invalid').searchParams.get('room') === 'qa' ? 'qa' : 'showcase';
  try {
    if (request.method === 'GET') {
      const token = sessionToken(request, room);
      if (!token) return json(response, 200, snapshot());
      const { data } = await readStage(room);
      return json(response, 200, snapshot(data.state, actorFromToken(token, data.secret, room)));
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, POST');
      return json(response, 405, { error: 'Method not supported' });
    }
    if (!sameOrigin(request)) return json(response, 403, { error: 'Requests must come from this staging workspace.' });

    let payload: unknown;
    try {
      payload = await readBody(request);
    } catch {
      return json(response, 400, { error: 'Send a valid staging request.' });
    }
    if (!isObject(payload)) return json(response, 400, { error: 'Send a valid staging request.' });

    if (payload.action === 'sign-out') {
      setSession(request, response, room, '', null);
      return json(response, 200, snapshot());
    }
    if (payload.action === 'sign-in') {
      const actor = people.find(person => person.id === payload.personId);
      if (!actor) return json(response, 400, { error: 'Choose one of the fictional demo accounts.' });
      const { data } = await readStage(room);
      setSession(request, response, room, data.secret, actor);
      return json(response, 200, snapshot(data.state, actor));
    }
    if (payload.action !== 'command' || !isText(payload.caseId, 40)) {
      return json(response, 400, { error: 'Send a valid case action.' });
    }
    const command = parseCommand(payload.command);
    if (!command) return json(response, 400, { error: 'Send a valid case action.' });
    const token = sessionToken(request, room);
    if (!token) return json(response, 401, { error: 'Choose a demo account first.' });

    // Reapply against the latest record if another actor wrote before this request.
    for (let attempt = 0; attempt < 4; attempt++) {
      const previous = await readStage(room);
      const actor = actorFromToken(token, previous.data.secret, room);
      if (!actor) return json(response, 401, { error: 'Your demo session expired. Choose an account again.' });
      const state = previous.data.state;
      const record = state.cases.find(item => item.id === payload.caseId);
      if (!record || !canViewCase(record, actor)) return json(response, 404, { error: 'This case is unavailable to this account.' });
      const result = applyCommand(record, actor, people, command);
      if (!result.ok) return json(response, 409, { error: result.error, errorAr: result.errorAr });
      const next = { revision: state.revision + 1, cases: state.cases.map(item => item.id === record.id ? result.record : item) };
      if (await writeStage(room, previous, next)) return json(response, 200, snapshot(next, actor));
    }
    return json(response, 409, { error: 'The case changed while saving. Refresh and try again.' });
  } catch (error) {
    if (error instanceof MissingStagingStorage) {
      return json(response, 503, { error: 'Staging needs its private data store connected.' });
    }
    console.error('Bridgeway staging storage or request failed', error instanceof Error ? error.name : 'UnknownError');
    return json(response, 503, { error: 'The staging workspace is temporarily unavailable.' });
  }
}
