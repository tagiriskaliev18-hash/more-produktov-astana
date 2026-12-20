import * as THREE from 'three';

type Surface = 'salmon' | 'flakes' | 'caramel' | 'cod' | 'crumbs' | 'dough' | 'toasted'
  | 'skin' | 'prawn' | 'mussel' | 'lemon' | 'walnut' | 'iron' | 'linen' | 'china'
  | 'sizzle' | 'garlic' | 'cream' | 'soy';

interface Finish {
  raw?: Surface;
  rawTint?: string;
  crust?: Surface;
  roughness?: number;
  bump?: number;
  color?: string;
}

// One scene loads only the surfaces used in the selected recipe. UVs stay
// fixed while the shared cooking uniform changes the flesh and the crust.
export class FoodSurfaces {
  readonly uCook = { value: 0 };
  private readonly images = new Map<Surface, THREE.Texture>();
  private readonly pending: Promise<void>[] = [];
  private readonly loader = new THREE.TextureLoader();

  texture(name: Surface) {
    const existing = this.images.get(name);
    if (existing) return existing;
    const url = `${import.meta.env.BASE_URL}models/surfaces/${name}.webp`;
    let texture!: THREE.Texture;
    this.pending.push(new Promise<void>((resolve, reject) => {
      texture = this.loader.load(url, () => resolve(), undefined, reject);
    }));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.anisotropy = 4;
    this.images.set(name, texture);
    return texture;
  }

  ready() {
    return Promise.all(this.pending);
  }

  dispose() {
    this.images.forEach(tex => tex.dispose());
  }

  material(surface: Surface, finish: Finish = {}) {
    const map = this.texture(surface);
    const material = new THREE.MeshStandardMaterial({
      map, bumpMap: map, bumpScale: finish.bump ?? 0.004,
      roughness: finish.roughness ?? 0.38, color: finish.color ?? '#ffffff',
    });
    if (!finish.raw && !finish.crust && !finish.rawTint) return material;
    const raw = finish.raw ? this.texture(finish.raw) : map;
    const crust = finish.crust ? this.texture(finish.crust) : map;
    const rawTint = new THREE.Color(finish.rawTint ?? '#ffffff');
    material.customProgramCacheKey = () => 'seafood-sear';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        uCook: this.uCook, rawTexture: { value: raw }, crustTexture: { value: crust }, rawTint: { value: rawTint },
      });
      shader.vertexShader = 'attribute float sear; varying float vSear;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvSear = sear;'
      );
      shader.fragmentShader = `
        varying float vSear;
        uniform sampler2D rawTexture;
        uniform sampler2D crustTexture;
        uniform vec3 rawTint;
        uniform float uCook;
      ` + shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 cold = texture2D(rawTexture, vMapUv).rgb * rawTint;
        vec3 flesh = texture2D(map, vMapUv).rgb * diffuseColor.rgb;
        vec3 crust = texture2D(crustTexture, vMapUv).rgb;
        float browning = smoothstep(0.12, 1.0, uCook + 0.09 * (0.45 - crust.g));
        vec3 cooked = mix(flesh, crust, vSear * smoothstep(0.2, 0.95, uCook));
        diffuseColor.rgb = mix(cold, cooked, browning);
      `);
    };
    return material;
  }
}

export function solid(geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Join successive cross-sections. Duplicate the UV seam on the underside
// but share its normal, so the specular highlight travels across it.
export function sweep(
  length: number, sides: number,
  section: (along: number, around: number) => [number, number, number, number, number, number?],
) {
  const positions: number[] = [], uv: number[] = [], sear: number[] = [], indices: number[] = [];
  const stride = sides + 1;
  for (let i = 0; i <= length; i++) {
    for (let j = 0; j <= sides; j++) {
      const [x, y, z, u, v, heat = 0] = section(i / length, j / sides);
      positions.push(x, y, z);
      uv.push(u, v);
      sear.push(heat);
      if (i && j) {
        const k = i * stride + j;
        indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('sear', new THREE.Float32BufferAttribute(sear, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i <= length; i++) {
    const start = i * stride, end = start + sides;
    const n = new THREE.Vector3().fromBufferAttribute(normal, start)
      .add(new THREE.Vector3().fromBufferAttribute(normal, end)).normalize();
    normal.setXYZ(start, n.x, n.y, n.z);
    normal.setXYZ(end, n.x, n.y, n.z);
  }
  return geometry;
}

// Bake local XZ coordinates into UVs for imported cookware with no UV channel.
export function planarUV(geometry: THREE.BufferGeometry, width: number) {
  const position = geometry.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = 0.5 + position.getX(i) / width;
    uv[i * 2 + 1] = 0.5 - position.getZ(i) / width;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
