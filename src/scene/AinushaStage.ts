import { dressPlate, garnishMaps } from './Plating';
import { FoodSurfaces, planarUV } from './FoodSurfaces';
import { buildPortions } from './Seafood';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DISHES, type DishId, type DishProduct } from '../data/products';
import {
  createAinushaPouchTexture,
  createContactShadowTexture,
  createSunlitMarbleTexture,
  createSunlitWallTexture,
} from './textures';
import {
  BurstParticles,
  createBoilingWaterMesh,
  createGasFlameMesh,
  createHearthEmberMesh,
  SteamEmitter,
  type CookUniformHandle,
} from './shaders';

// Global in-memory GLB ArrayBuffer + Photo cache -> 10x faster modal launch!
const glbBufferCache = new Map<string, Promise<ArrayBuffer>>();
const globalPhotoCache = new Map<DishId, HTMLImageElement>();
let globalBrandLogo: HTMLImageElement | null = null;
let brandLogoPromise: Promise<HTMLImageElement | null> | null = null;

function preloadBrandLogo(): Promise<HTMLImageElement | null> {
  if (globalBrandLogo) return Promise.resolve(globalBrandLogo);
  if (brandLogoPromise) return brandLogoPromise;
  const base = import.meta.env.BASE_URL || './';
  brandLogoPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      globalBrandLogo = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = `${base}images/logo.png`;
  });
  return brandLogoPromise;
}

function fetchGlbBuffer(url: string): Promise<ArrayBuffer> {
  let p = glbBufferCache.get(url);
  if (!p) {
    p = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
      return res.arrayBuffer();
    });
    glbBufferCache.set(url, p);
    p.catch(() => glbBufferCache.delete(url));
  }
  return p;
}

function preloadDishPhoto(dish: DishProduct): Promise<HTMLImageElement | undefined> {
  const cached = globalPhotoCache.get(dish.id);
  if (cached) return Promise.resolve(cached);
  const base = import.meta.env.BASE_URL || './';
  const src = dish.image.startsWith('/') ? `${base}${dish.image.slice(1)}` : dish.image;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      globalPhotoCache.set(dish.id, img);
      resolve(img);
    };
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}

export const ZONE_X = {
  pack: -5.4,
  stove: 0.0,
  table: 6.2,
} as const;

export interface StageCameraState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface DishAssetsRig {
  pouchGroup: THREE.Group;
  pouchTearStrip: THREE.Object3D;
  pouchLabelMesh: THREE.Mesh;
  pouchTearRestPos: THREE.Vector3;

  stoveGroup: THREE.Group;
  potBody: THREE.Object3D;
  potLid: THREE.Object3D;
  steamerBody: THREE.Object3D;
  steamerLid: THREE.Object3D;
  skilletBody: THREE.Object3D;
  hearthTray: THREE.Object3D;
  kazanBody: THREE.Object3D;
  prepBoard: THREE.Mesh;
  skilletButterCube: THREE.Mesh;
  skilletButterPool: THREE.Mesh;

  waterMesh: THREE.Mesh;
  waterUniforms: {
    uTime: { value: number };
    uBoil: { value: number };
    uSplash: { value: number };
    uBrothMode: { value: number };
  };
  flameUniforms: { uTime: { value: number }; uHeat: { value: number } };
  hearthUniforms: { uTime: { value: number }; uHeat: { value: number } };
  burnerLight: THREE.PointLight;

  tableGroup: THREE.Group;
  plateBowl: THREE.Object3D;
  plateFlat: THREE.Object3D;
  plateBoard: THREE.Object3D;
  bowlBrothDisc: THREE.Mesh;
  placematMesh: THREE.Mesh;
  dynamicGarnishGroup: THREE.Group;
  ramekin: THREE.Object3D;
  teaPiala: THREE.Object3D;

  stoveSteam: SteamEmitter;
  tableSteam: SteamEmitter;
  teaSteam: SteamEmitter;
  burst: BurstParticles;

  foodPieces: THREE.Object3D[];
  cookUniforms: CookUniformHandle[];
}

export class AinushaStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private readonly container: HTMLElement;

  private sunLight!: THREE.DirectionalLight;
  private sunTarget!: THREE.Object3D;
  private sunSpot!: THREE.SpotLight;
  private rimLight!: THREE.DirectionalLight;
  private sunShaft!: THREE.Mesh;

  private readonly surfaces = new FoodSurfaces();
  private readonly contacts: THREE.Mesh[] = [];
  private readonly photoCache = new Map<DishId, HTMLImageElement>();
  private readonly labelTextures = new Map<DishId, THREE.CanvasTexture>();
  private readonly foodContainer = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  rig!: DishAssetsRig;
  readonly camState: StageCameraState = {
    posX: ZONE_X.pack,
    posY: 1.48,
    posZ: 4.55,
    targetX: ZONE_X.pack,
    targetY: 1.05,
    targetZ: 0.0,
  };

  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragVelX = 0;
  private dragVelY = 0;
  private dragTargetX = 0;
  private dragTargetY = 0;
  private pointerDown = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private currentDish: DishProduct = DISHES[0];
  private paused = false;
  private needsFrame = true;

  constructor(container: HTMLElement) {
    this.container = container;
    const isMobile = window.innerWidth <= 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = .87;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#E8F1F6');
    this.scene.fog = new THREE.Fog('#E8F1F6', 16, 34);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.computeAdaptiveFov(aspect), aspect, 0.1, 45);
    this.camera.position.set(this.camState.posX, this.camState.posY, this.camState.posZ);
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    this.setupSunlitEnvironment();
    this.setupLights();
    this.setupSunlitKitchen();
    this.scene.add(this.foodContainer);

    this.bindPointerEvents();
    const observer = new ResizeObserver(this.handleResize);
    observer.observe(container);
    this.disposables.push({dispose: () => observer.disconnect()});
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.needsFrame = true;
  }

  setZoom(large: boolean) {
    this.camera.zoom = large ? 1.38 : 1;
    this.camera.updateProjectionMatrix();
    this.needsFrame = true;
  }

  rotate(dx: number, dy: number) {
    const limit = this.camState.targetX < -3 ? .85 : Math.PI * 2;
    this.dragTargetX = THREE.MathUtils.clamp(this.dragTargetX + dx, -limit, limit);
    this.dragTargetY = THREE.MathUtils.clamp(this.dragTargetY + dy, -1.55, 1.5);
    this.needsFrame = true;
  }

  private computeAdaptiveFov(aspect: number): number {
    const height = Math.max(.393, .355 / Math.max(.29, aspect));
    return THREE.MathUtils.radToDeg(2 * Math.atan(height));
  }

  private setupSunlitEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    // High-contrast culinary studio softbox environment (crisp window highlights + rich deep fill!)
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#382B20');

    const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string; intensity: number }> = [
      // Bright crisp morning window softbox on side-left -> appetizing roe, glazed fillet & ceramic highlights!
      { pos: [-9.2, 4.4, 3.8], scale: [5.5, 5.2, 0.2], color: '#FFF5DF', intensity: 3.8 },
      // Focused overhead warm culinary key strip
      { pos: [0, 8.6, 1.2], scale: [10, 0.2, 4.8], color: '#FFF9ED', intensity: 0.72 },
      // Golden sunlit rim on back-right -> highlights steam, glaze & glossy foil pack!
      { pos: [8.4, 3.4, -6.2], scale: [7.0, 3.4, 0.2], color: '#FFBF62', intensity: 2.15 },
      // Deep warm dark espresso negative fill underneath -> juicy contrast in creases!
      { pos: [0, -4.5, 0], scale: [20, 0.2, 12], color: '#1C140E', intensity: 0.20 },
    ];

    for (const box of panels) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(box.color).multiplyScalar(box.intensity),
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
      mesh.position.set(...box.pos);
      mesh.scale.set(...box.scale);
      envScene.add(mesh);
    }

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = .86;
    pmrem.dispose();
    this.disposables.push(envRT);
  }

  private setupLights() {
    // Low, crisp sky-vs-walnut hemisphere light so shadows stay deep & contrasty (never washed out!)
    const hemi = new THREE.HemisphereLight('#EBF2FF', '#2E1A0C', 0.14);
    this.scene.add(hemi);

    // Side-grazing morning sunbeam key light with TIGHT dynamic frustum following active zone (single shadow caster for 60fps!)
    const sun = new THREE.DirectionalLight('#fff4e7', 2.3);
    sun.position.set(ZONE_X.pack - 3.6, 5.6, 4.2);
    sun.castShadow = true;
    const shadowRes = window.innerWidth <= 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 1.5;
    sun.shadow.camera.far = 18;
    sun.shadow.camera.left = -3.8;
    sun.shadow.camera.right = 3.8;
    sun.shadow.camera.top = 3.4;
    sun.shadow.camera.bottom = -2.8;
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.012;

    const target = new THREE.Object3D();
    target.position.set(ZONE_X.pack, 0.2, 0);
    this.scene.add(target);
    sun.target = target;
    this.scene.add(sun);
    this.sunLight = sun;
    this.sunTarget = target;

    // Focused sunlight pool directly onto the active dish/product (no extra shadow map cost!)
    const spot = new THREE.SpotLight('#fff8e8', 19, 15, Math.PI / 5.4, 0.52, 1.35);
    spot.position.set(ZONE_X.pack - 3.0, 4.8, 2.8);
    spot.castShadow = false;
    spot.target = target;
    this.scene.add(spot);
    this.sunSpot = spot;

    // Warm golden culinary backlight rim (makes roe, seafood glaze, herbs & steam glow!)
    const rim = new THREE.DirectionalLight('#ffe6cb', 1.25);
    rim.position.set(ZONE_X.pack + 3.8, 3.8, -4.6);
    rim.castShadow = false;
    rim.target = target;
    this.scene.add(rim);
    this.rimLight = rim;

    // Subtle smooth Fresnel-faded sunlight shaft falling diagonally onto active dish (ZERO hard edge!)
    const beamGeo = new THREE.CylinderGeometry(0.45, 1.45, 5.2, 24, 1, true);
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          float edge = pow(max(0.0, dot(normalize(vViewNormal), normalize(vViewDir))), 2.8);
          float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
          float alpha = edge * vFade * 0.085;
          gl_FragColor = vec4(1.0, 0.89, 0.66, alpha);
        }
      `,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(ZONE_X.pack - 1.25, 2.45, 0.95);
    beam.rotation.set(0.28, 0, -0.54);
    beam.raycast = () => {};
    this.scene.add(beam);
    this.sunShaft = beam;
    this.disposables.push(beamGeo, beamMat);
  }

  private setupSunlitKitchen() {
    const marble = createSunlitMarbleTexture();
    const oak = this.surfaces.texture('walnut');
    const wallTex = createSunlitWallTexture();
    const contactTex = createContactShadowTexture();
    this.disposables.push(marble.map, marble.bumpMap, wallTex, contactTex);

    // Zone 1 + Zone 2: Bright Sunlit Travertine Marble Countertop
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(13.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: marble.map,
        bumpMap: marble.bumpMap,
        bumpScale: 0.012,
        roughness: 0.42,
        metalness: 0.02,
      }),
    );
    counter.position.set(-3.95, -0.18, -0.2);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // Zone 3: Rich Warm Walnut-Oak Dining Table (high contrast against bright stoneware & golden food!)
    const oakTable = new THREE.Mesh(
      new THREE.BoxGeometry(9.7, 0.36, 6.8),
      new THREE.MeshStandardMaterial({
        map: oak,
        bumpMap: oak,
        bumpScale: .005,
        roughness: 0.44,
        metalness: 0.02,
      }),
    );
    oakTable.position.set(7.75, -0.18, -0.2);
    oakTable.receiveShadow = true;
    planarUV(oakTable.geometry, 5.8);
    this.scene.add(oakTable);

    // Warm brushed brass seam between marble & walnut table
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C8984E', roughness: 0.26, metalness: 0.85 });
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 6.76), brassMat);
    seamStrip.position.set(2.9, 0.004, -0.2);
    this.scene.add(seamStrip);

    // Sunlit Warm Kitchen Plaster & Backsplash Wall (NO flat dead grey!)
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 11),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.0 }),
    );
    wall.position.set(0.6, 4.1, -3.5);
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Warm walnut kitchen wall shelf
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ map: oak, roughness: 0.52 }),
    );
    ledge.position.set(0.6, 1.72, -3.18);
    ledge.receiveShadow = true;
    this.scene.add(ledge);

    // Tasteful low-poly distant kitchen shelf decor (adds warmth & spatial depth behind all 3 zones!)
    const decorCeramic = new THREE.MeshStandardMaterial({ color: '#F3E9DA', roughness: 0.32 });
    const decorClay = new THREE.MeshStandardMaterial({ color: '#B86A42', roughness: 0.56 });
    const decorWood = new THREE.MeshStandardMaterial({ map: oak, roughness: 0.48 });
    const decorHerb = new THREE.MeshStandardMaterial({ color: '#2E6E28', roughness: 0.55 });

    const shelfItems: Array<() => THREE.Object3D> = [
      // Behind pack zone
      () => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.06), decorWood);
        board.position.set(ZONE_X.pack - 2.1, 2.36, -3.32);
        board.rotation.set(-0.08, 0.18, 0.04);
        return board;
      },
      () => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 18), decorCeramic);
        jar.position.set(ZONE_X.pack + 2.25, 2.10, -3.14);
        return jar;
      },
      // Behind stove zone
      () => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.42, 16), decorClay);
        pot.position.set(ZONE_X.stove - 2.4, 2.00, -3.12);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), decorHerb);
        foliage.position.set(0, 0.34, 0);
        pot.add(foliage);
        return pot;
      },
      () => {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.19, 0.72, 16), decorCeramic);
        bottle.position.set(ZONE_X.stove + 2.55, 2.15, -3.15);
        return bottle;
      },
      // Behind dining table zone
      () => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.06), decorWood);
        board.position.set(ZONE_X.table - 2.3, 2.38, -3.32);
        board.rotation.set(-0.07, 0.14, -0.05);
        return board;
      },
      () => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.46, 16), decorClay);
        pot.position.set(ZONE_X.table + 2.45, 2.02, -3.12);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), decorHerb);
        foliage.position.set(0, 0.36, 0);
        pot.add(foliage);
        return pot;
      },
    ];
    shelfItems.forEach((fn) => this.scene.add(fn()));

    // Sleek dark glass-ceramic cooktop recessed cleanly at X = 0
    const hob = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.024, 3.25),
      new THREE.MeshStandardMaterial({ color: '#1E1A18', roughness: 0.18, metalness: 0.35 }),
    );
    hob.position.set(ZONE_X.stove, 0.012, 0.0);
    hob.receiveShadow = true;
    this.scene.add(hob);

    const hobTrim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.016, 3.32), brassMat);
    hobTrim.position.set(ZONE_X.stove, 0.008, 0.0);
    this.scene.add(hobTrim);

    // Baked soft radial contact shadow under the retail pouch (grounds it solidly on sunlit marble!)
    const pouchShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.35),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.65 }),
    );
    pouchShadow.rotation.x = -Math.PI / 2;
    pouchShadow.position.set(ZONE_X.pack, 0.003, 0.0);
    this.scene.add(pouchShadow);
  }

  async loadAssets(initialDish: DishProduct = DISHES[0]): Promise<void> {
    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL || './';
    const parseCached = async (file: string) => {
      const buf = await fetchGlbBuffer(`${base}models/${file}`);
      return loader.parseAsync(buf.slice(0), `${base}models/`);
    };

    const [packGltf, foodsGltf, cookwareGltf, tablewareGltf, activeImg] = await Promise.all([
      parseCached('ainusha_pack.glb'),
      ['Seafood_WholeFish', 'Seafood_Capelin'].includes(initialDish.foodMeshName) ? parseCached('seafood_foods.glb') : null,
      parseCached('ainusha_cookware.glb'),
      parseCached('ainusha_tableware.glb'),
      preloadDishPhoto(initialDish),
    ]);
    if (this.disposed) return;
    if (activeImg) this.photoCache.set(initialDish.id, activeImg);

    const enableShadows = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
    };

    // 1. Authentic Glossy Retail Foil Pouch (Zone 1)
    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(ZONE_X.pack, 0.0, 0.0);
    pouchGroup.add(packGltf.scene);
    enableShadows(pouchGroup);

    const pouchTearStrip = packGltf.scene.getObjectByName('Pouch_TearStrip') ?? new THREE.Object3D();
    const pouchLabelMesh = (packGltf.scene.getObjectByName('Pouch_LabelFront') as THREE.Mesh) ?? new THREE.Mesh();
    const pouchTearRestPos = pouchTearStrip.position.clone();
    this.scene.add(pouchGroup);


    const fish = foodsGltf?.scene.getObjectByName('Seafood_WholeFish');
    const portions = buildPortions(initialDish, this.surfaces, fish);
    garnishMaps(initialDish.foodMeshName, this.surfaces);
    this.foodContainer.add(...portions);
    enableShadows(this.foodContainer);

    // 3. Stove & Cookware assembly (Zone 2)
    const stoveGroup = new THREE.Group();
    stoveGroup.position.set(ZONE_X.stove, 0.14, 0.0);
    enableShadows(cookwareGltf.scene);
    cookwareGltf.scene.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.name === 'Mat_CastIron' || mat.name === 'Mat_HearthStone') {
        planarUV(mesh.geometry, 2.6);
        mat.map = mat.bumpMap = this.surfaces.texture('iron');
        mat.bumpScale = .005;
        mat.roughness = .64;
        mat.metalness = .29;
        mat.color.set('#cccbd0');
      }
    });

    const burner = cookwareGltf.scene.getObjectByName('Stove_Burner');
    if (burner) {
      burner.position.set(0, 0, 0);
      stoveGroup.add(burner);
    }

    const getPart = (root: THREE.Object3D, name: string) => root.getObjectByName(name) ?? new THREE.Group();
    const potBody = getPart(cookwareGltf.scene, 'Pot_Body');
    const potLid = getPart(cookwareGltf.scene, 'Pot_Lid');
    const steamerBody = getPart(cookwareGltf.scene, 'Steamer_Body');
    const steamerLid = getPart(cookwareGltf.scene, 'Steamer_Lid');
    const skilletBody = getPart(cookwareGltf.scene, 'Skillet_Body');
    const hearthTray = getPart(cookwareGltf.scene, 'Hearth_Tray');
    const kazanBody = getPart(cookwareGltf.scene, 'Kazan_Body');

    [potBody, potLid, steamerBody, steamerLid, skilletBody, hearthTray, kazanBody].forEach((part) => {
      part.position.set(0, 0, 0);
      part.visible = false;
      stoveGroup.add(part);
    });

    const walnut = this.surfaces.texture('walnut');
    const prepBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 2.0),
      new THREE.MeshStandardMaterial({ map: walnut, bumpMap: walnut, bumpScale: 0.015, roughness: 0.48 }),
    );
    prepBoard.position.set(0, 0.07, 0);
    prepBoard.castShadow = true;
    prepBoard.receiveShadow = true;
    prepBoard.visible = false;
    stoveGroup.add(prepBoard);

    const { mesh: flameMesh, uniforms: flameUniforms } = createGasFlameMesh();
    flameMesh.position.set(0, -.31, 0);
    flameMesh.scale.set(0.86, 0.85, 0.86);
    stoveGroup.add(flameMesh);

    const { mesh: hearthEmber, uniforms: hearthUniforms } = createHearthEmberMesh();
    hearthEmber.position.set(0, 0.02, 0);
    stoveGroup.add(hearthEmber);

    const { mesh: waterMesh, uniforms: waterUniforms } = createBoilingWaterMesh(1.07);
    waterMesh.position.set(0, 1.02, 0);
    waterMesh.visible = false;
    stoveGroup.add(waterMesh);

    const skilletButterCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.20),
      new THREE.MeshStandardMaterial({ color: '#F9CF48', roughness: 0.18, transparent: true, opacity: 0.96 }),
    );
    skilletButterCube.position.set(0, 0.16, 0);
    skilletButterCube.visible = false;
    stoveGroup.add(skilletButterCube);

    const oil = initialDish.cookMethod === 'skillet'
      ? this.surfaces.material('sizzle', { roughness: .31, bump: .007 }) : new THREE.MeshStandardMaterial();
    const skilletButterPool = new THREE.Mesh(new THREE.CircleGeometry(1.027, 64), oil);
    skilletButterPool.rotation.x = -Math.PI / 2;
    skilletButterPool.position.set(0, .092, 0);
    skilletButterPool.receiveShadow = true;
    skilletButterPool.visible = false;
    stoveGroup.add(skilletButterPool);

    const burnerLight = new THREE.PointLight('#FF8A38', 0, 6.2, 1.8);
    burnerLight.position.set(0, -.045, .38);
    stoveGroup.add(burnerLight);

    const stoveSteam = new SteamEmitter(18);
    stoveSteam.group.position.set(0, 1.15, 0);
    stoveGroup.add(stoveSteam.group);

    this.scene.add(stoveGroup);

    // 4. Dining Tableware & Botanical Garnish Templates (Zone 3)
    const ceramicTex = this.surfaces.texture('china');
    ceramicTex.repeat.set(2.5, 2.5);
    const placematTex = this.surfaces.texture('linen');
    placematTex.repeat.set(2.7, 2.1);
    const contactTex = createContactShadowTexture();
    this.disposables.push(contactTex);

    const tableGroup = new THREE.Group();
    tableGroup.position.set(ZONE_X.table, 0.012, 0.0);
    enableShadows(tablewareGltf.scene);

    tablewareGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const hasVC = Boolean(mesh.geometry?.attributes?.color);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_StonewareCream') || std.name?.includes('Mat_CharcoalCeramic')) {
            planarUV(mesh.geometry, 2.64);
            std.map = ceramicTex;
            std.color.set('#fffefc');
            std.roughness = 0.24;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_WarmOak')) {
            std.map = walnut;
            std.bumpMap = walnut;
            std.bumpScale = .005;
            planarUV(mesh.geometry, 2.55);
            std.color.set('#ffebd8');
            std.roughness = 0.42;
            std.needsUpdate = true;
          } else if (std.name?.includes('Mat_FreshDill')) {
            std.color.set('#22761E');
            std.roughness = 0.34;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_ScallionOuter')) {
            std.color.set('#1C7818');
            std.roughness = 0.22;
          } else if (std.name?.includes('Mat_ScallionInner')) {
            std.color.set('#C8E49E');
            std.roughness = 0.28;
          } else if (std.name?.includes('Mat_FreshCilantro')) {
            std.color.set('#1F7A1C');
            std.roughness = 0.32;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_FreshMint')) {
            std.color.set('#1B7424');
            std.roughness = 0.34;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_Butter')) {
            std.color.set('#FAD02C');
            std.roughness = 0.14;
          } else if (std.name?.includes('Mat_Berry')) {
            std.color.set('#B40E38');
            std.roughness = 0.16;
            if (hasVC) std.vertexColors = true;
          } else if (std.name?.includes('Mat_Blueberry')) {
            std.color.set('#202B68');
            std.roughness = 0.24;
          } else if (std.name?.includes('Mat_FriedOnion')) {
            std.color.set('#E2A238');
            std.roughness = 0.18;
          } else if (std.name?.includes('Mat_AmberTea')) {
            std.color.set('#5C1D04');
            std.roughness = 0.06;
          }
          std.needsUpdate = true;
        });
      }
    });

    const plateBowl = getPart(tablewareGltf.scene, 'Plate_Bowl');
    const plateFlat = getPart(tablewareGltf.scene, 'Plate_Flat');
    const plateBoard = getPart(tablewareGltf.scene, 'Plate_Board');
    const ramekin = getPart(tablewareGltf.scene, 'Ramekin_Sauce');
    const teaPiala = getPart(tablewareGltf.scene, 'Tea_Piala');
    const napkin = getPart(tablewareGltf.scene, 'Napkin_Linen');
    const spoon = getPart(tablewareGltf.scene, 'Cutlery_Spoon');

    const shadow = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false });
    for (const piece of portions) {
      const size = new THREE.Box3().setFromObject(piece, true).getSize(new THREE.Vector3());
      const contact = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.46, size.z * 1.42), shadow);
      contact.rotation.x = -Math.PI / 2;
      this.contacts.push(contact);
      this.scene.add(contact);
    }

    [plateBowl, plateFlat, plateBoard].forEach((p) => {
      p.position.set(0, 0, 0);
      p.visible = false;
      tableGroup.add(p);
    });

    // Woven Kazakh-trim table runner placemat under center plate + baked contact shadows!
    const placematMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.62, 2.75),
      new THREE.MeshStandardMaterial({ map: placematTex, roughness: 0.90, metalness: 0.0 }),
    );
    placematMesh.rotation.x = -Math.PI / 2;
    placematMesh.rotation.z = -.24;
    placematMesh.position.set(0, -0.008, 0.02);
    placematMesh.receiveShadow = true;
    tableGroup.add(placematMesh);

    const addShadowDisc = (x: number, z: number, r: number, op = 0.55) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(r * 2, r * 2),
        new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: op }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, -0.005, z);
      tableGroup.add(m);
    };
    addShadowDisc(0, 0, 1.48, 0.52);
    addShadowDisc(1.88, 0.72, 0.48, 0.48);
    addShadowDisc(1.82, -0.84, 0.54, 0.48);

    // Zero-collision side props (well outside max plate radius 1.34!)
    ramekin.position.set(1.88, 0, 0.72);
    teaPiala.position.set(1.82, 0, -0.84);
    napkin.position.set(-1.96, 0, 0.16);
    napkin.rotation.y = 0.08;
    spoon.position.set(-1.92, 0.044, 0.12);
    spoon.rotation.y = 0.10;
    tableGroup.add(ramekin, teaPiala, napkin, spoon);

    const sauce = initialDish.plateMeshName === 'Plate_Bowl'
      ? this.surfaces.material(initialDish.cookMethod === 'kazan' ? 'cream' : 'garlic', { roughness: .24 })
      : new THREE.MeshStandardMaterial();
    const bowlBrothDisc = new THREE.Mesh(
      new THREE.CircleGeometry(initialDish.cookMethod === 'kazan' ? .83 : .754, 64), sauce,
    );
    bowlBrothDisc.receiveShadow = true;
    bowlBrothDisc.rotation.x = -Math.PI / 2;
    bowlBrothDisc.position.set(0, initialDish.cookMethod === 'kazan' ? .263 : .21, 0);
    bowlBrothDisc.visible = false;
    tableGroup.add(bowlBrothDisc);

    // Dynamic per-piece surface-snapped garnish container!
    const dynamicGarnishGroup = new THREE.Group();
    tableGroup.add(dynamicGarnishGroup);

    const tableSteam = new SteamEmitter(14);
    tableSteam.group.position.set(0, 0.52, 0);
    tableSteam.spread = 0.36;
    tableSteam.height = 1.40;
    tableGroup.add(tableSteam.group);

    const teaSteam = new SteamEmitter(7);
    teaSteam.group.position.set(1.82, 0.44, -0.84);
    teaSteam.spread = 0.14;
    teaSteam.height = 0.80;
    teaSteam.intensity = 0.38;
    tableGroup.add(teaSteam.group);

    this.scene.add(tableGroup);

    const burst = new BurstParticles(36);
    this.scene.add(burst.mesh);

    this.rig = {
      pouchGroup,
      pouchTearStrip,
      pouchLabelMesh,
      pouchTearRestPos,
      stoveGroup,
      potBody,
      potLid,
      steamerBody,
      steamerLid,
      skilletBody,
      hearthTray,
      kazanBody,
      prepBoard,
      skilletButterCube,
      skilletButterPool,
      waterMesh,
      waterUniforms,
      flameUniforms,
      hearthUniforms,
      burnerLight,
      tableGroup,
      plateBowl,
      plateFlat,
      plateBoard,
      bowlBrothDisc,
      placematMesh,
      dynamicGarnishGroup,
      ramekin,
      teaPiala,
      stoveSteam,
      tableSteam,
      teaSteam,
      burst,
      foodPieces: portions,
      cookUniforms: [this.surfaces],
    };

    await this.surfaces.ready();
    if (this.disposed) return;
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 250))]);
    }
    this.equipDish(initialDish);
  }

  private ensureDishAssets(dish: DishProduct) {
    if (!this.labelTextures.has(dish.id)) {
      const img = this.photoCache.get(dish.id) ?? globalPhotoCache.get(dish.id);
      this.labelTextures.set(dish.id, createAinushaPouchTexture(dish, img, globalBrandLogo));
      if (!img || !globalBrandLogo) {
        void Promise.all([
          img ? Promise.resolve(img) : preloadDishPhoto(dish),
          globalBrandLogo ? Promise.resolve(globalBrandLogo) : preloadBrandLogo(),
        ]).then(([loadedImg, loadedLogo]) => {
          if (this.disposed) return;
          if (loadedImg) this.photoCache.set(dish.id, loadedImg);
          const resolvedImg = loadedImg ?? this.photoCache.get(dish.id) ?? globalPhotoCache.get(dish.id);
          if (loadedImg || loadedLogo) {
            const old = this.labelTextures.get(dish.id);
            if (old) old.dispose();
            this.labelTextures.set(dish.id, createAinushaPouchTexture(dish, resolvedImg, loadedLogo));
            if (this.currentDish.id === dish.id) this.applyDishLabel(dish.id);
          }
        });
      }
    }
  }

  private applyDishLabel(id: DishId) {
    const tex = this.labelTextures.get(id);
    if (!tex || !this.rig) return;
    const mat = this.rig.pouchLabelMesh.material as THREE.MeshStandardMaterial;
    this.needsFrame = true;
    mat.map = tex;
    mat.color.set('#FFFFFF');
    mat.roughness = 0.24;
    mat.metalness = 0.04;
    mat.needsUpdate = true;
  }

  clearDynamicGarnishes() {
    this.rig.dynamicGarnishGroup.visible = false;
    this.rig.dynamicGarnishGroup.position.y = 0;
  }

  placeSurfaceSnappedGarnishes(dish: DishProduct, pieces: THREE.Object3D[]) {
    const { dynamicGarnishGroup, tableGroup, plateBowl, plateFlat, plateBoard } = this.rig;
    if (!dynamicGarnishGroup.children.length) {
      this.scene.updateMatrixWorld(true);
      const plate = plateBowl.visible ? plateBowl : plateFlat.visible ? plateFlat : plateBoard;
      dressPlate(dish, pieces, tableGroup, plate, dynamicGarnishGroup, this.surfaces);
    }
    dynamicGarnishGroup.visible = true;
  }

  equipDish(dish: DishProduct) {
    this.currentDish = dish;
    this.ensureDishAssets(dish);
    this.applyDishLabel(dish.id);
    this.clearDynamicGarnishes();

    // Match glossy retail foil pouch body & tear strip to the dish's authentic @ainushaa.kz color!
    this.rig.pouchGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material;
        const arr = Array.isArray(m) ? m : [m];
        arr.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std.name?.includes('Mat_FoilBody') || std.name?.includes('Mat_KraftPaper')) {
            std.color.set(dish.pouchColorHex);
            std.roughness = 0.25;
            std.metalness = 0.08;
            std.needsUpdate = true;
          }
        });
      }
    });

    const r = this.rig;
    r.potBody.visible = dish.cookMethod === 'boil';
    r.potLid.visible = dish.cookMethod === 'boil';
    r.steamerBody.visible = dish.cookMethod === 'steam';
    r.steamerLid.visible = dish.cookMethod === 'steam';
    r.skilletBody.visible = dish.cookMethod === 'skillet';
    r.hearthTray.visible = dish.cookMethod === 'hearth';
    r.kazanBody.visible = dish.cookMethod === 'kazan';
    r.prepBoard.visible = dish.cookMethod === 'board';

    r.waterMesh.visible = dish.cookMethod === 'boil' || dish.cookMethod === 'kazan';
    r.waterMesh.position.y = dish.cookMethod === 'kazan' ? 0.68 : 1.02;
    r.waterMesh.scale.setScalar(dish.cookMethod === 'kazan' ? 1.08 : 1.0);
    r.waterUniforms.uBrothMode.value = dish.cookMethod === 'kazan' ? 1.0 : 0.0;

    r.plateBowl.visible = dish.plateMeshName === 'Plate_Bowl';
    r.plateFlat.visible = dish.plateMeshName === 'Plate_Flat';
    r.plateBoard.visible = dish.plateMeshName === 'Plate_Board';
    r.bowlBrothDisc.visible = r.plateBowl.visible;
    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = false;

    const steamY =
      dish.cookMethod === 'steam'
        ? 1.54
        : dish.cookMethod === 'boil'
          ? 1.24
          : dish.cookMethod === 'kazan'
            ? 0.94
            : 0.34;
    r.stoveSteam.group.position.set(0, steamY, 0);
    r.stoveSteam.spread = dish.cookMethod === 'steam' ? 0.80 : 0.56;
  }

  resetDragSpring() {
    this.dragTargetX = this.dragOffsetX = this.dragVelX = 0;
    this.dragTargetY = this.dragOffsetY = this.dragVelY = 0;
    this.needsFrame = true;
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (this.paused && !this.needsFrame) return;
      if (!this.paused) this.elapsed += dt;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.needsFrame = Math.abs(this.dragTargetX - this.dragOffsetX) + Math.abs(this.dragTargetY - this.dragOffsetY)
        + Math.abs(this.dragVelX) + Math.abs(this.dragVelY) > .0003;
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (!this.rig) return;
    const stiffness = 68;
    const damping = 14;
    this.dragVelX += ((this.dragTargetX - this.dragOffsetX) * stiffness - this.dragVelX * damping) * dt;
    this.dragVelY += ((this.dragTargetY - this.dragOffsetY) * stiffness - this.dragVelY * damping) * dt;
    this.dragOffsetX += this.dragVelX * dt;
    this.dragOffsetY += this.dragVelY * dt;

    const dx = this.camState.posX - this.camState.targetX;
    const dz = this.camState.posZ - this.camState.targetZ;
    const cosA = Math.cos(this.dragOffsetX);
    const sinA = Math.sin(this.dragOffsetX);

    this.camera.position.set(
      this.camState.targetX + (dx * cosA - dz * sinA),
      Math.max(0.55, this.camState.posY + this.dragOffsetY),
      this.camState.targetZ + (dx * sinA + dz * cosA),
    );
    this.camera.lookAt(this.camState.targetX, this.camState.targetY, this.camState.targetZ);

    // Keep tight high-resolution shadow frustum, SpotLight pool, rim & sunlight beam centered over active zone!
    this.sunTarget.position.set(this.camState.targetX, 0.2, 0.0);
    this.sunLight.position.set(this.camState.targetX - 3.6, 5.6, 4.2);
    this.sunSpot.position.set(this.camState.targetX - 3.0, 4.8, 2.8);
    this.rimLight.position.set(this.camState.targetX + 3.8, 3.8, -4.6);
    this.sunShaft.position.set(this.camState.targetX - 1.25, 2.45, 0.95);

    for (const [i, shadow] of this.contacts.entries()) {
      const piece = this.rig.foodPieces[i];
      const serving = piece.position.x > ZONE_X.table - 1.4;
      const onStove = Math.abs(piece.position.x) < 1.31;
      const support = serving ? .18 : this.currentDish.cookMethod === 'hearth' ? .36 : .28;
      shadow.visible = piece.visible && (serving || onStove) && piece.position.y <= support + .02;
      if (piece.visible && serving && this.rig.plateBowl.visible) shadow.visible = piece.position.y < .315;
      if (!shadow.visible) continue;
      shadow.position.copy(piece.position);
      if (serving && this.rig.plateBowl.visible) {
        shadow.position.y = this.rig.bowlBrothDisc.position.y + this.rig.tableGroup.position.y;
      }
      shadow.position.y += serving && this.rig.plateFlat.visible ? .006 : .001;
      shadow.rotation.z = piece.rotation.y;
      shadow.scale.copy(piece.scale);
    }

    this.rig.flameUniforms.uTime.value = this.elapsed;
    this.rig.hearthUniforms.uTime.value = this.elapsed;
    this.rig.waterUniforms.uTime.value = this.elapsed;
    const elapsedStep = this.paused ? 0 : dt;
    this.rig.stoveSteam.update(elapsedStep, this.elapsed);
    this.rig.tableSteam.update(elapsedStep, this.elapsed);
    this.rig.teaSteam.update(elapsedStep, this.elapsed);
    this.rig.burst.update(elapsedStep);

    const heat = Math.max(this.rig.flameUniforms.uHeat.value, this.rig.hearthUniforms.uHeat.value);
    // Warm controlled burner light (never blows out skillet into orange wash!)
    const lightGain = this.currentDish.cookMethod === 'skillet' ? .18 : .34;
    this.rig.burnerLight.intensity = heat * (lightGain + Math.sin(this.elapsed * 19.0) * .025);
  }

  private bindPointerEvents() {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    const onDown = (e: PointerEvent) => {
      dom.setPointerCapture(e.pointerId);
      this.pointerDown = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (this.pointerDown) {
        const dx = (e.clientX - this.lastPointerX) / Math.max(320, this.container.clientWidth || window.innerWidth);
        const dy = (e.clientY - this.lastPointerY) / Math.max(320, this.container.clientHeight || window.innerHeight);
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.rotate(-dx * 4.6, dy * 3.4);
      }
    };
    const onUp = () => {
      this.pointerDown = false;
    };

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('lostpointercapture', onUp);

    this.disposables.push({
      dispose: () => {
        dom.removeEventListener('pointerdown', onDown);
        dom.removeEventListener('pointermove', onMove);
        dom.removeEventListener('lostpointercapture', onUp);
      },
    });
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.needsFrame = true;
    this.camera.fov = this.computeAdaptiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w <= 768 ? 1.5 : 2));
    this.renderer.setSize(w, h);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.labelTextures.forEach((t) => t.dispose());
    this.rig?.stoveSteam.dispose();
    this.rig?.tableSteam.dispose();
    this.rig?.teaSteam.dispose();
    this.rig?.burst.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.surfaces.dispose();
    const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
    this.scene.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
      resources.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) resources.add(value);
        }
      }
    });
    resources.forEach(asset => asset.dispose());
    this.sunLight.shadow.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
