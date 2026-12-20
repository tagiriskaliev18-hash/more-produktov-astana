import * as THREE from 'three';
import type { DishProduct } from '../data/products';
import { FoodSurfaces, solid, sweep } from './FoodSurfaces';

const { PI, sin, cos, pow, abs } = Math;
const tau = PI * 2;
const rounded = (x: number, p: number) => Math.sign(x) * pow(abs(x), p);
const smooth = THREE.MathUtils.smoothstep;

// Keep the long fibres continuous around the edges of each hand-cut slice.
function fillet(kind: string, i: number, surfaces: FoodSurfaces) {
  const steak = kind === 'Seafood_Steak';
  const herring = kind === 'Seafood_Herring';
  const perch = kind === 'Seafood_Perch';
  const cube = kind === 'Seafood_WhiteFillet';
  const [length, width, height] = herring ? [.56, .27, .14] : cube ? [.44, .38, .29]
    : perch ? [.54, .39, .27] : steak ? [.83, .44, .28] : [.90, .335, .218];
  const material = herring ? surfaces.material('cod', { crust: 'skin', raw: 'skin', color: '#ecd6c5', roughness: .23 })
    : perch ? surfaces.material('cod', { raw: 'skin', crust: 'toasted', roughness: .39 })
    : cube ? surfaces.material('cod', { raw: 'dough', crust: 'toasted' })
    : surfaces.material('flakes', { raw: 'salmon', crust: 'caramel', roughness: .32, bump: .006 });
  const shape = sweep(50, 32, (s, t) => {
    const a = (t - .25) * tau;
    const u = .5 - cos(s * PI) * .5;
    const end = pow(Math.max(.000001, sin(s * PI)), cube ? .23 : .28);
    const top = rounded(sin(a), .48);
    const side = rounded(cos(a), .48);
    const taper = cube ? 1 : 1.08 - .23 * u + .07 * sin(4 * u + i);
    const ridge = u * (cube ? 24 : 51) - 2.8 * side + sin(u * 8 + i) + i * 3;
    const groove = pow(.5 + .5 * cos(ridge), 5);
    const w = width * end * (.51 + .045 * cos(u * 5 + i) - .018 * groove);
    const x = length * (u - .5) + w * side * (.15 * sin(i * 4) + .10 * (1 - 2 * u));
    const y = height * taper * (.50 + .50 * top * end) * (1 - .07 * groove + .04 * sin(u * 11 + i));
    const z = w * side + (cube ? .012 : .042) * sin(PI * u + .9 * i);
    let sear = smooth(sin(a) + .10 * sin(ridge), .12, .74);
    if (cube || perch) sear *= (perch ? .76 : .48) * (.7 + .3 * cos(u * 8 + i));
    return [x, y, z, .87 * u + .115 * sin(i * 2.6), .87 * t + .19 * i, sear];
  });
  return solid(shape, material);
}

function medallion(i: number, radius: number, height: number, irregularity: number) {
  return sweep(22, 60, (s, t) => {
    const a = t * tau, v = (s - .5) * PI;
    const grain = sin(a * 17 + 5 * s + i) * .45 + sin(a * 9 - s * 8) * .35 + cos(a * 31 + i) * .2;
    const r = radius * pow(cos(v), .69) * (1 + irregularity * (grain + .62 * cos(5 * a + i)));
    const x = r * cos(a) * 1.04;
    const z = r * sin(a) * .91;
    const y = height * (.5 + .5 * rounded(sin(v), .50)) * (1 + grain * irregularity + .022 * sin(4 * a + i));
    return [x, y, z, .5 + x / radius * .68 + i * .19, .5 + z / radius * .68 + .47 * s];
  });
}

function patty(i: number, surfaces: FoodSurfaces, cake: boolean) {
  const mat = surfaces.material('crumbs', {
    raw: 'dough', rawTint: '#fac7a9', color: cake ? '#f3d496' : '#f5c187', roughness: .56, bump: .016,
  });
  return solid(medallion(i, cake ? .296 : .271, cake ? .221 : .18, .039), mat);
}

function canape(i: number, surfaces: FoodSurfaces, keta: boolean) {
  const base = new THREE.Group();
  const toast = solid(medallion(i, .27, .115, .024), surfaces.material('crumbs', {color: '#efbb83', bump: .011}));
  const butter = solid(medallion(i, .24, .04, .035), new THREE.MeshStandardMaterial({color:'#ffecad', roughness: .31}));
  butter.position.y = .099;
  base.add(toast, butter);

  const count = keta ? 53 : 77;
  const roe = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 7),
    new THREE.MeshPhysicalMaterial({ roughness: .23, clearcoat: 1, clearcoatRoughness: .08, emissive: '#6d1902', emissiveIntensity: .34 }),
    count,
  );
  const egg = new THREE.Object3D();
  for (let n = 0; n < count; n++) {
    const r = .213 * Math.sqrt((n + .4) / count);
    const a = n * 2.39996 + i;
    const size = (keta ? .0328 : .0279) * (1 + .08 * sin(n * 4));
    egg.scale.set(size, size * 1.04, size);
    egg.position.set(r * cos(a), .137 + size + .081 * (1 - (r / .21) ** 2) + .007 * sin(7 * n), r * sin(a));
    egg.updateMatrix();
    roe.setMatrixAt(n, egg.matrix);
    roe.setColorAt(n, new THREE.Color(keta ? '#eb4810' : '#e83308').multiplyScalar(.84 + .26 * sin(n * 5)));
  }
  roe.name = 'roe';
  roe.castShadow = roe.receiveShadow = true;
  base.add(roe);
  return base;
}

// A round filled belly narrows into a folded, crimped seam along a crescent.
function dumpling(i: number, surfaces: FoodSurfaces) {
  const geometry = sweep(72, 32, (s, t) => {
    const a = (t - .25) * tau;
    const u = .5 - .5 * cos(s * PI);
    const span = pow(sin(PI * s), .88);
    const h = Math.pow(.5 + .5 * sin(a), 1.45);
    const seam = smooth(h, .42, .94);
    const fold = u * tau * 8 + .85 * h + .27 * sin(i);
    const pleat = sin(fold) + .35 * sin(fold * 2);
    const arc = .105 * (1 - (2 * u - 1) ** 2);
    const x = (u - .5) * .605 + seam * span * .013 * cos(fold);
    const y = (.018 + span * (.23 + seam * (.055 + .010 * cos(fold)))) * h;
    const belly = .152 * rounded(cos(a), .79) * (1 - .68 * seam);
    const z = .058 - arc + span * (belly + seam * (.025 * pleat - .013));
    const sear = 1 - smooth(h + .085 * sin(14 * u + i), .10, .49);
    return [x, y, z, u + i * .26, t * 1.7, sear];
  });
  return solid(geometry, surfaces.material('dough', { raw: 'dough', crust: 'toasted', roughness: .38 }));
}

function prawn(i: number, surfaces: FoodSurfaces) {
  const group = new THREE.Group();
  const angle = 4.76 + .31 * sin(i * 5);
  const radius = .15 + .01 * cos(2 * i);
  const flesh = surfaces.material('prawn', {raw: 'prawn', rawTint: '#b3d9f2', roughness: .25, bump: .003});
  const body = sweep(64, 22, (s, t) => {
    const a = s * angle - 1.82;
    const v = (t - .25) * tau;
    const constriction = .13 * pow(.5 + .5 * cos(s * tau * 6 + .7 * sin(v)), 5);
    const end = Math.sqrt(Math.max(0, 1 - Math.pow(2 * s - 1, 14)));
    const thickness = (.106 - .060 * s ** 1.65) * (1 - constriction) * end;
    const r = radius + thickness * cos(v) + .014 * sin(2 * a + i * 3) * (1 - s);
    return [r * sin(a), .089 - .034 * s + thickness * .88 * sin(v), r * cos(a), 1.49 * s, t + .12 * i];
  });
  group.add(solid(body, flesh));
  const tail = surfaces.material('prawn', { color: '#eb936b', roughness: .29 });
  for (const side of [-1, 0, 1]) {
    const blade = sweep(12, 8, (s, t) => {
      const a = t * tau;
      const w = pow(sin(s * PI), .65);
      return [.124 * s, .018 * w * sin(a) + .020 * s ** 2, .028 * w * cos(a) + side * .035 * s, s, t];
    });
    const fin = solid(blade, tail);
    fin.position.set(.97 * radius * sin(angle - 2.11), .05, .97 * radius * cos(angle - 2.11));
    fin.rotation.y = angle - 1.96;
    group.add(fin);
  }
  return group;
}

function squid(i: number, surfaces: FoodSurfaces) {
  const material = surfaces.material('dough', {raw: 'dough', rawTint: '#dddce6', crust: 'toasted', roughness: .25});
  const tube = sweep(48, 18, (s, t) => {
    const a = s * tau, v = (t - .25) * tau;
    const radius = .168 + .014 * sin(3 * a + i) + .008 * cos(5 * a + 2 * i);
    const width = .054 + .010 * sin(a * 4 - i);
    const r = radius + width * rounded(cos(v), .65);
    const y = (.071 + .012 * cos(3 * a - i)) * (1 + rounded(sin(v), .53));
    return [r * sin(a) * 1.08, y, r * cos(a) * .86, s * 2, t * .74, .42 * smooth(y, .086, .158)];
  });
  return solid(tube, material);
}

function tentacles(i: number, surfaces: FoodSurfaces) {
  const group = new THREE.Group();
  const material = surfaces.material('dough', { color: '#e09783', rawTint: '#bd9d97', roughness: .30 });
  for (let k = 0; k < 6; k++) {
    const finger = sweep(26, 8, (s, t) => {
      const a = t * tau, r = .039 * (1 - s ** 1.5);
      const curl = s * (2.65 + .7 * sin(i + k));
      const x = .21 * sin(curl * .84);
      const z = .088 * (1 - cos(curl + .15)) + r * cos(a);
      return [x, .047 + r * sin(a) + .035 * s ** 3, z, s, t];
    });
    const strand = solid(finger, material);
    strand.rotation.y = k * PI / 3 + i;
    group.add(strand);
  }
  return group;
}

// Mussels here are sold shelled. The darker mantle follows the edge of
// the flesh. The sundried tomato is a separate folded piece in the pan.
function mussel(i: number, surfaces: FoodSurfaces, withTomato: boolean) {
  const group = new THREE.Group();
  const meat = sweep(32, 24, (s, t) => {
    const a = (t - .25) * tau;
    const b = pow(sin(s * PI), .61) * (.79 + .39 * s);
    const edge = pow(.5 + .5 * cos(3 * a + 1.2), 3);
    const x = .255 * -cos(PI * s);
    const y = .10 + .107 * b * sin(a) * (.84 + .11 * cos(3 * a - s * 3) + .09 * sin(24 * s));
    const z = .153 * b * cos(a) + .042 * sin(s * PI) + .038 * b * edge;
    return [x, y, z, s + .17 * i, t];
  });
  group.add(solid(meat, surfaces.material('mussel', {color: i % 3 ? '#edb27b' : '#efebb8', roughness: .25})));
  const rim = sweep(38, 9, (s, t) => {
    const a = s * PI * 1.55 - 1.39, v = t * tau;
    const radius = .022 * pow(sin(s * PI), .52);
    const w = .145 + radius * cos(v) + .008 * sin(11 * a);
    return [w * 1.67 * sin(a), .133 + radius * sin(v) + .017 * cos(7 * a), w * cos(a) + .043, s, t];
  });
  group.add(solid(rim, new THREE.MeshStandardMaterial({color:'#472b1a', roughness:.3})));
  if (withTomato) {
    const strip = sweep(26, 12, (s, t) => {
      const a = t * tau, w = pow(sin(PI * s), .54);
      return [(s - .5) * .31, .04 + .027 * w * sin(a) + .018 * sin(17 * s),
        .067 * w * cos(a) + .022 * sin(11 * s), s * .52, t];
    });
    const tomato = solid(strip, surfaces.material('toasted', {color:'#b73418', roughness:.22}));
    tomato.position.z = -.16;
    tomato.rotation.y = -.29 + .14 * sin(i);
    group.add(tomato);
  }
  return group;
}

function wholeFish(fish: THREE.Object3D, surfaces: FoodSurfaces, small: boolean) {
  const group = new THREE.Group();
  const model = fish.clone(true);
  model.rotation.set(0, -PI / 2, -.86);
  model.scale.set(small ? .88 : 1.26, small ? .53 : 1, small ? 1.66 : 1.32);
  model.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    const mat = part.material.clone() as THREE.MeshStandardMaterial;
    mat.color.set('#fffaf0');
    mat.roughness = .37;
    const toast = surfaces.texture('toasted');
    mat.onBeforeCompile = shader => {
      shader.uniforms.uCook = surfaces.uCook;
      shader.uniforms.toast = {value: toast};
      shader.vertexShader = 'varying vec3 localPosition;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nlocalPosition = position;'
      );
      shader.fragmentShader = 'uniform float uCook; uniform sampler2D toast; varying vec3 localPosition;\n'
        + shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          vec3 crust = texture2D(toast, localPosition.zy * vec2(1.7, 2.3)).rgb;
          float meat = 1.0 - smoothstep(.43, .69, abs(localPosition.z));
          float grill = smoothstep(.74, 1., cos(37. * localPosition.z - localPosition.y * 9. + crust.g * 2.)) * meat;
          vec3 cooked = mix(diffuseColor.rgb * vec3(1., .76, .39), crust, .68 * meat);
          diffuseColor.rgb = mix(diffuseColor.rgb, cooked * (1. - .58 * grill), uCook);
        `);
    };
    part.material = mat;
  });
  const box = new THREE.Box3().setFromObject(model, true);
  model.position.y = -box.min.y;
  model.position.x = -(box.min.x + box.max.x) / 2;
  model.position.z = -(box.min.z + box.max.z) / 2;
  group.add(model);
  return group;
}

export function buildPortions(dish: DishProduct, surfaces: FoodSurfaces, fish?: THREE.Object3D) {
  const kind = dish.foodMeshName;
  return Array.from({ length: dish.pieceCount }, (_, i) => {
    switch (kind) {
      case 'Seafood_WholeFish':
      case 'Seafood_Capelin':
        if (!fish) throw new Error('Missing whole fish mesh');
        return wholeFish(fish, surfaces, kind === 'Seafood_Capelin');
      case 'Seafood_SalmonFillet':
      case 'Seafood_Steak':
      case 'Seafood_Herring':
      case 'Seafood_Perch':
      case 'Seafood_WhiteFillet':
        return fillet(kind, i, surfaces);
      case 'Seafood_Cutlet':
      case 'Seafood_Cake':
        return patty(i, surfaces, kind === 'Seafood_Cake');
      case 'Seafood_Caviar': return canape(i, surfaces, dish.id.endsWith('-kety'));
      case 'Seafood_Gyoza': return dumpling(i, surfaces);
      case 'Seafood_Shrimp': return prawn(i, surfaces);
      case 'Seafood_Mussel': return mussel(i, surfaces, true);
      case 'Seafood_SquidRing': return i % 4 === 2 ? tentacles(i, surfaces) : squid(i, surfaces);
      case 'Seafood_Cocktail':
        if (i % 3 === 0) return prawn(i, surfaces);
        return i % 3 === 1 ? mussel(i, surfaces, false) : squid(i, surfaces);
      default: throw new Error(`Unknown seafood model: ${kind}`);
    }
  });
}
