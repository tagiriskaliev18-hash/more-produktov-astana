import gsap from 'gsap';
import * as THREE from 'three';
import type { DishProduct, StageKey } from '../data/products';
import { ZONE_X, type AinushaStage } from './AinushaStage';

export interface DirectorCallbacks {
  onProgress: (progress: number, stepIndex: number) => void;
  onComplete: () => void;
}

export interface TargetLayout {
  x: number;
  y: number;
  z: number;
  ry: number;
  rx?: number;
  rz?: number;
  scale: number;
}

const CAMERA_VANTAGES: Record<
  StageKey,
  { posX: number; posY: number; posZ: number; targetX: number; targetY: number; targetZ: number }
> = {
  pack: {
    posX: ZONE_X.pack + .22,
    posY: 2.92,
    posZ: 2.18,
    targetX: ZONE_X.pack,
    targetY: .25,
    targetZ: 0,
  },
  cook: {
    posX: ZONE_X.stove + 0.16,
    posY: 3.17,
    posZ: 2.34,
    targetX: ZONE_X.stove,
    targetY: 0.40,
    targetZ: 0.0,
  },
  plated: {
    posX: ZONE_X.table - 0.06,
    posY: 2.88,
    posZ: 2.42,
    targetX: ZONE_X.table,
    targetY: 0.29,
    targetZ: 0.0,
  },
};

// Heights are the contact planes of the skillet, roasting tray, cutting board
// and dishes, including the local offsets of the imported objects.
function arrange(dish: DishProduct, plated: boolean): TargetLayout[] {
  const kind = dish.foodMeshName;
  const n = dish.pieceCount;
  const origin = plated ? ZONE_X.table : ZONE_X.stove;
  const pan = { skillet: .235, hearth: .354, board: .28, boil: 1.06, steam: 1.24, kazan: .808 };
  const base = plated
    ? dish.plateMeshName === 'Plate_Board' ? .162 : dish.plateMeshName === 'Plate_Bowl' ? .215 : .114
    : pan[dish.cookMethod];
  function place(x: number, z: number, ry: number, scale = 1, rise = 0): TargetLayout {
    return {x: origin + x, z, y: base + rise, ry, scale: scale * (dish.pieceScale ?? 1)};
  }

  return Array.from({length: n}, (_, i) => {
    const odd = i % 2, column = odd ? 1 : -1;
    const jitter = Math.sin(5.3 * i + .3);
    const tilt = plated ? .18 : -.06;
    switch (kind) {
      case 'Seafood_WholeFish':
        return place(0, .02, plated ? .24 : -.085, plated ? 1.035 : .98);
      case 'Seafood_Capelin':
        return place(jitter * .06, (i - 2) * .305, .10 + .04 * jitter, 1.05 + .055 * jitter);
      case 'Seafood_SalmonFillet': {
        // Five thin cuts in three staggered rows, leaving space for citrus.
        const z = (Math.floor(i / 2) - 1) * .46;
        return place(i === 4 ? -.16 : column * .426 + z * .09, z, tilt + .045 * jitter, plated ? .92 : .87);
      }
      case 'Seafood_Steak':
        return place(column * .437 + (i > 1 ? .045 : -.045), (i < 2 ? -.30 : .30) - column * .054,
          .13 + .072 * jitter, plated ? 1 : .92);
      case 'Seafood_Herring':
        return place(column * .32 + .04 * jitter, (Math.floor(i / 2) - 1.5) * .348, .10 + jitter * .04);
      case 'Seafood_Gyoza': {
        const a = i * Math.PI * 2 / n + (plated ? .28 : .05);
        const radius = plated ? .69 : .66;
        return place(radius * Math.cos(a), radius * Math.sin(a), -a + Math.PI / 2 + .065 * jitter, .94);
      }
    }
    if (n <= 7) {
      const ring = n - 1;
      if (!i) return place(0, 0, tilt - .19, 1.015);
      const angle = (i - 1) * Math.PI * 2 / ring + (plated ? .38 : -.18);
      const r = (n === 5 ? .588 : .625) + jitter * .018;
      return place(Math.cos(angle) * r, Math.sin(angle) * r, .55 - angle + jitter * .26, .98 + .031 * jitter);
    }
    const inner = i >= 7;
    const a = inner ? (i - 7) * Math.PI * 2 / (n - 7) + .43 : i * Math.PI * 2 / 7 + .17;
    const r = inner ? .235 : plated && dish.plateMeshName === 'Plate_Bowl' ? .568 : .665;
    const inSauce = plated && dish.cookMethod === 'kazan';
    return place(r * Math.cos(a), r * Math.sin(a), .54 - a + jitter * .91, .90 + .045 * jitter,
      (inSauce ? .047 : 0) + (inner && plated ? .014 : 0));
  });
}

export function getCookTargets(dish: DishProduct) {
  return arrange(dish, false);
}

export function getPrepTargets(dish: DishProduct): TargetLayout[] {
  return getCookTargets(dish).map(t => ({
    ...t, x: ZONE_X.pack + t.x, y: .132, ry: t.ry + .12,
  }));
}

export function getPlatedTargets(dish: DishProduct) {
  return arrange(dish, true);
}

export class CookingDirector {
  private readonly stage: AinushaStage;
  private readonly callbacks: DirectorCallbacks;
  private activeTl: gsap.core.Timeline | null = null;
  private currentDish: DishProduct | null = null;
  private seeking = false;

  constructor(stage: AinushaStage, callbacks: DirectorCallbacks) {
    this.stage = stage;
    this.callbacks = callbacks;
  }

  private killActive() {
    if (this.activeTl) {
      this.activeTl.kill();
      this.activeTl = null;
    }
    gsap.killTweensOf(this.stage.camState);
    if (this.stage.rig) gsap.killTweensOf(this.stage.rig.waterUniforms.uSplash);
  }

  private setCookUniform(value: number) {
    if (this.currentDish?.foodMeshName === 'Seafood_Caviar') {
      const amount = THREE.MathUtils.smoothstep(value, .31, .8);
      for (const piece of this.stage.rig.foodPieces) {
        const roe = piece.getObjectByName('roe')!;
        roe.visible = amount > 0;
        roe.scale.setScalar(amount);
        roe.position.y = (1 - amount) * .34;
      }
    }
    for (const h of this.stage.rig.cookUniforms) {
      h.uCook.value = value;
    }
  }

  jumpToStage(dish: DishProduct, stageKey: StageKey) {
    const stepIndex = stageKey === 'pack' ? 0 : stageKey === 'cook' ? 2 : 3;
    this.jumpToRecipeStep(dish, stepIndex);
  }

  jumpToRecipeStep(dish: DishProduct, stepIndex: number) {
    this.killActive();
    this.stage.setPaused(true);
    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }
    const clampedIdx = Math.max(0, Math.min(3, stepIndex));
    const step = dish.recipe.steps[clampedIdx];
    const stageKey: StageKey = step.stage;
    const r = this.stage.rig;
    this.stage.resetDragSpring();
    this.stage.clearDynamicGarnishes();

    r.potLid.position.set(0.0, 0.02, -1.82);
    r.potLid.rotation.set(0, 0, 0);
    r.steamerLid.position.set(0.0, 0.02, -1.82);
    r.steamerLid.rotation.set(0, 0, 0);

    const hasFlame = stageKey === 'cook' && dish.cookMethod !== 'hearth' && dish.cookMethod !== 'board';
    r.flameUniforms.uHeat.value = hasFlame ? 0.95 : 0;
    r.hearthUniforms.uHeat.value = stageKey === 'cook' && dish.cookMethod === 'hearth' ? 1.0 : 0;
    r.waterUniforms.uBoil.value =
      stageKey === 'cook' && (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') ? 0.95 : 0;
    r.waterUniforms.uSplash.value = 0;
    r.stoveSteam.intensity =
      stageKey === 'cook' && dish.cookMethod !== 'board'
        ? dish.cookMethod === 'skillet' || dish.cookMethod === 'hearth'
          ? 0.45
          : 0.85
        : 0;
    r.tableSteam.intensity = stageKey === 'plated' && dish.cookMethod !== 'board' ? 0.52 : 0;

    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = stageKey === 'cook' && dish.cookMethod === 'skillet';
    r.skilletButterPool.scale.setScalar(1);

    const targets = stageKey === 'pack' ? getPrepTargets(dish)
      : stageKey === 'cook' ? getCookTargets(dish) : getPlatedTargets(dish);
    this.setCookUniform([0, .22, .97, 1][clampedIdx]);
    r.foodPieces.forEach((piece, i) => {
      const t = targets[i];
      piece.visible = true;
      piece.position.set(t.x, t.y, t.z);
      piece.rotation.set(t.rx ?? 0, t.ry, t.rz ?? 0);
      piece.scale.setScalar(t.scale);
    });
    if (stageKey === 'plated') this.stage.placeSurfaceSnappedGarnishes(dish, r.foodPieces);

    Object.assign(this.stage.camState, CAMERA_VANTAGES[stageKey]);
    const progressVal = clampedIdx === 0 ? 0.08 : clampedIdx === 1 ? 0.36 : clampedIdx === 2 ? 0.68 : 1.0;
    this.callbacks.onProgress(progressVal, clampedIdx);
  }

  pause() {
    this.activeTl?.pause();
    this.stage.setPaused(true);
  }

  resume(dish: DishProduct, stepIndex: number) {
    if (this.activeTl?.paused()) {
      this.activeTl.resume();
      this.stage.setPaused(false);
      return;
    }
    this.playFullCookingFilm(dish);
    // Seek to a settled pose. Flight paths are calculated in onUpdate, so
    // seeking must run those callbacks without replaying one-shot effects.
    const time = [0, 3.03, 5.84, 0][stepIndex] ?? 0;
    if (time) {
      this.seeking = true;
      this.activeTl?.seek(time, false);
      this.seeking = false;
    }
  }

  playFullCookingFilm(dish: DishProduct) {
    this.killActive();
    this.stage.setPaused(false);
    if (this.currentDish?.id !== dish.id) {
      this.stage.equipDish(dish);
      this.currentDish = dish;
    }

    const r = this.stage.rig;
    this.stage.resetDragSpring();
    this.stage.clearDynamicGarnishes();
    this.setCookUniform(0.0);

    r.potLid.position.set(0.0, 0.02, -1.82);
    r.steamerLid.position.set(0.0, 0.02, -1.82);
    r.steamerLid.rotation.set(0, 0, 0);

    r.flameUniforms.uHeat.value = 0;
    r.hearthUniforms.uHeat.value = 0;
    r.waterUniforms.uBoil.value = 0;
    r.waterUniforms.uSplash.value = 0;
    r.stoveSteam.intensity = 0;
    r.tableSteam.intensity = 0;
    r.skilletButterCube.visible = false;
    r.skilletButterPool.visible = false;

    const start = getPrepTargets(dish);
    const cookTargets = getCookTargets(dish);
    const platedTargets = getPlatedTargets(dish);
    const cookProxy = { value: 0 };

    r.foodPieces.forEach((piece, i) => {
      const t = start[i];
      piece.visible = true;
      piece.position.set(t.x, t.y, t.z);
      piece.rotation.set(0, t.ry, 0);
      piece.scale.setScalar(t.scale);
    });

    // Timeline cues are in scene seconds. The player slows them down for reading.
    const tl = gsap.timeline({
      onUpdate: () => {
        const t = tl.time();
        const dur = tl.duration() || 1;
        const p = Math.min(1, t / dur);
        const stepIdx = t < 1.85 ? 0 : t < 3.85 ? 1 : t < 6.65 ? 2 : 3;
        this.callbacks.onProgress(p, stepIdx);
      },
      onComplete: () => {
        this.stage.setPaused(true);
        this.callbacks.onComplete();
      },
    });
    this.activeTl = tl.timeScale(.74);

    // Begin on the actual ingredients and follow the portions to the stove.
    Object.assign(this.stage.camState, CAMERA_VANTAGES.pack);
    tl.to(this.stage.camState, { posX: ZONE_X.pack - .13, posZ: 2, duration: 1.64, ease: 'sine.inOut' }, 0);
    if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 0.95, duration: 0.85, ease: 'power2.out' }, 1.65);
    } else if (dish.cookMethod !== 'board') {
      tl.to(r.flameUniforms.uHeat, { value: 0.96, duration: 0.80, ease: 'power2.out' }, 1.62);
    }

    if (dish.cookMethod === 'skillet') {
      tl.set(r.skilletButterCube, { visible: true }, 1.68);
      tl.fromTo(r.skilletButterCube.position, { x: 0.05, y: 1.4, z: 0.04 }, { x: 0, y: 0.16, z: 0, duration: 0.34, ease: 'power3.in' }, 1.68);
      tl.to(r.skilletButterCube.scale, { x: 2.1, y: 0.12, z: 2.1, duration: 0.55, ease: 'power2.out' }, 2.02);
      tl.set(r.skilletButterCube, { visible: false }, 2.55);
      tl.set(r.skilletButterPool, { visible: true }, 2.00);
      tl.fromTo(r.skilletButterPool.scale, { x: 0.12, y: 0.12, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.65, ease: 'expo.out' }, 2.00);
    }

    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.cook, duration: 1.02, ease: 'power2.inOut' }, 1.62);

    const launchBase = 1.63;
    const totalStagger = Math.min(.16, r.foodPieces.length * .019);
    r.foodPieces.forEach((piece, idx) => {
      const target = cookTargets[idx] ?? cookTargets[0];
      const delay = launchBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * totalStagger : 0);
      const flightDur = .92;
      const startPos = start[idx];
      const apexY = Math.max(.83, target.y + .46) + (idx % 3) * .075;
      const arcProxy = { t: 0 };

      tl.set(piece, { visible: true }, delay);
      tl.to(piece.scale, { x: target.scale, y: target.scale, z: target.scale, duration: 0.28, ease: 'power2.out' }, delay);
      tl.to(
        arcProxy,
        {
          t: 1,
          duration: flightDur,
          ease: 'power2.inOut',
          onUpdate: () => {
            const t = arcProxy.t;
            const inv = 1 - t;
            const midX = (startPos.x + target.x) * .5;
            const midZ = (startPos.z + target.z) * .5;
            piece.position.set(
              inv * inv * startPos.x + 2 * inv * t * midX + t * t * target.x,
              inv * inv * startPos.y + 2 * inv * t * apexY + t * t * target.y,
              inv * inv * startPos.z + 2 * inv * t * midZ + t * t * target.z,
            );
            piece.rotation.set(
              .24 * Math.sin(t * Math.PI),
              startPos.ry * inv + target.ry * t,
              .16 * Math.sin(t * Math.PI),
            );
          },
        },
        delay,
      );

      if (idx === 0 || idx === Math.floor(r.foodPieces.length / 2)) {
        tl.call(() => {
          if (this.seeking) return;
          if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
            r.burst.emit(new THREE.Vector3(target.x, target.y + 0.08, target.z), 'splash');
            gsap.fromTo(r.waterUniforms.uSplash, { value: 1.0 }, { value: 0.0, duration: 0.85, ease: 'power2.out' });
          } else if (dish.cookMethod === 'skillet') {
            r.burst.emit(new THREE.Vector3(target.x, target.y + 0.05, target.z), 'sizzle');
          }
        }, undefined, delay + flightDur - 0.02);
      }
    });


    // ------------------------------------------------------------------
    // STEP 3 (3.85s .. 6.65s): VISIBLE RAW -> GOLDEN COOKED TRANSFORMATION!
    // ------------------------------------------------------------------

    tl.to(
      cookProxy,
      {
        value: 1.0,
        duration: 2.75,
        ease: 'power2.inOut',
        onUpdate: () => this.setCookUniform(cookProxy.value),
      },
      3.45,
    );

    if (dish.cookMethod === 'boil' || dish.cookMethod === 'kazan') {
      tl.to(r.waterUniforms.uBoil, { value: 1.0, duration: 0.7, ease: 'power2.out' }, 2.85);
      tl.to(r.stoveSteam, { intensity: 0.9, duration: 0.7, ease: 'power2.out' }, 3.0);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        tl.to(p.position, { y: t.y - 0.18, duration: 0.55, ease: 'sine.inOut' }, 3.15 + idx * 0.02);
        tl.to(p.position, { y: t.y + 0.06, duration: 1.15, ease: 'power2.out' }, 4.20 + idx * 0.025);
        tl.to(p.scale, { x: t.scale * 1.06, y: t.scale * 1.06, z: t.scale * 1.06, duration: 1.3 }, 4.0);
      });
    } else if (dish.cookMethod === 'steam') {
      tl.to(r.steamerLid.position, { x: 0, y: 1.51, z: 0, duration: 0.55, ease: 'power3.inOut' }, 3.35);
      tl.to(r.stoveSteam, { intensity: 1.15, duration: 0.55, ease: 'power2.out' }, 3.80);
      r.foodPieces.forEach((p, idx) => {
        const s = (cookTargets[idx]?.scale ?? 0.90) * 1.06;
        tl.to(p.scale, { x: s, y: s * 1.05, z: s, duration: 1.2 }, 4.0);
      });
      tl.to(r.steamerLid.position, { x: 0.0, y: 2.18, z: -1.65, duration: 0.70, ease: 'expo.out' }, 5.45);
      tl.to(r.steamerLid.rotation, { x: -0.24, duration: 0.70, ease: 'expo.out' }, 5.45);
    } else if (dish.cookMethod === 'skillet') {
      tl.to(r.stoveSteam, { intensity: 0.45, duration: 0.5 }, 3.15);
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        const flipAt = 4.45 + idx * 0.085;
        tl.to(p.position, { y: t.y + 0.41, duration: 0.28, ease: 'power2.out' }, flipAt);
        tl.to(p.position, { y: t.y, duration: 0.26, ease: 'power2.in' }, flipAt + 0.28);
        tl.to(p.rotation, { x: Math.PI * 2, duration: 0.52, ease: 'power2.inOut' }, flipAt);
        if (idx === 0 || idx === 2) {
          tl.call(() => !this.seeking && r.burst.emit(new THREE.Vector3(t.x, t.y + 0.05, t.z), 'sizzle'), undefined, flipAt + 0.52);
        }
      });
    } else if (dish.cookMethod === 'hearth') {
      tl.to(r.hearthUniforms.uHeat, { value: 1.2, duration: 0.8 }, 3.15);
      tl.to(r.stoveSteam, { intensity: 0.36, duration: 0.6 }, 3.45);
      r.foodPieces.forEach((p, idx) => {
        const s = cookTargets[idx]?.scale ?? 0.76;
        const puffY = s * 1.12;
        tl.to(p.scale, { x: s * 1.04, y: puffY, z: s * 1.04, duration: 1.65, ease: 'power2.out' }, 3.6 + idx * 0.05);
      });
    } else if (dish.cookMethod === 'board') {
      r.foodPieces.forEach((p, idx) => {
        const t = cookTargets[idx] ?? cookTargets[0];
        const liftAt = 3.55 + idx * 0.12;
        tl.to(p.position, { y: t.y + 0.14, duration: 0.45, ease: 'power2.out' }, liftAt);
        tl.to(p.position, { y: t.y, duration: 0.42, ease: 'power2.inOut' }, liftAt + 0.48);
        tl.to(p.rotation, { y: t.ry + 0.10, duration: 1.15, ease: 'sine.inOut' }, liftAt);
        tl.to(p.scale, { x: t.scale * 1.06, y: t.scale * 1.06, z: t.scale * 1.06, duration: 1.1, ease: 'power2.out' }, liftAt);
      });
      tl.call(() => !this.seeking && r.burst.emit(new THREE.Vector3(ZONE_X.stove, 0.56, 0.0), 'frost'), undefined, 4.60);
    }

    // ------------------------------------------------------------------
    // STILLNESS BEAT (0.45s) -> STEP 4 (6.65s .. 9.2s): TABLE PLATING & BOTANICAL GARNISH!
    // ------------------------------------------------------------------
    tl.to(r.flameUniforms.uHeat, { value: 0.12, duration: 0.6 }, 6.50);
    tl.to(r.hearthUniforms.uHeat, { value: 0.12, duration: 0.6 }, 6.50);
    tl.to(r.stoveSteam, { intensity: 0.14, duration: 0.7 }, 6.55);

    tl.to(this.stage.camState, { ...CAMERA_VANTAGES.plated, duration: .96, ease: 'power2.inOut' }, 6.68);

    const plateBase = 6.72;
    const plateStagger = Math.min(.15, r.foodPieces.length * .019);
    r.foodPieces.forEach((piece, idx) => {
      const src = cookTargets[idx] ?? cookTargets[0];
      const dst = platedTargets[idx] ?? platedTargets[0];
      const delay = plateBase + (r.foodPieces.length > 1 ? (idx / (r.foodPieces.length - 1)) * plateStagger : 0);
      const dur = .81;
      const apexY = Math.max(src.y, dst.y) + .51 + (idx % 3) * .05;
      const arcProxy = { t: 0 };

      tl.to(
        arcProxy,
        {
          t: 1,
          duration: dur,
          ease: 'power3.inOut',
          onUpdate: () => {
            const t = arcProxy.t;
            const inv = 1 - t;
            const midX = (src.x + dst.x) * 0.5;
            const midZ = (src.z + dst.z) * 0.5 + 0.15;
            piece.position.set(
              inv * inv * src.x + 2 * inv * t * midX + t * t * dst.x,
              inv * inv * src.y + 2 * inv * t * apexY + t * t * dst.y,
              inv * inv * src.z + 2 * inv * t * midZ + t * t * dst.z,
            );
            piece.rotation.set(dst.rx ?? 0, src.ry * inv + dst.ry * t, dst.rz ?? 0);
          },
        },
        delay,
      );
      const finalScaleY = dst.scale;
      tl.to(piece.scale, { x: dst.scale, y: finalScaleY, z: dst.scale, duration: 0.45, ease: 'power2.out' }, delay);
    });

    const garnishAt = 7.95;
    tl.call(() => this.stage.placeSurfaceSnappedGarnishes(dish, r.foodPieces), undefined, garnishAt);
    tl.fromTo(r.dynamicGarnishGroup.position, { y: .22 },
      { y: 0, duration: .34, ease: 'power2.out', immediateRender: false }, garnishAt);
    if (dish.cookMethod !== 'board') {
      tl.to(r.tableSteam, { intensity: 0.55, duration: 0.8 }, garnishAt + 0.08);
    }
    tl.to({}, { duration: 1.1 }, garnishAt + 0.15);
  }

  dispose() {
    this.killActive();
  }
}
