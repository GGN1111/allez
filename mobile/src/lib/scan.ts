// The server's alphabet: no 0, 1, I, L or O, which are easy to misread.
const CODE = /^[2-9A-HJKMNP-Z]{8}$/;

/** Reads the code from a label's address (https://…/p/CODE) or from typed text. Null if it is something else. */
export function parseProblemCode(text: string): string | null {
  const code = (/\/p\/([^/?#]+)\/?(?:[?#].*)?$/.exec(text)?.[1] ?? text).trim().toUpperCase();
  return CODE.test(code) ? code : null;
}
