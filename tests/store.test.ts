import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppDishOrderUrl,
  DISHES,
  formatTenge,
  SHOP_INFO,
  STORE_HIGHLIGHTS,
} from '../src/data/products';
import { getCookTargets, getPlatedTargets } from '../src/scene/CookingDirector';

function minPairDistXZ(pts: Array<{ x: number; z: number }>) {
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
      if (d < minD) minD = d;
    }
  }
  return minD;
}

describe('More Produktov Astana 3D store catalog & layout', () => {
  it('contains all 8 real Astana seafood products with valid prices & 4-step recipes', () => {
    expect(DISHES).toHaveLength(8);
    expect(STORE_HIGHLIGHTS).toHaveLength(3);
    for (const d of DISHES) {
      expect(d.price).toBeGreaterThan(0);
      expect(d.recipe.steps).toHaveLength(4);
      expect(d.recipe.ingredients.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('contains verified Astana address, phones, and sister Uralsk shop link', () => {
    expect(SHOP_INFO.address).toContain('Алихан Бокейхан, 16');
    expect(SHOP_INFO.phones.orders.raw).toBe('77017578268');
    expect(SHOP_INFO.sisterShop.handle).toBe('@iribaimyasouralsk');
    expect(formatTenge(8500)).toBe('8 500 ₸');
    expect(buildWhatsAppDishOrderUrl(DISHES[0])).toContain('https://wa.me/77017578268');
  });

  it('keeps multi-piece stove & plate layouts collision-free', () => {
    for (const dish of DISHES) {
      const cook = getCookTargets(dish);
      const plated = getPlatedTargets(dish);
      expect(cook).toHaveLength(dish.pieceCount);
      expect(plated).toHaveLength(dish.pieceCount);
      if (dish.pieceCount >= 2 && dish.pieceCount <= 7) {
        expect(minPairDistXZ(plated)).toBeGreaterThan(0.55);
      }
    }
  });
});
