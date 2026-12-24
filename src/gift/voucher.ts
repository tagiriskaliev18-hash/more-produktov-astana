import { cleanGreeting, type Greeting } from './message';

export type Voucher = { amount: number; number: string; token: string };
export type Present = { voucher: Voucher; greeting: Greeting; edit: boolean };

function encode(value: string) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(value)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Некорректная ссылка');
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

// Only the merchant's public verification key is shipped. Payment and redemption
// are checked separately in the private shop register.
async function verifyVoucher(token: string): Promise<Voucher> {
  const bytes = decode(token);
  if (bytes.length !== 76) throw new Error('Неверный номер');
  const data = bytes.slice(0, 12);
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256',
    x: 'D-CINK7m4CVSwOEdkWcEZjTComPpORjDms67k20vMq4',
    y: 'hX-Pu84_X99CWizQAbYuvm2Ch2bGmdtW9VtIoknMBg0',
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes.slice(12), data);
  const id = new TextDecoder().decode(data);
  if (!valid || !/^(10|20|30):\d{9}$/.test(id)) throw new Error('Неверная подпись');
  return { amount: Number(id.slice(0,2)), number: id.slice(3), token };
}

export async function readPresent(hash: string): Promise<Present> {
  if (hash.length > 1800) throw new Error('Слишком длинная ссылка');
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get('g');
  const demo = params.get('demo') ?? '20';
  if (!token && (hash && !params.has('demo') || params.has('g') || !/^(10|20|30)$/.test(demo))) {
    throw new Error('Неполная ссылка');
  }
  const voucher = token ? await verifyVoucher(token) : { amount: Number(demo), number: '', token: '' };
  const note = params.get('m');
  let greeting = cleanGreeting({});
  if (note) {
    const fields: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decode(note)));
    if (!Array.isArray(fields) || fields.length !== 3 || fields.some(f => typeof f !== 'string')) {
      throw new Error('Неверная подпись открытки');
    }
    greeting = cleanGreeting({to: fields[0], from: fields[1], note: fields[2]});
  }
  return { voucher, greeting, edit: params.has('edit') };
}

export function giftLink(voucher: Voucher, greeting: Greeting) {
  const url = new URL(location.pathname, location.origin);
  const {to, from, note} = cleanGreeting(greeting);
  const base = voucher.token ? 'g=' + voucher.token : 'demo=' + voucher.amount;
  url.hash = base + (to || from || note ? '&m=' + encode(JSON.stringify([to, from, note])) : '');
  return url.href;
}
