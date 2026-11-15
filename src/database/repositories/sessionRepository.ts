import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from '@/database/database';
import { type SegmentRow, type SessionRow, mapSegment, mapSession } from '@/database/mappers';
import type { SessionDetails, SessionSegment } from '@/types/models';
import { getTimeZone } from '@/utils/date';
import { AppError } from '@/utils/errors';
import { createId } from '@/utils/uuid';

interface DetailsRow extends SessionRow {
  activity_name: string;
  category_id: string;
  category_name: string;
  category_color: string;
}

async function attachSegments(db: SQLiteDatabase, row: DetailsRow): Promise<SessionDetails> {
  const segmentRows = await db.getAllAsync<SegmentRow>(
    'SELECT * FROM session_segments WHERE session_id = ? ORDER BY started_at_utc',
    [row.id],
  );
  return {
    ...mapSession(row),
    activityName: row.activity_name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    segments: segmentRows.map(mapSegment),
  };
}

const detailsSql = `
  SELECT s.*, a.name AS activity_name, c.id AS category_id,
         c.name AS category_name, c.color AS category_color
  FROM sessions s
  JOIN activities a ON a.id = s.activity_id
  JOIN categories c ON c.id = a.category_id`;

export async function getActiveSession(): Promise<SessionDetails | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DetailsRow>(
    `${detailsSql} WHERE s.status IN ('running', 'paused') LIMIT 1`,
  );
  return row ? attachSegments(db, row) : null;
}

export async function getSession(id: string): Promise<SessionDetails | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DetailsRow>(`${detailsSql} WHERE s.id = ?`, [id]);
  return row ? attachSegments(db, row) : null;
}

export async function listSessions(options?: {
  search?: string;
  categoryId?: string;
  activityId?: string;
  startUtc?: string;
  endUtc?: string;
}): Promise<SessionDetails[]> {
  const db = await getDatabase();
  const where = ["s.status = 'completed'"];
  const params: string[] = [];
  if (options?.search) {
    where.push('(a.name LIKE ? OR c.name LIKE ? OR s.notes LIKE ?)');
    const pattern = `%${options.search}%`;
    params.push(pattern, pattern, pattern);
  }
  if (options?.categoryId) {
    where.push('c.id = ?');
    params.push(options.categoryId);
  }
  if (options?.activityId) {
    where.push('a.id = ?');
    params.push(options.activityId);
  }
  if (options?.startUtc) {
    where.push('s.ended_at_utc > ?');
    params.push(options.startUtc);
  }
  if (options?.endUtc) {
    where.push('s.started_at_utc < ?');
    params.push(options.endUtc);
  }
  const rows = await db.getAllAsync<DetailsRow>(
    `${detailsSql} WHERE ${where.join(' AND ')} ORDER BY s.started_at_utc DESC`,
    params,
  );
  return Promise.all(rows.map((row) => attachSegments(db, row)));
}

export async function startSession(
  activityId: string,
  start: Date,
  notes?: string,
): Promise<string> {
  const db = await getDatabase();
  const nowDate = new Date();
  if (Number.isNaN(start.getTime()) || start.getTime() > nowDate.getTime()) {
    throw new AppError('La hora de inicio no puede estar en el futuro.', 'FUTURE_START');
  }
  const now = nowDate.toISOString();
  const startedAt = start.toISOString();
  const sessionId = createId();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const active = await transaction.getFirstAsync<{ id: string }>(
      "SELECT id FROM sessions WHERE status IN ('running', 'paused') LIMIT 1",
    );
    if (active) throw new AppError('Ya existe una sesión activa.', 'ACTIVE_SESSION_EXISTS');
    await transaction.runAsync(
      `INSERT INTO sessions
       (id, activity_id, started_at_utc, status, notes, entry_type, created_at, updated_at)
       VALUES (?, ?, ?, 'running', ?, 'timer', ?, ?)`,
      [sessionId, activityId, startedAt, notes?.trim() || null, now, now],
    );
    await transaction.runAsync(
      `INSERT INTO session_segments
       (id, session_id, started_at_utc, time_zone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [createId(), sessionId, startedAt, getTimeZone(), now, now],
    );
  });
  return sessionId;
}

export async function pauseSession(sessionId: string, at = new Date()): Promise<void> {
  const db = await getDatabase();
  const endedAt = at.toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const session = await transaction.getFirstAsync<SessionRow>(
      "SELECT * FROM sessions WHERE id = ? AND status = 'running'",
      [sessionId],
    );
    if (!session) throw new AppError('La sesión ya no está en ejecución.', 'NOT_RUNNING');
    const segment = await transaction.getFirstAsync<SegmentRow>(
      'SELECT * FROM session_segments WHERE session_id = ? AND ended_at_utc IS NULL',
      [sessionId],
    );
    if (!segment || endedAt <= segment.started_at_utc) {
      throw new AppError('El segmento activo contiene fechas inválidas.', 'INVALID_SEGMENT');
    }
    await transaction.runAsync(
      'UPDATE session_segments SET ended_at_utc = ?, updated_at = ? WHERE id = ?',
      [endedAt, endedAt, segment.id],
    );
    await transaction.runAsync(
      "UPDATE sessions SET status = 'paused', updated_at = ? WHERE id = ?",
      [endedAt, sessionId],
    );
  });
}

export async function resumeSession(sessionId: string, at = new Date()): Promise<void> {
  const db = await getDatabase();
  const now = at.toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const result = await transaction.runAsync(
      "UPDATE sessions SET status = 'running', updated_at = ? WHERE id = ? AND status = 'paused'",
      [now, sessionId],
    );
    if (result.changes !== 1) throw new AppError('La sesión ya no está pausada.', 'NOT_PAUSED');
    await transaction.runAsync(
      `INSERT INTO session_segments
       (id, session_id, started_at_utc, time_zone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [createId(), sessionId, now, getTimeZone(), now, now],
    );
  });
}

export async function finishSession(sessionId: string, at = new Date()): Promise<void> {
  const db = await getDatabase();
  const now = at.toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const session = await transaction.getFirstAsync<SessionRow>(
      "SELECT * FROM sessions WHERE id = ? AND status IN ('running', 'paused')",
      [sessionId],
    );
    if (!session) throw new AppError('La sesión ya fue finalizada.', 'ALREADY_FINISHED');
    if (now <= session.started_at_utc)
      throw new AppError('La finalización debe ser posterior al inicio.', 'INVALID_END');
    if (session.status === 'running') {
      const segment = await transaction.getFirstAsync<SegmentRow>(
        'SELECT * FROM session_segments WHERE session_id = ? AND ended_at_utc IS NULL',
        [sessionId],
      );
      if (!segment || now <= segment.started_at_utc)
        throw new AppError('Segmento activo inválido.', 'INVALID_SEGMENT');
      await transaction.runAsync(
        'UPDATE session_segments SET ended_at_utc = ?, updated_at = ? WHERE id = ?',
        [now, now, segment.id],
      );
    }
    await transaction.runAsync(
      "UPDATE sessions SET status = 'completed', ended_at_utc = ?, updated_at = ? WHERE id = ?",
      [now, now, sessionId],
    );
  });
}

export async function cancelSession(sessionId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM sessions WHERE id = ? AND status IN ('running', 'paused')", [
    sessionId,
  ]);
}

export async function updateSessionNote(sessionId: string, notes: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE sessions SET notes = ?, updated_at = ? WHERE id = ?', [
    notes.trim() || null,
    new Date().toISOString(),
    sessionId,
  ]);
}

export async function findOverlaps(
  startUtc: string,
  endUtc: string,
  excludingId?: string,
): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total FROM session_segments seg
     JOIN sessions s ON s.id = seg.session_id
     WHERE s.status = 'completed' AND seg.started_at_utc < ? AND seg.ended_at_utc > ?
       AND (? IS NULL OR s.id != ?)`,
    [endUtc, startUtc, excludingId ?? null, excludingId ?? null],
  );
  return row?.total ?? 0;
}

export async function createManualSession(input: {
  activityId: string;
  start: Date;
  end: Date;
  notes?: string;
}): Promise<string> {
  if (
    Number.isNaN(input.start.getTime()) ||
    Number.isNaN(input.end.getTime()) ||
    input.end <= input.start
  ) {
    throw new AppError('La hora final debe ser posterior a la inicial.', 'INVALID_RANGE');
  }
  const db = await getDatabase();
  const now = new Date().toISOString();
  const id = createId();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO sessions
       (id, activity_id, started_at_utc, ended_at_utc, status, notes, entry_type, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'completed', ?, 'manual', ?, ?)`,
      [
        id,
        input.activityId,
        input.start.toISOString(),
        input.end.toISOString(),
        input.notes?.trim() || null,
        now,
        now,
      ],
    );
    await transaction.runAsync(
      `INSERT INTO session_segments
       (id, session_id, started_at_utc, ended_at_utc, time_zone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [createId(), id, input.start.toISOString(), input.end.toISOString(), getTimeZone(), now, now],
    );
  });
  return id;
}

export async function editCompletedSession(input: {
  id: string;
  activityId: string;
  start: Date;
  end: Date;
  notes?: string;
}): Promise<void> {
  if (input.end <= input.start)
    throw new AppError('La hora final debe ser posterior a la inicial.', 'INVALID_RANGE');
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const result = await transaction.runAsync(
      `UPDATE sessions SET activity_id = ?, started_at_utc = ?, ended_at_utc = ?, notes = ?,
       updated_at = ? WHERE id = ? AND status = 'completed'`,
      [
        input.activityId,
        input.start.toISOString(),
        input.end.toISOString(),
        input.notes?.trim() || null,
        now,
        input.id,
      ],
    );
    if (result.changes !== 1)
      throw new AppError('No se encontró la sesión terminada.', 'SESSION_NOT_FOUND');
    await transaction.runAsync('DELETE FROM session_segments WHERE session_id = ?', [input.id]);
    await transaction.runAsync(
      `INSERT INTO session_segments
       (id, session_id, started_at_utc, ended_at_utc, time_zone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        createId(),
        input.id,
        input.start.toISOString(),
        input.end.toISOString(),
        getTimeZone(),
        now,
        now,
      ],
    );
  });
}

export async function deleteCompletedSession(id: string): Promise<SessionDetails> {
  const existing = await getSession(id);
  if (!existing || existing.status !== 'completed')
    throw new AppError('No se encontró la sesión.', 'SESSION_NOT_FOUND');
  const db = await getDatabase();
  await db.runAsync("DELETE FROM sessions WHERE id = ? AND status = 'completed'", [id]);
  return existing;
}

export async function restoreDeletedSession(session: SessionDetails): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO sessions
       (id, activity_id, started_at_utc, ended_at_utc, status, notes, entry_type, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        session.id,
        session.activityId,
        session.startedAtUtc,
        session.endedAtUtc,
        session.status,
        session.notes,
        session.entryType,
        session.createdAt,
        session.updatedAt,
      ],
    );
    for (const segment of session.segments) await insertSegment(transaction, segment);
  });
}

async function insertSegment(db: SQLiteDatabase, segment: SessionSegment): Promise<void> {
  await db.runAsync(
    `INSERT INTO session_segments
     (id, session_id, started_at_utc, ended_at_utc, time_zone, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      segment.id,
      segment.sessionId,
      segment.startedAtUtc,
      segment.endedAtUtc,
      segment.timeZone,
      segment.createdAt,
      segment.updatedAt,
    ],
  );
}
