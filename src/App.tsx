import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowDown, ArrowUpRight, Clock3, Fish, Instagram, Menu, Phone, ShoppingBag,
  Truck, Store,
} from 'lucide-react';
import {
  buildWhatsAppInquiryUrl, DISHES, SHOP_INFO as shop, STOREFRONT as store,
  type DishId, type DishProduct, type ProductCategory, type StageKey,
} from './data/products';
import { changeCount, getOrder, parseBasket, storageKey, type Basket } from './data/basket';
import { AinushaLogo } from './ui/AinushaLogo';
import { asset, Cart, CookButton, Modal, Price, ProductDetails, Purchase, WhatsApp } from './ui/Shopping';
import { Recipes, StoreSections } from './ui/StoreSections';

const CookingTheater = lazy(async () => {
  try {
    return { default: (await import('./ui/CookingTheater')).CookingTheater };
  } catch {
    return {
      default: ({onClose, onTextRecipe}: {onClose: () => void; onTextRecipe: () => void}) => (
        <Modal close={onClose} label="3D недоступно" variant="loading">
          <p role="alert">Не удалось загрузить 3D.</p>
          <button className="button primary" onClick={onTextRecipe}>Читать рецепт</button>
        </Modal>
      ),
    };
  }
});
const featured = DISHES.find(dish => dish.id === store.feature)!;
const categories = [
  ['all', 'Все товары'], ['fish', 'Рыба'], ['caviar', 'Икра'], ['prepared', store.other],
] as const;
const nav = [
  ['menu', 'Каталог'], ['recipes', '3D-рецепты'], ['offers', store.offersTitle], ['visit', 'Контакты'],
];
const benefits = [
  { Icon: Fish, title: 'Прямые поставки', note: 'Карелия и Камчатка' },
  { Icon: Truck, title: 'Доставка по Астане', note: 'На оба берега' },
  { Icon: Store, title: 'Самовывоз', note: 'ЖК Asylym Prime' },
  { Icon: Clock3, title: 'Ежедневно', note: shop.hours },
];

declare global {
  interface Window {
    __ready?: boolean;
  }
}

function readBasket(): Basket {
  try {
    return parseBasket(localStorage.getItem(storageKey));
  } catch {
    return {};
  }
}

type Panel = 'cart' | 'navigation' | DishProduct | null;
type Cooking = {dish: DishProduct; stage: StageKey | null};

export function App() {
  const [filter, setFilter] = useState<ProductCategory | 'all'>('all');
  const [basket, setBasket] = useState(readBasket);
  const [panel, setPanel] = useState<Panel>(null);
  const [recipe, setRecipe] = useState(featured);
  const [cooking, setCooking] = useState<Cooking | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const order = getOrder(basket);
  const visible = DISHES.filter(dish => filter === 'all' || dish.category === filter);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReducedMotion(params.get('reduced') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const dish = DISHES.find(d => d.id === params.get('3d'));
    const stage = params.get('stage');
    if (dish) {
      setRecipe(dish);
      setCooking({dish, stage: stage === 'pack' || stage === 'cook' || stage === 'plated' ? stage : null});
    } else if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'});
    }
    window.__ready = true;
  }, []);

  useEffect(() => {
    function syncBasket(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setBasket(parseBasket(event.newValue));
    }
    window.addEventListener('storage', syncBasket);
    return () => window.removeEventListener('storage', syncBasket);
  }, []);

  function change(id: DishId, delta: 1 | -1) {
    const next = changeCount(basket, id, delta);
    setBasket(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage may be disabled in an in-app browser. Keep the active basket in memory.
    }
  }

  const close = () => setPanel(null);
  function cook(dish: DishProduct) {
    setRecipe(dish);
    setCooking({dish, stage: null});
  }

  function closeCooking() {
    setCooking(null);
    const url = new URL(location.href);
    if (url.searchParams.has('3d')) {
      url.searchParams.delete('3d');
      url.searchParams.delete('stage');
      history.replaceState(history.state, '', url);
    }
  }

  function showSection(id: string) {
    close();
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }

  const navigation = nav.map(([id, title]) => <a key={id} href={`#${id}`} onClick={close}>{title}</a>);
  const instagram = (
    <a className="icon-link social" href={shop.links.instagram} target="_blank" rel="noreferrer"
      aria-label={`Instagram ${shop.handle}`} title={shop.handle}><Instagram size={22}/></a>
  );
  const phone = (
    <a className="phone" href={`tel:+${shop.phones.orders.raw}`}>
      <Phone size={17}/>{shop.phones.orders.display}
    </a>
  );

  return (
    <>
      <a className="skip-link" href="#menu">Перейти к товарам</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" title="На главную"><AinushaLogo compact /></a>
          <nav aria-label="Основное меню">{navigation}</nav>
          <div className="tools">
            {phone}
            {instagram}
            <button className="basket-button" onClick={() => setPanel('cart')}>
              <ShoppingBag size={20}/><span>Корзина</span> <b aria-live="polite">{order.count}</b>
            </button>
            <button className="icon-link hamburger" aria-label="Открыть меню" onClick={() => setPanel('navigation')}>
              <Menu size={25}/>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-heading">
          <picture>
            <source media="(max-width: 700px)" srcSet={asset('images/shop/mobile.webp')} />
            <img src={asset('images/shop/cover.webp')} alt={store.alt} fetchPriority="high" width="1984" height="794"/>
          </picture>
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <div className="eyebrow">
                <svg aria-hidden="true" width="40" height="16" viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M2 5Q5 1 8 5T14 5T20 5T26 5T32 5T38 5M2 11Q5 7 8 11T14 11T20 11T26 11T32 11T38 11"/>
                </svg>
                {store.tagline}
              </div>
              <h1 id="hero-heading">Свежая рыба <em>{store.headline}</em></h1>
              <p>{store.lead}</p>
              <div className="actions">
                <a href="#menu" className="button primary">Смотреть каталог <ArrowDown size={19}/></a>
                <a href={buildWhatsAppInquiryUrl()} target="_blank" rel="noreferrer" className="button outline">
                  <WhatsApp/> WhatsApp
                </a>
              </div>
            </div>
            <div className="hero-feature">
              <button className="feature" onClick={() => setPanel(featured)}>
                <span><strong>{featured.shortName}</strong><Price dish={featured}/></span>
                <ArrowUpRight size={18}/>
              </button>
              <CookButton dish={featured} cook={() => cook(featured)}/>
            </div>
          </div>
        </section>
        <div className="benefits">
          <div className="wrap">
            {benefits.map(({Icon,title,note}) => (
              <div className="benefit" key={title}>
                <Icon size={32} strokeWidth={1.6}/>
                <div><strong>{title}</strong><span>{note}</span></div>
              </div>
            ))}
          </div>
        </div>

        <section id="menu" className="section wrap catalog" aria-labelledby="catalog-title">
          <div className="section-head">
            <h2 id="catalog-title">Каталог</h2>
            <div className="filters" role="group" aria-label="Категории">
              {categories.map(([key, label]) => (
                <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="products">
            {visible.map(dish => (
              <article className="product" key={dish.id}>
                <h3>
                  <button onClick={() => setPanel(dish)}>
                    <span className="photo">
                      <img src={asset(dish.image)} alt="" loading="lazy" width="758" height="502"/>
                    </span>
                    {dish.name}
                  </button>
                </h3>
                <CookButton dish={dish} cook={() => cook(dish)}/>
                <div className="product-foot">
                  <Price dish={dish} />
                  <Purchase dish={dish} count={basket[dish.id] ?? 0} change={change}/>
                </div>
              </article>
            ))}
          </div>
          <p className="fine-print">На фото — варианты подачи. Вес, наличие и итоговую цену уточним при заказе.</p>
        </section>

        <Recipes dish={recipe} select={setRecipe} showProduct={() => setPanel(recipe)}
          cook={() => cook(recipe)}/>
        <StoreSections />
      </main>

      <footer>
        <div className="wrap">
          <a href="#top"><AinushaLogo compact /></a>
          <a href={shop.sisterShop.url} className="sister">
            {shop.sisterShop.name} <ArrowUpRight size={17}/>
          </a>
          <a href={shop.links.instagram} target="_blank" rel="noreferrer"><Instagram size={18}/>{shop.handle}</a>
        </div>
      </footer>

      {panel === 'navigation' && (
        <Modal close={close} label="Меню" variant="navigation">
          <nav aria-label="Меню магазина">{navigation}</nav>
          {phone}
          <a href={shop.links.instagram} target="_blank" rel="noreferrer"><Instagram size={19}/>{shop.handle}</a>
          <a href={buildWhatsAppInquiryUrl()} className="button primary" target="_blank" rel="noreferrer">
            <WhatsApp/>Написать в WhatsApp
          </a>
        </Modal>
      )}
      {panel === 'cart' && (
        <Modal close={close} label="Корзина" variant="cart">
          <Cart order={order} close={close} change={change}/>
        </Modal>
      )}
      {!cooking && panel && typeof panel === 'object' && (
        <Modal close={close} label={panel.name} variant="detail">
          <ProductDetails dish={panel} change={change} count={basket[panel.id] ?? 0} cook={() => cook(panel)}
            openCart={() => setPanel('cart')} openRecipe={() => {setRecipe(panel); showSection('recipes');}}/>
        </Modal>
      )}
      {cooking && (
        <Suspense fallback={
          <Modal close={closeCooking} label="Загрузка" variant="loading">
            <p role="status">Загружаем 3D-рецепт…</p>
          </Modal>
        }>
          <CookingTheater dish={cooking.dish} initialStage={cooking.stage} reducedMotion={reducedMotion}
            onClose={closeCooking}
            onProduct={() => {closeCooking(); setPanel(cooking.dish);}}
            onTextRecipe={() => {closeCooking(); showSection('recipes');}}
            onFindShop={() => {closeCooking(); showSection('visit');}}/>
        </Suspense>
      )}
    </>
  );
}
