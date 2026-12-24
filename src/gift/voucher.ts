import { cleanGreeting, type Greeting } from './message';

export type Voucher = { amount: number; number: string; token: string; used?: boolean };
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
  return { amount: Number(id.slice(0,2)), number: '', token };
}

async function request(action: 'issue'|'recipient'|'buyer', token: string) {
  const result = await fetch('/api/register', {
    method:'POST', headers:{'Content-Type':'application/json'}, cache:'no-store',
    body: JSON.stringify({action,token}), signal:AbortSignal.timeout(15000),
  });
  if (!result.ok) throw new Error(result.status===409?'Сертификат уже использован':'Не удалось загрузить сертификат');
  return result.json();
}

async function registered(token: string, buyer: boolean): Promise<Voucher> {
  if(!/^[a-f0-9]{32}$/.test(token)) throw new Error('Неполная ссылка');
  const data = await request(buyer?'buyer':'recipient', token);
  if(![10000,20000,30000].includes(data.amount) || (!buyer && !/^\d{9}$/.test(data.number))) {
    throw new Error('Неверный сертификат');
  }
  return {amount:data.amount/1000,number:data.number??'',token,used:Boolean(data.usedAt)};
}

export async function readPresent(hash: string): Promise<Present> {
  if (hash.length > 1800) throw new Error('Слишком длинная ссылка');
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get('g');
  const buyer = params.get('p');
  const recipient = params.get('r');
  const kinds = ['g','p','r','demo'].flatMap(key=>params.getAll(key));
  if(kinds.length>1 || kinds.includes('') || params.getAll('m').length>1 || (buyer && params.has('m'))) {
    throw new Error('Некорректная ссылка');
  }
  const demo = params.get('demo') ?? '20';
  if (!token && !buyer && !recipient && ((hash && !params.has('demo')) || !/^(10|20|30)$/.test(demo))) {
    throw new Error('Неполная ссылка');
  }
  const note = params.get('m');
  let greeting = cleanGreeting({});
  if (note !== null) {
    const fields: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decode(note)));
    if (!Array.isArray(fields) || fields.length !== 3 || fields.some(f => typeof f !== 'string')) {
      throw new Error('Неверная подпись открытки');
    }
    greeting = cleanGreeting({to: fields[0], from: fields[1], note: fields[2]});
  }
  if (buyer || recipient) {
    const voucher = await registered(buyer || recipient!,Boolean(buyer));
    return {voucher, greeting, edit:Boolean(buyer)};
  }
  let voucher = token ? await verifyVoucher(token) : {amount:Number(demo),number:'',token:''};
  // Preserve already shared greetings using the original signed links.
  if(token && note) voucher = await registered((await request('issue',token)).recipient,false);
  return { voucher, greeting, edit: note === null && (Boolean(token) || params.has('edit')) };
}

export async function giftLink(voucher: Voucher, greeting: Greeting) {
  const url = new URL(location.pathname, location.origin);
  const {to, from, note} = cleanGreeting(greeting);
  let base = 'demo=' + voucher.amount;
  if(voucher.token) {
    if(!to || voucher.number || voucher.used) throw new Error('Проверьте данные');
    const issued = await request('issue',voucher.token);
    if(!/^[a-f0-9]{32}$/.test(issued.recipient)) throw new Error('Ошибка выдачи');
    base = 'r=' + issued.recipient;
  }
  url.hash = base + '&m=' + encode(JSON.stringify([to, from, note]));
  return url.href;
}
