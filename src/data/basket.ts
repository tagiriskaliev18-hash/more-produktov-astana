import { DISHES, SHOP_INFO, formatTenge, type DishId } from './products';

export type Basket = Partial<Record<DishId, number>>;

// Both GitHub Pages sites share an origin.
export const storageKey = `basket:${SHOP_INFO.handle}`;

export function parseBasket(raw: string | null): Basket {
  const basket: Basket = {};
  if (!raw) return basket;
  try {
    const saved = JSON.parse(raw);
    for (const dish of DISHES) {
      const count = saved?.[dish.id];
      if (Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(count * dish.price)) {
        basket[dish.id] = count;
      }
    }
  } catch {
    return {};
  }
  return basket;
}

export function changeCount(basket: Basket, id: DishId, delta: -1 | 1): Basket {
  const next = { ...basket };
  const count = (basket[id] ?? 0) + delta;
  if (count > 0) next[id] = count;
  else delete next[id];
  return next;
}

export function getOrder(basket: Basket) {
  const items = DISHES.flatMap(dish => {
    const quantity = basket[dish.id];
    return quantity ? [{ dish, quantity, subtotal: quantity * dish.price }] : [];
  });
  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const text = [
    `Здравствуйте! Хочу сделать заказ в магазине «${SHOP_INFO.brandName}» (${SHOP_INFO.city}).`,
    ...items.map(({ dish, quantity, subtotal }) =>
      `• ${dish.name}, ${dish.weight} × ${quantity} — ${formatTenge(subtotal)}`,
    ),
    `По каталогу получается ${formatTenge(total)}. Подтвердите, пожалуйста, наличие и итоговую сумму.`,
  ].join('\n');
  return { items, count, total, url: `${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(text)}` };
}
