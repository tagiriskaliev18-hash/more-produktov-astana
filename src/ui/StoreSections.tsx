import { ArrowUpRight, ChevronDown, Clock3, Instagram, MapPin, Navigation, Phone, Play, ShoppingBag } from 'lucide-react';
import { DISHES, SHOP_INFO as shop, STOREFRONT, STORE_HIGHLIGHTS, buildWhatsAppInquiryUrl, type DishProduct } from '../data/products';
import { UralskShopMap } from './UralskShopMap';
import { asset, Price, WhatsApp } from './Shopping';

interface RecipeProps {
  dish: DishProduct;
  select: (dish: DishProduct) => void;
  showProduct: () => void;
  cook: () => void;
}

export function Recipes({ dish, select, showProduct, cook }: RecipeProps) {
  return (
    <section className="recipes section" id="recipes" aria-labelledby="recipes-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="recipes-title">Что приготовить?</h2>
          <label className="recipe-select">
            <select aria-label="Выбрать рецепт" value={dish.id}
              onChange={event => select(DISHES.find(d => d.id === event.target.value)!)}>
              {DISHES.map(item => <option value={item.id} key={item.id}>{item.shortName}</option>)}
            </select>
            <ChevronDown size={18}/>
          </label>
        </div>
        <div className="recipe" key={dish.id}>
          <div className="recipe-photo">
            <img src={asset(`images/recipes/${dish.id}.webp`)} width="912" height="684"
              loading="lazy" alt={`Вариант подачи — ${dish.name}`}/>
            <button className="button" onClick={cook}><Play size={17} fill="currentColor" />Готовить в 3D</button>
          </div>
          <div className="recipe-copy">
            <p className="timing">
              <Clock3 size={17} /> {dish.cookTime}
              {dish.cookMethod !== 'board' && <><span>/</span> {dish.cookTemp}</>}
              <span>/</span> {dish.recipe.servings}
            </p>
            <h3>{dish.name}</h3>
            <details>
              <summary>Ингредиенты <ChevronDown size={18}/></summary>
              <ul>{dish.recipe.ingredients.map(item => <li key={item}>{item}</li>)}</ul>
            </details>
            <ol>
              {dish.recipe.steps.map(step => (
                <li key={step.stepNumber}>{step.instruction}</li>
              ))}
            </ol>
            <details>
              <summary>Совет по приготовлению <ChevronDown size={18}/></summary>
              <p>{dish.recipe.chefTip}</p>
            </details>
            <div className="recipe-product">
              <Price dish={dish}/>
              <button className="text-link" onClick={showProduct}>
                <ShoppingBag size={17}/> К товару <ArrowUpRight size={16}/>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StoreSections() {
  return (
    <>
      <section id="offers" className="section wrap order-info" aria-labelledby="offers-title">
        <div>
          <h2 id="offers-title">{STOREFRONT.offersTitle}</h2>
          {STORE_HIGHLIGHTS.map((offer, index) => (
            <details key={offer.id} open={index === 0}>
              <summary>{offer.title} <ChevronDown size={19}/></summary>
              <p>{offer.summary}</p>
            </details>
          ))}
          <a className="button outline" href={buildWhatsAppInquiryUrl()} target="_blank" rel="noreferrer">
            <WhatsApp/> Написать в WhatsApp
          </a>
        </div>
        <a id="about" className="instagram" href={shop.links.instagram} target="_blank" rel="noreferrer">
          <div className="ig-caption">
            <Instagram size={32} strokeWidth={1.65}/>
            <div>
              <strong>{shop.handle}</strong>
              <p>Смотрите новые поступления в Instagram</p>
            </div>
            <ArrowUpRight size={23}/>
          </div>
          <div className="gallery">
            {[1,2,3].map(id => (
              <img key={id} src={asset(`images/shop/table-${id}.webp`)} loading="lazy" alt="" width="496" height="580"/>
            ))}
          </div>
        </a>
      </section>

      <section className="section visit" id="visit" aria-labelledby="visit-title">
        <div className="wrap visit-grid">
          <div>
            <h2 id="visit-title">Наш магазин</h2>
            <div className="contact">
              <MapPin/>
              <div><strong>{shop.address}</strong><p>{shop.directions}</p></div>
            </div>
            <div className="contact"><Clock3/><strong>Ежедневно, {shop.hours}</strong></div>
            {Object.values(shop.phones).map(phone => (
              <div className="contact" key={phone.raw}>
                <Phone/>
                <div><a href={`tel:+${phone.raw}`}>{phone.display}</a><p>{phone.label}</p></div>
              </div>
            ))}
            <div className="actions">
              <a href={shop.links.twoGis} target="_blank" rel="noreferrer" className="button primary">
                <Navigation size={17}/> Открыть в 2ГИС
              </a>
              <a href={shop.links.yandexMaps} target="_blank" rel="noreferrer" className="text-link">
                Яндекс Карты <ArrowUpRight size={17}/>
              </a>
            </div>
          </div>
          <UralskShopMap />
        </div>
      </section>
    </>
  );
}
