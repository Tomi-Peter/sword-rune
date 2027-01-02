declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: string): string;
  export function readFileSync(path: URL): Uint8Array;
  export function existsSync(path: URL): boolean;
  export function readdirSync(path: URL): string[];
}
declare module 'node:crypto' {
  export interface Hash {
    update(data: Uint8Array | string): Hash;
    digest(encoding: string): string;
  }
  export function createHash(algorithm: string): Hash;
}
