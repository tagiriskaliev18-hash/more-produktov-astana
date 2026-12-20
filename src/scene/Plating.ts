import * as THREE from 'three';
import type { DishProduct } from '../data/products';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FoodSurfaces, planarUV, solid } from './FoodSurfaces';

const { sin, cos, PI } = Math;

function dill() {
  const segments: [THREE.Vector3, THREE.Vector3, number][] = [];
  const root = new THREE.Vector3(-.135, .002, 0);
  const axis = new THREE.Vector3(.26, .048, -.02);
  segments.push([root, root.clone().add(axis), .004]);
  for (let k = 1; k <= 8; k++) {
    const base = root.clone().addScaledVector(axis, .07 + k * .09);
    const sign = k % 2 ? 1 : -1;
    const offset = new THREE.Vector3(.106, .037 + .012 * sin(k), sign * (.118 - .007 * k));
    segments.push([base, base.clone().add(offset), .0027]);
    for (let n = 0; n < 8; n++) {
      const start = base.clone().addScaledVector(offset, .13 + n * .108);
      const blade = new THREE.Vector3(.06 + .035 * cos(n * 3.3), .012 * sin(n + k), sign * (.047 + .031 * sin(n * 5)));
      segments.push([start, start.clone().add(blade), .0021]);
    }
  }
  const herb = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.24, 1, 1, 5),
    new THREE.MeshStandardMaterial({roughness: .62}), segments.length,
  );
  const pose = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  segments.forEach(([from, to, width], i) => {
    const delta = to.clone().sub(from);
    pose.position.lerpVectors(from, to, .5);
    pose.scale.set(width, delta.length(), width);
    pose.quaternion.setFromUnitVectors(up, delta.normalize());
    pose.updateMatrix();
    herb.setMatrixAt(i, pose.matrix);
    herb.setColorAt(i, new THREE.Color(i % 4 ? '#377316' : '#699a26'));
  });
  herb.castShadow = true;
  return herb;
}

function dip(surfaces: FoodSurfaces) {
  const bowl = new THREE.Group();
  const wall = new THREE.LatheGeometry([
    [0, 0], [.20, 0], [.232, .028], [.253, .132], [.25, .147], [.235, .149], [.213, .075], [0, .075],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 48);
  bowl.add(solid(wall, surfaces.material('china', { color: '#353a3a', roughness: .25 })));
  const sauce = solid(new THREE.CircleGeometry(.228, 48), surfaces.material('soy', { roughness: .14, bump: .001 }));
  sauce.rotation.x = -PI / 2;
  sauce.position.y = .115;
  bowl.add(sauce);
  return bowl;
}

function lemon(surfaces: FoodSurfaces) {
  const rind = new THREE.MeshStandardMaterial({ color: '#ffc62c', roughness: .53 });
  const pulp = surfaces.material('lemon', {roughness: .29, bump: .008});
  const fruit = new THREE.Mesh(new THREE.CylinderGeometry(.203, .203, .049, 48), [rind, pulp, pulp]);
  fruit.castShadow = fruit.receiveShadow = true;
  return fruit;
}

export function garnishMaps(kind: string, surfaces: FoodSurfaces) {
  if (kind === 'Seafood_Gyoza') surfaces.texture('soy');
  else if (!['Seafood_Herring', 'Seafood_Caviar', 'Seafood_Cocktail', 'Seafood_Cake'].includes(kind)) {
    surfaces.texture('lemon');
  }
}

// All positions are relative to the plate. Pick the visible upper surface
// of a portion, even when its centre is hollow, as for prawns and squid.
export function dressPlate(
  dish: DishProduct, pieces: THREE.Object3D[], table: THREE.Group, plate: THREE.Object3D,
  garnish: THREE.Group, surfaces: FoodSurfaces,
) {
  const kind = dish.foodMeshName;
  const origin = table.position;
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const point = new THREE.Vector3();
  function height(x: number, z: number, targets: THREE.Object3D[]) {
    ray.set(point.set(x + origin.x, 2.5, z), down);
    const hit = ray.intersectObjects(targets)[0];
    return hit ? hit.point.y - origin.y : null;
  }
  const seed = [...dish.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  let state = seed;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const isGyoza = kind === 'Seafood_Gyoza';
  const herring = kind === 'Seafood_Herring';
  const caviar = kind === 'Seafood_Caviar';
  const herb = dill();

  if (isGyoza) {
    const sauce = dip(surfaces);
    sauce.position.y = height(0, 0, [plate]) ?? .1;
    garnish.add(sauce);
  } else if (!herring && !caviar && kind !== 'Seafood_Cocktail' && kind !== 'Seafood_Cake') {
    const fish = kind === 'Seafood_WholeFish';
    const [x, z] = fish ? [.30, .43] : kind === 'Seafood_SalmonFillet' ? [.515, .495]
      : kind === 'Seafood_Steak' ? [.045, .62] : kind === 'Seafood_Capelin' ? [.77, .255]
      : kind === 'Seafood_Shrimp' ? [.49, -.51] : [-.56, .567];
    const count = fish ? 3 : 2;
    const fruit = lemon(surfaces);
    for (let i = 0; i < count; i++) {
      const px = x + i * .118, pz = z - i * .069;
      const slice = i ? fruit.clone() : fruit;
      const y = height(px, pz, [plate]) ?? .1;
      slice.position.set(px, y + .03 + .049 * i, pz);
      slice.rotation.set(.04 + i * .095, .8 * i, -.03 - .065 * i);
      if (dish.plateMeshName === 'Plate_Bowl') {
        slice.position.set(.11 + .125 * i, .30 + i * .049, -.674);
        slice.rotation.x = .57;
      }
      garnish.add(slice);
    }
    const sprig = herb.clone();
    sprig.position.set(fruit.position.x - .065, fruit.position.y + .039, fruit.position.z + .015);
    sprig.rotation.y = -.76;
    garnish.add(sprig);
  }

  const greens = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({roughness: .46}), 165,
  );
  const pose = new THREE.Object3D();
  let count = 0;
  const onion = new THREE.TorusGeometry(1, herring ? .051 : .157, 7, 30);
  const onionMat = new THREE.MeshStandardMaterial({color: herring ? '#b55b89' : '#67942c', roughness: .37});
  for (const [i, piece] of pieces.entries()) {
    const cx = piece.position.x - origin.x, cz = piece.position.z;
    const spread = kind === 'Seafood_WholeFish' ? .65 : .197;
    const quantity = caviar ? 1 : pieces.length === 1 ? 65 : Math.floor(99 / pieces.length);
    for (let k = 0; k < quantity; k++) {
      const angle = 2 * PI * random(), r = Math.sqrt(random());
      const x = cx + r * spread * cos(angle), z = cz + r * .214 * sin(angle);
      const y = height(x, z, [piece]);
      if (y === null) continue;
      const pepper = random() < .31;
      const size = (pepper ? .009 : .015) * (.68 + .82 * random());
      pose.position.set(x, y + .004, z);
      pose.scale.set(size * (pepper ? 1 : 1.6), size * .56, size);
      pose.rotation.set(random() * .35, angle, random() * .36);
      pose.updateMatrix();
      greens.setMatrixAt(count, pose.matrix);
      greens.setColorAt(count++, new THREE.Color(pepper ? '#452316' : random() < .5 ? '#396c0c' : '#689833'));
    }
    const y = height(cx, cz, [piece]) ?? height(cx - .104, cz, [piece]);
    if (y === null) continue;
    if (isGyoza || herring) {
      const ring = solid(onion, onionMat);
      ring.position.set(cx, y + .012, cz);
      ring.scale.setScalar(herring ? .176 : .047);
      ring.rotation.set(PI / 2 + .15 * sin(i), .09, .4 * i);
      garnish.add(ring);
    } else if (i % 3 === 0 || caviar) {
      const sprig = herb.clone();
      sprig.position.set(cx, y + .002, cz);
      sprig.rotation.y = i * 1.68 - .58;
      sprig.scale.setScalar(caviar ? .53 : .84);
      garnish.add(sprig);
    }
  }
  greens.count = count;
  greens.castShadow = greens.receiveShadow = true;
  garnish.add(greens);
}

// At the start, present the food itself on a cutting board. The same
// meshes travel to the pan, so a portion keeps its size and grain.
export function prepCounter(dish: DishProduct, surfaces: FoodSurfaces, portions: THREE.Object3D[]) {
  const group = new THREE.Group();
  const boardShape = new RoundedBoxGeometry(2.54, .13, 2.03, 4, .054);
  planarUV(boardShape, 2.54);
  const board = solid(boardShape, surfaces.material('walnut', {roughness: .58, bump: .006}));
  board.position.y = .065;
  group.add(board);
  const kind = dish.foodMeshName;
  const caviar = kind === 'Seafood_Caviar';
  if (caviar) {
    const bowl = dip(surfaces);
    const eggs = portions[0].getObjectByName('roe')!.clone();
    eggs.position.y = -.046;
    bowl.add(eggs);
    bowl.position.set(.73, .132, .53);
    group.add(bowl);
  } else if (kind === 'Seafood_Gyoza') {
    const sauce = dip(surfaces);
    sauce.position.y = .132;
    group.add(sauce);
  } else if (kind !== 'Seafood_Herring' && kind !== 'Seafood_Cake' && kind !== 'Seafood_Cocktail') {
    const citrus = lemon(surfaces);
    citrus.scale.set(1, 1.9, 1);
    citrus.position.set(-.912, .179, -.68);
    group.add(citrus);
    const slice = citrus.clone();
    slice.scale.y = .86;
    slice.position.set(-.765, .231, -.636);
    slice.rotation.z = -.16;
    group.add(slice);
  }
  if (kind !== 'Seafood_Gyoza') {
    const plant = dill();
    for (let i = 0; i < 3; i++) {
      const sprig = plant.clone();
      sprig.position.set(.839 + .06 * i, .142 + i * .009, -.75);
      sprig.rotation.y = -.38 - .53 * i;
      sprig.scale.setScalar(1.24);
      group.add(sprig);
    }
  }
  const pepper = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(.019, 1), new THREE.MeshStandardMaterial({roughness:.78}), 15,
  );
  const pose = new THREE.Object3D();
  for (let i = 0; i < pepper.count; i++) {
    const r = .066 + .138 * (i % 5) / 5;
    pose.position.set(-.873 + r * cos(i * 2.4), .149, .718 + r * sin(i * 2.4));
    pose.scale.setScalar(.8 + .2 * sin(i * 7));
    pose.updateMatrix();
    pepper.setMatrixAt(i, pose.matrix);
    pepper.setColorAt(i, new THREE.Color(i % 4 ? '#3e2822' : '#b93927'));
  }
  pepper.castShadow = true;
  group.add(pepper);
  return group;
}
