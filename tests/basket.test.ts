import { describe, expect, it } from 'vitest';
import { DISHES, SHOP_INFO, formatTenge } from '../src/data/products';
import { changeCount, parseBasket, getOrder } from '../src/data/basket';

describe('Корзина магазина', () => {
  const [first, second] = DISHES;

  it('keeps quantities across updates and drops the last unit', () => {
    const basket = changeCount({}, first.id, 1);
    const two = changeCount(basket, first.id, 1);
    expect(basket[first.id]).toBe(1);
    expect(two[first.id]).toBe(2);
    expect(changeCount(basket, first.id, -1)).toEqual({});
    expect(changeCount({}, first.id, -1)).toEqual({});
  });

  it('ignores corrupted storage, invalid counts and products from other shops', () => {
    expect(parseBasket('not JSON')).toEqual({});
    expect(parseBasket('null')).toEqual({});
    expect(parseBasket(null)).toEqual({});
    const stored = {otherShop: 1, [first.id]: 2, [second.id]: -1, [DISHES[2].id]: 1.2, [DISHES[3].id]: '3'};
    expect(parseBasket(JSON.stringify(stored))).toEqual({[first.id]: 2});
  });

  it('prepares one itemized WhatsApp request with the correct shop, weights and prices', () => {
    const {total, count, url} = getOrder({ [first.id]: 2, [second.id]: 1 });
    expect(total).toBe(first.price * 2 + second.price);
    expect(count).toBe(3);
    const link = new URL(url);
    expect(link.origin + link.pathname).toBe(SHOP_INFO.links.whatsapp);
    const text = link.searchParams.get('text');
    for (const part of [SHOP_INFO.city, SHOP_INFO.brandName, first.name, second.name,
      first.weight, second.weight, '× 2', formatTenge(total)]) {
      expect(text).toContain(part);
    }
    expect(text).not.toContain(DISHES[2].name);
  });
});
