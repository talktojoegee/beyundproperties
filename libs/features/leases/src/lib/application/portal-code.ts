import { randomInt } from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomPortalCode() {
  let body = '';
  for (let index = 0; index < 6; index += 1) {
    body += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `TN-${body}`;
}

export async function allocatePortalCode(
  findExisting: (code: string) => Promise<boolean>,
) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const portalCode = randomPortalCode();
    if (!(await findExisting(portalCode))) {
      return portalCode;
    }
  }
  throw new Error('Could not allocate a tenant ID');
}
