import { DuckDbConnection } from './connect.js';
import { PipelineError } from '../config.js';

export interface QueryResult {
  [key: string]: unknown;
}

export function run(conn: DuckDbConnection, sql: string): Promise<void> {
  return new Promise((resolve, reject) => {
    conn.run(sql, (err) => {
      if (err)
        reject(
          new PipelineError('database', `SQL execution failed: ${err.message}`, {
            sql: sql.slice(0, 200),
          }),
        );
      else resolve();
    });
  });
}

export function query<T extends QueryResult = QueryResult>(
  conn: DuckDbConnection,
  sql: string,
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    conn.all(sql, (err, rows) => {
      if (err)
        reject(
          new PipelineError('database', `SQL query failed: ${err.message}`, {
            sql: sql.slice(0, 200),
          }),
        );
      else resolve((rows ?? []) as T[]);
    });
  });
}

export function queryOne<T extends QueryResult = QueryResult>(
  conn: DuckDbConnection,
  sql: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    conn.all(sql, (err, rows) => {
      if (err) {
        reject(
          new PipelineError('database', `SQL query failed: ${err.message}`, {
            sql: sql.slice(0, 200),
          }),
        );
      } else if (!rows || rows.length === 0) {
        reject(
          new PipelineError('database', 'Expected one row, got zero', { sql: sql.slice(0, 200) }),
        );
      } else {
        resolve(rows[0] as T);
      }
    });
  });
}
