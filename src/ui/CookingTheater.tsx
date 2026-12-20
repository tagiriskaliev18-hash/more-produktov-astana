import '../styles/theater.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, ChefHat, Clock3, MapPin, Pause, Play,
  Rotate3D, RotateCcw, ShoppingBag, X, ZoomIn, ZoomOut,
} from 'lucide-react';
import { buildWhatsAppInquiryUrl, type DishProduct, type StageKey } from '../data/products';
import { Price, WhatsApp } from './Shopping';
import { AinushaStage } from '../scene/AinushaStage';
import { CookingDirector } from '../scene/CookingDirector';

interface CookingTheaterProps {
  dish: DishProduct;
  initialStage: StageKey | null;
  reducedMotion: boolean;
  onClose: () => void;
  onProduct: () => void;
  onFindShop: () => void;
  onTextRecipe: () => void;
}

declare global {
  interface Window {
    __ainusha3d?: {
      ready: boolean;
      jump: (stage: StageKey) => void;
      jumpStep: (stepIndex: number) => void;
      replay: () => void;
      renderer: AinushaStage['renderer'];
    };
  }
}

const stepOf = (stage: StageKey | null) => stage === 'plated' ? 3 : stage === 'cook' ? 2 : 0;
type Mode = 'loading' | 'playing' | 'paused' | 'manual' | 'ended' | 'failed';

function stepAction(dish: DishProduct, index: number) {
  if (index === 2) return 'Подать блюдо';
  switch (dish.cookMethod) {
    case 'skillet': return index === 0 ? 'На сковороду' : dish.foodMeshName === 'Seafood_Mussel' ? 'Прогреть' : 'Обжарить';
    case 'hearth': return index === 0 ? 'На противень' : 'Запечь';
    case 'kazan': return index === 0 ? 'В сотейник' : 'Потушить';
    case 'board':
      if (dish.foodMeshName === 'Seafood_Caviar') return index === 0 ? 'К тостам' : 'Добавить икру';
      return index === 0 ? 'Выложить' : 'Приправить';
    default: return 'Далее';
  }
}

export function CookingTheater({
  dish, initialStage, reducedMotion, onClose, onFindShop, onProduct, onTextRecipe,
}: CookingTheaterProps) {
  const modal = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<AinushaStage | null>(null);
  const director = useRef<CookingDirector | null>(null);
  const wasPlaying = useRef(false);
  const [mode, setMode] = useState<Mode>('loading');
  const [index, setIndex] = useState(stepOf(initialStage));
  const [progress, setProgress] = useState(0);
  const [showRecipe, setShowRecipe] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const steps = dish.recipe.steps;
  const step = steps[index];
  const last = index === steps.length - 1;
  const loading = mode === 'loading' || mode === 'failed';

  function selectStep(next: number) {
    director.current?.jumpToRecipeStep(dish, next);
    setMode(next === steps.length - 1 ? 'ended' : 'manual');
    setShowRecipe(false);
    wasPlaying.current = false;
  }

  function replay() {
    director.current?.playFullCookingFilm(dish);
    setMode('playing');
    setShowRecipe(false);
    wasPlaying.current = false;
  }

  function togglePlayback() {
    if (mode === 'playing') {
      director.current?.pause();
      setMode('paused');
    } else if (mode === 'ended') {
      replay();
    } else {
      director.current?.resume(dish, index);
      setMode('playing');
    }
  }

  function toggleRecipe() {
    if (!showRecipe) {
      wasPlaying.current = mode === 'playing';
      if (wasPlaying.current) togglePlayback();
    } else if (wasPlaying.current && mode === 'paused') {
      togglePlayback();
    }
    setShowRecipe(!showRecipe);
  }

  useLayoutEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [index, showRecipe]);

  useEffect(() => {
    const container = host.current!;
    let cancelled = false;
    let scene: AinushaStage;
    try {
      scene = new AinushaStage(container);
    } catch {
      setMode('failed');
      return;
    }
    stage.current = scene;
    const film = new CookingDirector(scene, {
      onProgress: (p, i) => {
        setProgress(Math.round(p * 100));
        setIndex(i);
      },
      onComplete: () => setMode('ended'),
    });
    director.current = film;

    function unavailable() {
      if (cancelled) return;
      film.pause();
      setMode('failed');
    }
    const canvas = scene.renderer.domElement;
    canvas.addEventListener('webglcontextlost', unavailable);
    scene.loadAssets(dish).then(() => {
      if (cancelled) return;
      if (initialStage || reducedMotion) selectStep(stepOf(initialStage));
      else replay();
      scene.start();
      window.__ainusha3d = {
        ready: true,
        jump: stageKey => selectStep(stepOf(stageKey)),
        jumpStep: selectStep,
        replay,
        renderer: scene.renderer,
      };
    }).catch(unavailable);

    return () => {
      cancelled = true;
      window.__ainusha3d = undefined;
      canvas.removeEventListener('webglcontextlost', unavailable);
      film.dispose();
      scene.dispose();
      stage.current = null;
      director.current = null;
    };
  }, [dish, initialStage, reducedMotion]);

  const playbackLabel = mode === 'playing' ? 'Пауза' : mode === 'ended' ? 'Повторить'
    : mode === 'paused' ? 'Продолжить' : 'Смотреть';
  const Action = mode === 'playing' ? Pause : mode === 'ended' ? RotateCcw : Play;
  const Zoom = zoomed ? ZoomOut : ZoomIn;

  return (
    <dialog ref={modal} className="theater-backdrop" aria-label={`3D-рецепт — ${dish.name}`}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      onCancel={event => {
        if (showRecipe) { event.preventDefault(); toggleRecipe(); }
        else onClose();
      }}>
      <div className="theater-frame">
        <div className="theater-viewport">
          <div ref={host} className="theater-canvas-host" role="group"
            aria-label="Трёхмерное блюдо. Поворачивайте мышью, пальцем или стрелками на клавиатуре"
            tabIndex={loading ? -1 : 0}
            onKeyDown={event => {
              const dx = event.key === 'ArrowRight' ? .26 : event.key === 'ArrowLeft' ? -.26 : 0;
              const dy = event.key === 'ArrowUp' ? .25 : event.key === 'ArrowDown' ? -.25 : 0;
              if (dx || dy) {event.preventDefault(); stage.current?.rotate(dx, dy);}
            }}
          />
          {!loading && (
            <>
              <div className="theater-top">
                <span className="theater-hint"><Rotate3D size={17}/>Можно вращать</span>
                <button className="theater-recipe-toggle" type="button" aria-expanded={showRecipe}
                  aria-label={showRecipe ? 'Скрыть рецепт' : 'Полный рецепт'} onClick={toggleRecipe}>
                  <BookOpen size={17}/>{showRecipe ? 'К шагам' : 'Рецепт'}
                </button>
                <button type="button" className="theater-close" aria-label="Закрыть 3D-просмотр" onClick={onClose}>
                  <X size={21}/>
                </button>
              </div>
              <div className="theater-tools">
                {!showRecipe && (
                  <button type="button" className="theater-play" onClick={togglePlayback}>
                    <Action size={16} fill={mode === 'ended' ? 'none' : 'currentColor'}/>{playbackLabel}
                  </button>
                )}
                <button type="button" className="theater-reset" aria-label="Вернуть исходный ракурс"
                  title="Вернуть исходный ракурс"
                  onClick={() => {stage.current?.resetDragSpring(); stage.current?.setZoom(false); setZoomed(false);}}>
                  <RotateCcw size={18}/>
                </button>
                <button type="button" className="theater-zoom" aria-label={zoomed ? 'Отдалить' : 'Приблизить'}
                  onClick={() => {stage.current?.setZoom(!zoomed); setZoomed(!zoomed);}}>
                  <Zoom size={19}/>
                </button>
              </div>
              <div className="theater-progress-track" aria-hidden="true">
                <div className="theater-progress-fill" style={{width: `${progress}%`}}/>
              </div>
            </>
          )}
        </div>

        {loading ? (
          <div className="theater-loader" role="status">
            {mode === 'failed' ? (
              <>
                <strong>Не удалось открыть 3D</strong>
                <p>Приготовьте это блюдо по пошаговой инструкции.</p>
                <button className="button primary" onClick={onTextRecipe}>Читать рецепт</button>
              </>
            ) : (
              <>
                <div className="theater-spinner"/>
                <strong>Загружаем 3D-рецепт…</strong>
              </>
            )}
            <button className="text-link" onClick={onClose}>{mode === 'failed' ? 'Закрыть' : 'Отмена'}</button>
          </div>
        ) : (
          <div className="theater-panel" ref={panel}>
            <div className="theater-title-pill">
              <span><ChefHat size={16}/>3D-рецепт <Clock3 size={15}/>{dish.cookTime}</span>
              <strong>{dish.name}</strong>
            </div>
            {showRecipe ? (
              <aside className="theater-recipe-drawer" aria-label="Полный рецепт">
                <h3>Ингредиенты · {dish.recipe.servings}</h3>
                <ul>{dish.recipe.ingredients.map(ing => <li key={ing}>{ing}</li>)}</ul>
                <h3>Приготовление</h3>
                <ol>
                  {steps.map((item, i) => (
                    <li key={item.stepNumber}>
                      <button aria-current={i === index ? 'step' : undefined} onClick={() => selectStep(i)}>
                        <strong>{item.stepNumber}. {item.title}</strong>
                        {item.instruction}
                      </button>
                    </li>
                  ))}
                </ol>
                <p><b>Совет повара</b> {dish.recipe.chefTip}</p>
              </aside>
            ) : (
              <>
                <div className="theater-steps-bar" role="group" aria-label="Перейти к шагу рецепта">
                  {steps.map((item, i) => (
                    <button type="button" className="theater-step-pill" key={item.stepNumber}
                      aria-current={index === i ? 'step' : undefined}
                      aria-label={`Шаг ${item.stepNumber} — ${item.title}`}
                      onClick={() => selectStep(i)}>
                      <span>{item.stepNumber}</span>
                    </button>
                  ))}
                </div>
                <div className="theater-recipe-caption" aria-live="polite" aria-atomic="true">
                  <div className="theater-caption-head">
                    <span className="theater-step-badge">Шаг {step.stepNumber} из {steps.length}</span>
                    <span>{step.tempBadge}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.instruction}</p>
                </div>
                <div className="theater-navigation">
                  <button className="button outline" disabled={index === 0} onClick={() => selectStep(index - 1)}>
                    <ArrowLeft size={17}/>Назад
                  </button>
                  <button className="button primary" onClick={() => last ? toggleRecipe() : selectStep(index + 1)}>
                    {last ? <><BookOpen size={17}/>Весь рецепт</> : <>{stepAction(dish, index)} <ArrowRight size={17}/></>}
                  </button>
                </div>
              </>
            )}
            <div className="theater-order">
              <button className="theater-product" onClick={onProduct}>
                <ShoppingBag size={20}/><span>К товару <Price dish={dish}/></span>
              </button>
              <button className="btn-theater-outline" onClick={onFindShop} aria-label="Где купить" title="Где купить">
                <MapPin size={19}/>
              </button>
              <a className="btn-theater-primary" href={buildWhatsAppInquiryUrl(dish)} target="_blank" rel="noreferrer">
                <WhatsApp/>WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
