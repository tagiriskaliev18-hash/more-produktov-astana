import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Minus, Play, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  buildWhatsAppInquiryUrl, formatTenge, SHOP_INFO, type DishId, type DishProduct,
} from '../data/products';
import type { getOrder } from '../data/basket';

export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');

export function WhatsApp() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
        d="M3.7 17.1a9.6 9.6 0 1 1 3.4 3.3L2 21.9z" />
      <path d="M8.7 6.9c-.4 0-.7.1-1 .4-.5.6-1 1.3-1 2.3 0 1.6 1.3 3.5 2.7 4.9 1.7 1.7 4.2 2.9 5.8 2.8 1.1-.1 2.1-.8 2.4-1.7l.1-1.2c0-.2-.2-.3-.5-.5L15 12.8c-.4-.2-.6-.1-.8.2l-1 1.2c-.2.2-.4.3-.7.1a8.2 8.2 0 0 1-3-2.7c-.2-.3-.2-.5 0-.7l.8-1c.1-.2.2-.4.1-.7L9.5 7c-.2-.3-.5-.2-.8-.1Z" />
    </svg>
  );
}

type ChangeCount = (id: DishId, delta: 1 | -1) => void;

interface PurchaseProps {
  dish: DishProduct;
  count: number;
  change: ChangeCount;
  full?: boolean;
}

export function Purchase({dish, count, change, full}: PurchaseProps) {
  const plus = useRef<HTMLButtonElement>(null);
  return (
    <div className={count ? 'qty' : 'purchase'} role="group" aria-label={`Количество — ${dish.name}`}>
      {count > 0 && (
        <>
          <button aria-label={`Уменьшить количество — ${dish.name}`} onClick={() => {
            if (count === 1) plus.current?.focus();
            change(dish.id, -1);
          }}>
            {count === 1 ? <Trash2 size={16}/> : <Minus size={17}/>}
          </button>
          <span aria-live="polite">{count}</span>
        </>
      )}
      <button ref={plus} className={count ? undefined : full ? 'button primary' : 'add'}
        aria-label={`${count ? 'Увеличить количество' : full ? 'В корзину' : 'Добавить в корзину'} — ${dish.name}`}
        onClick={() => change(dish.id, 1)}>
        <Plus size={count ? 17 : 21}/>{!count && full && 'В корзину'}
      </button>
    </div>
  );
}

export function Price({dish}: {dish: DishProduct}) {
  return <span className="price"><b>{formatTenge(dish.price)}</b> <span>/ {dish.weight}</span></span>;
}

interface ModalProps {
  children: ReactNode;
  close: () => void;
  label: string;
  variant: string;
}

export function Modal({children, close, label, variant}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog className={variant} ref={ref} aria-label={label} onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="modal-inner">
        <button className="dismiss icon-link" aria-label="Закрыть" onClick={close}><X size={22}/></button>
        {children}
      </div>
    </dialog>
  );
}

export function CookButton({dish, cook}: {dish: DishProduct; cook: () => void}) {
  return (
    <button className="button cook-button" aria-label={`Готовить в 3D — ${dish.name}`} onClick={cook}>
      <Play size={16} fill="currentColor" aria-hidden="true"/>Готовить в 3D
    </button>
  );
}

interface ProductProps extends PurchaseProps {
  cook: () => void;
  openRecipe: () => void;
  openCart: () => void;
}

export function ProductDetails({dish, count, change, cook, openRecipe, openCart}: ProductProps) {
  return (
    <>
      <img className="detail-photo" src={asset(dish.image)} width="758" height="502" alt={dish.name}/>
      <div className="detail-copy">
        <h2>{dish.name}</h2>
        <p>{dish.tagline}</p>
        <p className="ingredients"><b>Состав</b> {dish.composition}</p>
        <div className="detail-recipes">
          <CookButton dish={dish} cook={cook}/>
          <button className="text-link" onClick={openRecipe}>
            <BookOpen size={17}/> Рецепт · {dish.cookTime}
          </button>
        </div>
        <div className="detail-buy">
          <Price dish={dish} />
          <Purchase dish={dish} count={count} change={change} full />
        </div>
        {count > 0 ? (
          <button className="button primary" onClick={openCart}><ShoppingBag size={19}/> Перейти в корзину</button>
        ) : (
          <a className="button outline" href={buildWhatsAppInquiryUrl(dish)} target="_blank" rel="noreferrer">
            <WhatsApp/> Уточнить наличие
          </a>
        )}
      </div>
    </>
  );
}

interface CartProps {
  order: ReturnType<typeof getOrder>;
  change: ChangeCount;
  close: () => void;
}

export function Cart({order, change, close}: CartProps) {
  return (
    <>
      <div className="cart-heading">
        <h2>Корзина</h2>
        <p>{SHOP_INFO.brandName} · {SHOP_INFO.city}</p>
      </div>
      {order.count ? (
        <>
          <ul className="cart-items">
            {order.items.map(({dish, quantity, subtotal}) => (
              <li key={dish.id}>
                <img src={asset(dish.image)} alt="" width="96" height="96"/>
                <div>
                  <h3>{dish.name}</h3>
                  <p>{dish.weight} × {formatTenge(dish.price)}</p>
                  <div className="line-total">
                    <Purchase dish={dish} count={quantity} change={change}/>
                    <strong>{formatTenge(subtotal)}</strong>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="cart-bottom">
            <div className="cart-sum" aria-live="polite"><b>Итого</b><strong>{formatTenge(order.total)}</strong></div>
            <p>Сумма ориентировочная. Отправьте список в WhatsApp, чтобы уточнить вес, наличие и точную стоимость.</p>
            <a className="button primary" href={order.url} target="_blank" rel="noreferrer">
              <WhatsApp/> Заказать в WhatsApp
            </a>
            <button className="text-link" onClick={close}>Продолжить покупки</button>
          </div>
        </>
      ) : (
        <div className="cart-empty">
          <ShoppingBag size={50} strokeWidth={1.2}/>
          <h3>В корзине пока пусто</h3>
          <p>Добавляйте товары кнопкой «+». Список можно отправить в магазин одним сообщением.</p>
          <a className="button primary" href="#menu" onClick={close}>Открыть каталог <ArrowRight size={18}/></a>
        </div>
      )}
    </>
  );
}
