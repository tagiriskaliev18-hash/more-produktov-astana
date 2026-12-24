import { describe, it, expect, vi } from 'vitest';
import { giftLink, readPresent } from '../src/gift/voucher';

describe('gift links', () => {
  it('shows only a sample without an issued code', async () => {
    expect((await readPresent('')).voucher).toEqual({ amount: 20, number: '', token: '' });
    expect((await readPresent('#demo=30&number=123')).voucher.number).toBe('');
  });

  it('keeps the greeting in the fragment and drops editing mode and tracking parameters', async () => {
    const {voucher, edit} = await readPresent('#demo=10&edit');
    expect(edit).toBe(true);
    const greeting = {to:'Анашым', from:'Твой сын 💌', note:'С теплом & любовью!'};
    vi.stubGlobal('location', new URL('https://example.com/shop/gift/?extra=1#demo=10&edit'));
    try {
      const url = new URL(giftLink(voucher, greeting));
      expect(url.search).toBe('');
      expect(url.pathname).toBe('/shop/gift/');
      expect(await readPresent(url.hash)).toEqual({voucher, greeting, edit:false});
    } finally { vi.unstubAllGlobals(); }
  });

  it.each(['#demo=50', '#g=', '#g=oops&demo=20', '#g='+'A'.repeat(102), '#demo=10&m=e30', '#demo=10&m='+'a'.repeat(1800)])(
    'rejects incomplete or invalid data %s', async hash => {
      await expect(readPresent(hash)).rejects.toThrow();
    });
});
