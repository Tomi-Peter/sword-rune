declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: string): string;
  export function readFileSync(path: URL): Uint8Array;
  export function readFileSync(path: string): Uint8Array;
  export function existsSync(path: URL): boolean;
  export function readdirSync(path: URL): string[];
  export function mkdtempSync(prefix: string): string;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
  export function writeFileSync(path: string, data: string): void;
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void;
}
declare module 'node:crypto' {
  export interface Hash {
    update(data: Uint8Array | string): Hash;
    digest(encoding: string): string;
  }
  export function createHash(algorithm: string): Hash;
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
}
