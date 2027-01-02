// Storage adapter. Default: JSON file (single-instance / small scale).
// Production: implement the same interface over PostgreSQL (see schema.sql and
// README) and set DATABASE_URL; the game logic only depends on this interface.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export class JsonStore {
  constructor(path) {
    this.path = path;
    try { this.db = JSON.parse(readFileSync(path, 'utf8')); }
    catch { this.db = { accounts: {}, parties: {}, seq: 0 }; }
  }
  get dbShape() { return this.db; }
  persist() {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(this.db));
  }
}
export class MemoryStore {
  constructor() { this.db = { accounts: {}, parties: {}, seq: 0 }; }
  get dbShape() { return this.db; }
  persist() { /* in-memory only (tests) */ }
}
