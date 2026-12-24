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
      const url = new URL(await giftLink(voucher, greeting));
      expect(url.search).toBe('');
      expect(url.pathname).toBe('/shop/gift/');
      expect(await readPresent(url.hash)).toEqual({voucher, greeting, edit:false});
    } finally { vi.unstubAllGlobals(); }
  });

  it('keeps recipient links out of editing mode even when an old edit flag is present', async () => {
    const note = btoa(JSON.stringify(['Sam', '', ''])).replace(/=+$/, '');
    const linked = await readPresent('#demo=20&m=' + note + '&edit');
    expect(linked.edit).toBe(false);
    expect(linked.greeting.to).toBe('Sam');
  });

  it('issues only for a named recipient and keeps the buyer key out of the gift', async () => {
    const buyer = 'a'.repeat(32), recipient = 'b'.repeat(32);
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({amount:20000, number:null, usedAt:null}))
      .mockResolvedValueOnce(Response.json({recipient}))
      .mockResolvedValueOnce(Response.json({amount:20000, number:'000000000', usedAt:null}));
    vi.stubGlobal('location', new URL('https://example.com/gift/'));
    vi.stubGlobal('fetch', fetch);
    try {
      const form = await readPresent('#p='+buyer);
      expect(form.edit).toBe(true);
      await expect(giftLink(form.voucher, form.greeting)).rejects.toThrow();
      expect(fetch).toHaveBeenCalledTimes(1);
      const greeting = {to:'Мама', from:'Сын', note:'С любовью!'};
      const url = new URL(await giftLink(form.voucher, greeting));
      expect(url.hash).toContain('#r='+recipient+'&m=');
      expect(url.hash).not.toContain(buyer);
      expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({action:'issue', token:buyer});
      const gift = await readPresent(url.hash);
      expect(gift.edit).toBe(false);
      expect(gift.greeting).toEqual(greeting);
      await expect(giftLink(gift.voucher,greeting)).rejects.toThrow();
      expect(fetch).toHaveBeenCalledTimes(3);
    } finally { vi.unstubAllGlobals(); }
  });

  it.each(['#demo=50', '#g=', '#p=wrong', '#r=wrong', '#r=1&p=1', '#g=oops&demo=20', '#g='+'A'.repeat(102), '#demo=10&m=', '#demo=10&m=e30', '#demo=10&m='+'a'.repeat(1800)])(
    'rejects incomplete or invalid data %s', async hash => {
      await expect(readPresent(hash)).rejects.toThrow();
    });
});
