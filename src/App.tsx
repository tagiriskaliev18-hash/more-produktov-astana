import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ChefHat,
  Clock,
  ExternalLink,
  Fish,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import {
  buildWhatsAppInquiryUrl,
  COMBO_SETS,
  DISHES,
  formatTenge,
  SHOP_INFO,
  type DishProduct,
  type ProductCategory,
  type StageKey,
} from './data/products';
import { preloadAinusha3DAssets } from './scene/AinushaStage';
import { AinushaLogo } from './ui/AinushaLogo';
import { CookingTheater } from './ui/CookingTheater';
import { UralskShopMap } from './ui/UralskShopMap';

declare global {
  interface Window {
    __ready?: boolean;
  }
}

export const App: React.FC = () => {
  const [filter, setFilter] = useState<'all' | ProductCategory>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(DISHES[0].id);
  const [active3dDish, setActive3dDish] = useState<DishProduct | null>(null);
  const [initial3dStage, setInitial3dStage] = useState<StageKey | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    window.__ready = true;
    const prefetchTimer = window.setTimeout(preloadAinusha3DAssets, 700);
    const params = new URLSearchParams(window.location.search);
    if (params.get('reduced') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
    }
    const qDish = params.get('3d');
    const qStage = params.get('stage') as StageKey | null;
    if (qDish) {
      const found = DISHES.find((d) => d.id === qDish);
      if (found) {
        setActive3dDish(found);
        setSelectedRecipeId(found.id);
        setInitial3dStage(qStage);
      }
    }
    return () => window.clearTimeout(prefetchTimer);
  }, []);

  const visibleDishes = useMemo(
    () => (filter === 'all' ? DISHES : DISHES.filter((d) => d.category === filter)),
    [filter],
  );

  const selectedRecipeDish = useMemo(
    () => DISHES.find((d) => d.id === selectedRecipeId) ?? DISHES[0],
    [selectedRecipeId],
  );

  const openDishIn3D = (dish: DishProduct, stage: StageKey | null = null) => {
    setInitial3dStage(stage);
    setActive3dDish(dish);
    setSelectedRecipeId(dish.id);
  };

  const openRecipeSection = (dish: DishProduct) => {
    setSelectedRecipeId(dish.id);
    document.getElementById('recipes')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const base = import.meta.env.BASE_URL || './';
  const assetUrl = (p: string) => (p.startsWith('/') ? `${base}${p.slice(1)}` : p);

  return (
    <div className="site-page">
      <a className="skip-link" href="#menu">
        Перейти к меню
      </a>

      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" className="header-brand" aria-label="Море продуктов — главная">
            <AinushaLogo compact />
          </a>

          <nav className="header-nav" aria-label="Навигация">
            <a href="#menu">Каталог</a>
            <a href="#recipes">Рецепты</a>
            <a href="#sets">Сеты</a>
            <a href="#about">О магазине</a>
            <a href="#visit">На карте</a>
          </nav>

          <a href={`tel:+${SHOP_INFO.phones.orders.raw}`} className="btn-call">
            <Phone size={15} strokeWidth={2.2} />
            <span>{SHOP_INFO.phones.orders.display}</span>
          </a>
        </div>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <div className="halal-chip">
                <Fish size={15} strokeWidth={2.1} />
                <span>
                  {SHOP_INFO.halalBadge} · {SHOP_INFO.city}
                </span>
              </div>

              <h1 className="hero-title">
                Свежая рыба, икра и морепродукты <span className="brand-red">у вас на столе</span>
              </h1>

              <p className="hero-lead">
                Охлаждённая радужная форель, икра кеты, норвежская сёмга, креветки Эквадор и мидии «Меридиан» в ЖК
                Asylym Prime. Нажмите «Готовить в 3D» на любой позиции — откройте упаковку и посмотрите пошаговую
                3D-готовку до идеальной подачи.
              </p>

              <div className="hero-actions">
                <button type="button" className="btn-primary btn-hero-cook" onClick={() => scrollToSection('menu')}>
                  <Flame size={18} />
                  <span>Готовить в 3D</span>
                </button>
                <button type="button" className="btn-secondary" onClick={() => scrollToSection('recipes')}>
                  <BookOpen size={17} />
                  <span>Рецепты шефа</span>
                </button>
                <button type="button" className="btn-secondary" onClick={() => scrollToSection('visit')}>
                  <MapPin size={17} />
                  <span>На карте</span>
                </button>
              </div>

              <dl className="hero-proof">
                <div>
                  <dt>{SHOP_INFO.productsCount}</dt>
                  <dd>рыбы, икры и деликатесов</dd>
                </div>
                <div>
                  <dt>Гастроном №1</dt>
                  <dd>ул. Бокейхана, 16 · Астана</dd>
                </div>
                <div>
                  <dt>Kaspi Pay / QR</dt>
                  <dd>быстрая доставка по Астане</dd>
                </div>
              </dl>
            </div>

            <div className="hero-visual">
              <img
                src={assetUrl('/images/hero.jpg')}
                alt="Запечённая форель, икра кеты, сёмга бокс, королевские креветки и мидии Море продуктов Астана"
                width={1024}
                height={768}
                fetchPriority="high"
              />
            </div>
          </div>
        </section>

        <section id="menu" className="catalog-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Витрина «Море продуктов» · Астана</h2>
                <p className="section-lead">
                  Нажмите «Готовить в 3D» на любой позиции — пачка откроется сама, а 3D-кухня покажет весь рецепт от
                  разделки до стола.
                </p>
              </div>

              <div className="filter-tabs" role="tablist" aria-label="Категории продукции">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  className={`filter-tab ${filter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  Все ({DISHES.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'chilled_fish'}
                  className={`filter-tab ${filter === 'chilled_fish' ? 'is-active' : ''}`}
                  onClick={() => setFilter('chilled_fish')}
                >
                  Свежая рыба (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'seafood_deli'}
                  className={`filter-tab ${filter === 'seafood_deli' ? 'is-active' : ''}`}
                  onClick={() => setFilter('seafood_deli')}
                >
                  Икра и морепродукты (5)
                </button>
              </div>
            </div>

            <div className="catalog-grid">
              {visibleDishes.map((dish) => (
                <article
                  key={dish.id}
                  className="dish-card"
                  onClick={() => openDishIn3D(dish)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openDishIn3D(dish);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dish.name}, ${formatTenge(dish.price)} — готовить в 3D по рецепту`}
                >
                  <div className="dish-photo-frame">
                    <img
                      src={assetUrl(dish.image)}
                      alt={`${dish.name} — Море продуктов Астана`}
                      loading="lazy"
                      width={1024}
                      height={768}
                    />
                    <span className="dish-time-chip">
                      <Clock size={12} />
                      <span>{dish.cookTime}</span>
                    </span>
                  </div>

                  <div className="dish-card-body">
                    <div className="dish-card-top">
                      <h3>{dish.name}</h3>
                      <strong className="dish-price">{formatTenge(dish.price)}</strong>
                    </div>
                    <p className="dish-specs">
                      {dish.weight} · {dish.piecesNote} · {dish.cookMethodLabel}
                    </p>
                    <p className="dish-desc">{dish.tagline}</p>

                    <div className="dish-card-actions">
                      <button
                        type="button"
                        className="btn-cook-big"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDishIn3D(dish);
                        }}
                      >
                        <Play size={17} fill="currentColor" />
                        <span>Готовить в 3D</span>
                      </button>

                      <button
                        type="button"
                        className="btn-recipe-card"
                        onClick={(e) => {
                          e.stopPropagation();
                          openRecipeSection(dish);
                        }}
                        title={`Открыть рецепт: ${dish.name}`}
                      >
                        <BookOpen size={16} />
                        <span>Рецепт</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="recipes" className="recipes-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Рецепты «Море продуктов»</h2>
                <p className="section-lead">
                  Точное время, температура и приёмы шеф-повара для каждой позиции витрины.
                </p>
              </div>
              <div className="recipe-head-badge">
                <ChefHat size={17} />
                <span>8 пошаговых рецептов с 3D-показом</span>
              </div>
            </div>

            <div className="recipe-selector" role="tablist" aria-label="Выберите продукт для рецепта">
              {DISHES.map((dish) => (
                <button
                  key={dish.id}
                  type="button"
                  role="tab"
                  aria-selected={dish.id === selectedRecipeId}
                  className={`recipe-tab ${dish.id === selectedRecipeId ? 'is-active' : ''}`}
                  onClick={() => setSelectedRecipeId(dish.id)}
                >
                  {dish.shortName}
                </button>
              ))}
            </div>

            <div className="recipe-showcase">
              <div className="recipe-media-col">
                <div className="recipe-photo-box">
                  <img
                    src={assetUrl(selectedRecipeDish.image)}
                    alt={`Рецепт: ${selectedRecipeDish.name}`}
                    width={1024}
                    height={768}
                  />
                  <div className="recipe-photo-pills">
                    <span>
                      <Clock size={14} /> {selectedRecipeDish.cookTime}
                    </span>
                    <span>
                      <Flame size={14} /> {selectedRecipeDish.cookTemp}
                    </span>
                    <span>
                      <Users size={14} /> {selectedRecipeDish.recipe.servings}
                    </span>
                  </div>
                </div>

                <div className="recipe-ingredients-card">
                  <h3>Что понадобится</h3>
                  <ul>
                    {selectedRecipeDish.recipe.ingredients.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="recipe-chef-tip">
                    <strong>Совет витрины:</strong> {selectedRecipeDish.recipe.chefTip}
                  </div>
                </div>
              </div>

              <div className="recipe-steps-col">
                <div className="recipe-title-bar">
                  <div>
                    <span className="recipe-kz-sub">{selectedRecipeDish.kzName}</span>
                    <h3>{selectedRecipeDish.name}</h3>
                  </div>
                  <strong className="recipe-price-tag">{formatTenge(selectedRecipeDish.price)}</strong>
                </div>

                <ol className="recipe-steps-list">
                  {selectedRecipeDish.recipe.steps.map((step) => (
                    <li key={step.stepNumber} className="recipe-step-item">
                      <div className="recipe-step-num">{step.stepNumber}</div>
                      <div className="recipe-step-body">
                        <div className="recipe-step-head">
                          <h4>{step.title}</h4>
                          <span className="recipe-step-temp">{step.tempBadge}</span>
                        </div>
                        <p>{step.instruction}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="recipe-cta-bar">
                  <button
                    type="button"
                    className="btn-cook-xl"
                    onClick={() => openDishIn3D(selectedRecipeDish)}
                  >
                    <Play size={20} fill="currentColor" />
                    <span>Готовить «{selectedRecipeDish.shortName}» в 3D по рецепту</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="sets" className="sets-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Готовые морские сеты</h2>
                <p className="section-lead">
                  Удобные наборы из {SHOP_INFO.handle} к семейному ужину или праздничному столу в Астане.
                </p>
              </div>
              <div className="loyalty-banner">
                <Sparkles size={17} />
                <span>{SHOP_INFO.loyaltyNote}</span>
              </div>
            </div>

            <div className="sets-grid">
              {COMBO_SETS.map((set) => (
                <article key={set.id} className="set-card">
                  <div className="set-photo-frame">
                    <img
                      src={assetUrl(set.image)}
                      alt={`${set.name} — Море продуктов Астана`}
                      loading="lazy"
                      width={1024}
                      height={768}
                    />
                    <span className="set-tag">{set.tag}</span>
                  </div>
                  <div className="set-card-body">
                    <div className="set-top">
                      <h3>{set.name}</h3>
                      <strong className="set-price">{formatTenge(set.price)}</strong>
                    </div>
                    <p>{set.itemsSummary}</p>
                    <a
                      href={`${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(`Здравствуйте! Подскажите по морскому набору «${set.name}» (${formatTenge(set.price)}).`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="set-link"
                    >
                      <span>Уточнить наличие в WhatsApp</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="about-section">
          <div className="wrap about-grid">
            <div className="about-story">
              <h2>О магазине «Море продуктов» в Астане</h2>
              <p className="about-lead">
                Наша рыбная витрина расположена на Левом берегу в <strong>Гастрономе №1 (ЖК Asylym Prime)</strong>,
                всего в 350 метрах от Триумфальной арки «Мәңгілік Ел». Мы держим постоянную свежесть охлаждённой форели,
                сёмги, камчатской икры и линейки морепродуктов «Меридиан».
              </p>

              <ul className="about-pillars">
                <li>
                  <Award size={18} />
                  <span>
                    <strong>Прямые поставки и шоковая свежесть</strong> — температура хранения строго +0…+2 °C и −18 °C без повторной заморозки.
                  </span>
                </li>
                <li>
                  <Truck size={18} />
                  <span>
                    <strong>{SHOP_INFO.freeDeliveryNote}</strong> — отправка в термопакетах день в день или самовывоз с Бокейхана, 16.
                  </span>
                </li>
              </ul>
            </div>

            <div className="about-directions">
              <div className="direction-box">
                <h3>Телефон заказов и консультации</h3>
                <p>Подскажем вес тушек из свежего привоза и соберём подарочный набор к столу за 10 минут.</p>
                <a href={`tel:+${SHOP_INFO.phones.orders.raw}`} className="direction-phone">
                  <Phone size={15} />
                  <span>{SHOP_INFO.phones.orders.display}</span>
                </a>
              </div>

              <div className="direction-box">
                <h3>Наш второй магазин в Уральске</h3>
                <p>
                  Семейный рыбный маркет <strong>{SHOP_INFO.sisterShop.name}</strong> ({SHOP_INFO.sisterShop.handle}) —
                  рыба, икра горбуши, гёдза и фиш-кейки у ЖД Вокзала.
                </p>
                <a
                  href={SHOP_INFO.sisterShop.url}
                  target="_blank"
                  rel="noreferrer"
                  className="direction-phone"
                >
                  <ExternalLink size={15} />
                  <span>Открыть сайт Уральска</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="visit" className="visit-section">
          <div className="wrap">
            <div className="visit-grid">
              <div className="visit-card">
                <h2>Приходите в «Море продуктов»</h2>
                <p className="visit-sub">
                  ЖК Asylym Prime · вход со стороны ул. Алихан Бокейхан (Гастроном №1).
                </p>

                <dl className="contact-list">
                  <div className="contact-item">
                    <dt>
                      <MapPin size={17} />
                      <span>Адрес магазина</span>
                    </dt>
                    <dd>{SHOP_INFO.address}</dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Phone size={17} />
                      <span>Телефоны и WhatsApp</span>
                    </dt>
                    <dd>
                      <a href={`tel:+${SHOP_INFO.phones.orders.raw}`} className="contact-phone-link">
                        {SHOP_INFO.phones.orders.display}
                      </a>
                      {' · '}
                      <a href={`tel:+${SHOP_INFO.phones.alt.raw}`} className="contact-phone-link">
                        {SHOP_INFO.phones.alt.display}
                      </a>
                    </dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Clock size={17} />
                      <span>Режим работы</span>
                    </dt>
                    <dd>{SHOP_INFO.hours}</dd>
                  </div>

                  <div className="contact-item">
                    <dt>
                      <Instagram size={17} />
                      <span>Instagram витрины</span>
                    </dt>
                    <dd>
                      <a href={SHOP_INFO.links.instagram} target="_blank" rel="noreferrer" className="contact-ig-link">
                        {SHOP_INFO.handle}
                      </a>
                    </dd>
                  </div>
                </dl>

                <div className="visit-buttons">
                  <a href={SHOP_INFO.links.twoGis} target="_blank" rel="noreferrer" className="btn-primary">
                    <MapPin size={16} />
                    <span>Открыть в 2ГИС</span>
                  </a>
                  <a href={SHOP_INFO.links.yandexMaps} target="_blank" rel="noreferrer" className="btn-secondary">
                    <span>Яндекс Карты</span>
                    <ExternalLink size={15} />
                  </a>
                  <a href={buildWhatsAppInquiryUrl()} target="_blank" rel="noreferrer" className="btn-whatsapp-solid">
                    <MessageCircle size={16} />
                    <span>Написать в WhatsApp</span>
                  </a>
                </div>
              </div>

              <UralskShopMap />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <AinushaLogo compact />
          <p>
            {SHOP_INFO.legalSeller} · {SHOP_INFO.address}
          </p>
          <a href={SHOP_INFO.links.instagram} target="_blank" rel="noreferrer" className="footer-ig">
            <Instagram size={16} />
            <span>{SHOP_INFO.handle}</span>
          </a>
        </div>
      </footer>

      {active3dDish && (
        <CookingTheater
          dish={active3dDish}
          initialStage={initial3dStage}
          reducedMotion={reducedMotion}
          onClose={() => setActive3dDish(null)}
          onFindShop={() => scrollToSection('visit')}
        />
      )}
    </div>
  );
};
