import duckdb from 'duckdb';
import { PipelineError } from '../config.js';

export type DuckDbDatabase = duckdb.Database;
export type DuckDbConnection = duckdb.Connection;

export function openDatabase(): Promise<DuckDbDatabase> {
  return new Promise((resolve, reject) => {
    const db = new duckdb.Database(':memory:', (err) => {
      if (err) {
        reject(new PipelineError('database', `Failed to open DuckDB: ${err.message}`));
      } else {
        resolve(db);
      }
    });
  });
}

export function getConnection(db: DuckDbDatabase): Promise<DuckDbConnection> {
  return new Promise((resolve, reject) => {
    const conn = new duckdb.Connection(db, (err) => {
      if (err) {
        reject(new PipelineError('database', `Failed to create connection: ${err.message}`));
      } else {
        resolve(conn);
      }
    });
  });
}

export function closeDatabase(db: DuckDbDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) reject(new PipelineError('database', `Failed to close DuckDB: ${err.message}`));
      else resolve();
    });
  });
}
