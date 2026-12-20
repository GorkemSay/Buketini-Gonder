/**
 * Platform-agnostic SQL adapter normalizing both Node's built-in node:sqlite
 * DatabaseSync and async edge D1-style bindings behind one small interface.
 */

export function createNodeSqliteAdapter(databaseSync) {
  databaseSync.exec('PRAGMA foreign_keys = ON;');

  return {
    async first(sql, params = []) {
      const stmt = databaseSync.prepare(sql);
      const row = stmt.get(...params);
      return row ?? null;
    },
    async all(sql, params = []) {
      const stmt = databaseSync.prepare(sql);
      return stmt.all(...params);
    },
    async run(sql, params = []) {
      const stmt = databaseSync.prepare(sql);
      const result = stmt.run(...params);
      return {
        changes: Number(result?.changes ?? 0),
        lastInsertRowid: result?.lastInsertRowid ?? null
      };
    },
    async exec(sql) {
      databaseSync.exec(sql);
    }
  };
}

export function createD1LikeAdapter(binding) {
  return {
    async first(sql, params = []) {
      const stmt = binding.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      const row = await bound.first();
      return row ?? null;
    },
    async all(sql, params = []) {
      const stmt = binding.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      const res = await bound.all();
      return Array.isArray(res) ? res : (res?.results ?? []);
    },
    async run(sql, params = []) {
      const stmt = binding.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      const res = await bound.run();
      return {
        changes: Number(res?.meta?.changes ?? res?.changes ?? 0),
        lastInsertRowid: res?.meta?.last_row_id ?? res?.lastInsertRowid ?? null
      };
    },
    async exec(sql) {
      await binding.exec(sql);
    }
  };
}

export function normalizeSqlAdapter(input) {
  if (!input) {
    throw new Error('Database adapter or binding is required.');
  }
  if (
    typeof input.first === 'function' &&
    typeof input.all === 'function' &&
    typeof input.run === 'function' &&
    typeof input.exec === 'function'
  ) {
    return input;
  }
  if (typeof input.prepare === 'function' && typeof input.exec === 'function') {
    // Distinguish synchronous node:sqlite statements from async edge D1 bindings
    const isSyncSqlite =
      typeof input.isOpen === 'boolean' ||
      (typeof input.open === 'function' && typeof input.close === 'function') ||
      input.constructor?.name === 'DatabaseSync';
    return isSyncSqlite ? createNodeSqliteAdapter(input) : createD1LikeAdapter(input);
  }
  throw new Error('Unsupported SQL database instance.');
}
