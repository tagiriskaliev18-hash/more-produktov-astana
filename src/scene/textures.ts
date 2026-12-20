import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

/**
 * Bright sunlit travertine / cream marble countertop texture with subtle natural veining.
 */
export function createSunlitMarbleTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = mulberry32(1402);

  ctx.fillStyle = '#F3ECE0';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 120; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 24 + rand() * 88;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(214, 196, 172, 0.24)' : 'rgba(255, 253, 248, 0.34)');
    g.addColorStop(1, 'rgba(243, 236, 224, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = 'rgba(176, 152, 124, 0.26)';
    ctx.lineWidth = 0.7 + rand() * 1.9;
    ctx.beginPath();
    let x = rand() * S;
    let y = rand() * S;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (rand() - 0.3) * 70;
      y += (rand() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 1400; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = 'rgba(164, 142, 118, 0.14)';
    ctx.fillRect(x, y, 1.5, 1.5);
    const b = 114 + Math.floor(rand() * 28);
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

export function createSunlitWallTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(9201);

  // Warm sunlit morning kitchen plaster gradient (bright golden window glow from left!)
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#FFF6E8');
  g.addColorStop(0.45, '#EFE2CE');
  g.addColorStop(1, '#D7C3A8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft diagonal sunlit window light shafts across the kitchen backsplash
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const sx = 120 + i * 260;
    const shaft = ctx.createLinearGradient(sx, 0, sx + 180, H);
    shaft.addColorStop(0, 'rgba(255, 248, 232, 0.26)');
    shaft.addColorStop(0.6, 'rgba(255, 240, 210, 0.10)');
    shaft.addColorStop(1, 'rgba(255, 240, 210, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 135, 0);
    ctx.lineTo(sx + 310, H);
    ctx.lineTo(sx + 165, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle artisan limewash / ceramic subway tile hints in lower kitchen backsplash
  ctx.strokeStyle = 'rgba(182, 160, 134, 0.14)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 5; row++) {
    const y = H * 0.56 + row * 44;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    const offset = (row % 2) * 58;
    for (let x = offset; x < W; x += 116) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 44);
      ctx.stroke();
    }
  }

  // Gentle plaster micro-texture
  for (let i = 0; i < 2400; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,245,0.16)' : 'rgba(148,122,94,0.08)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft radial contact shadow disc texture baked onto canvas (ZERO runtime shadow cost!).
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(32, 16, 4, 0.54)');
  g.addColorStop(0.55, 'rgba(38, 20, 6, 0.24)');
  g.addColorStop(1, 'rgba(38, 20, 6, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
