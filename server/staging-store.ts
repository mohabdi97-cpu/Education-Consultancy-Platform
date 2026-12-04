import { BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedState } from '../src/staging/fixtures.ts';
import type { StageState } from '../src/staging/types.ts';

export type Room = 'showcase' | 'qa';
export interface SavedStage {
  state: StageState;
  secret: string;
}

interface VersionedStage {
  data: SavedStage;
  version: string;
}

export class MissingStagingStorage extends Error {}

const newStage = (): SavedStage => ({ state: seedState(), secret: randomBytes(32).toString('hex') });
const privateBlobOptions = { access: 'private', addRandomSuffix: false, contentType: 'application/json' } as const;
let database: DatabaseSync | undefined;

function localDatabase() {
  if (!database) {
    const path = resolve(process.env.BRIDGEWAY_STAGING_DB ?? '.bridgeway/staging.sqlite');
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    database = new DatabaseSync(path);
    database.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS staging (room TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)');
  }
  return database;
}

function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function blobPath(room: Room) {
  return `bridgeway-staging/v1/${room}.json`;
}

async function readBlob(room: Room): Promise<VersionedStage | null> {
  const blob = await get(blobPath(room), { access: 'private', useCache: false });
  if (!blob) return null;
  if (blob.statusCode !== 200) throw new Error('Staging storage could not be read');
  return { data: await new Response(blob.stream).json() as SavedStage, version: blob.blob.etag };
}

export async function readStage(room: Room): Promise<VersionedStage> {
  if (blobEnabled()) {
    const previous = await readBlob(room);
    if (previous) return previous;
    const data = newStage();
    try {
      const created = await put(blobPath(room), JSON.stringify(data), privateBlobOptions);
      return { data, version: created.etag };
    } catch (error) {
      // A different request may have created the initial room between GET and PUT.
      const created = await readBlob(room);
      if (created) return created;
      throw error;
    }
  }

  if (process.env.VERCEL) throw new MissingStagingStorage('Private storage is not connected');
  const db = localDatabase();
  const lookup = db.prepare('SELECT revision, data FROM staging WHERE room = ?');
  let row = lookup.get(room);
  if (!row) {
    const data = newStage();
    db.prepare('INSERT OR IGNORE INTO staging (room, revision, data) VALUES (?, ?, ?)').run(room, data.state.revision, JSON.stringify(data));
    row = lookup.get(room);
  }
  if (!row) throw new Error('The staging workspace could not be created');
  return { data: JSON.parse(String(row.data)) as SavedStage, version: String(row.revision) };
}

export async function writeStage(room: Room, previous: VersionedStage, state: StageState) {
  const data = JSON.stringify({ ...previous.data, state });
  if (blobEnabled()) {
    const path = blobPath(room);
    // The storage API issues the ETag used for conditional writes. Confirm that
    // the room we read before fetching it still matches the uncached read after it.
    const metadata = await head(path);
    const latest = await readBlob(room);
    if (!metadata.etag || !latest || latest.data.state.revision !== previous.data.state.revision || latest.data.secret !== previous.data.secret) return false;
    try {
      await put(path, data, { ...privateBlobOptions, ifMatch: metadata.etag });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      throw error;
    }
  }
  if (process.env.VERCEL) throw new MissingStagingStorage('Private storage is not connected');
  const result = localDatabase().prepare('UPDATE staging SET revision = ?, data = ? WHERE room = ? AND revision = ?')
    .run(state.revision, data, room, Number(previous.version));
  return Number(result.changes) === 1;
}
