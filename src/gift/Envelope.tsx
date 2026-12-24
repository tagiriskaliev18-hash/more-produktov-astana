import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Download, Gift, MapPin, RotateCcw, X, Maximize2 } from 'lucide-react';
import { numberLabel } from './picture';
import type { Present } from './voucher';

function Paper() {
  return (
    <>
      <div className="back paper" />
      <div className="flap">
        <svg className="flap-art" viewBox="0 0 600 207" preserveAspectRatio="none">
          <defs>
            <linearGradient id="cover" x2=".14" y2="1">
              <stop stopColor="var(--paper-lit)" />
              <stop offset=".88" stopColor="var(--paper)" />
            </linearGradient>
          </defs>
          <path d="M0 0H600L318 201Q300 213 282 201Z" fill="url(#cover)" />
          <path d="M0 1L282 201Q300 213 318 201L600 1M0 8L282 207M600 8L318 207"
            fill="none" stroke="#ecbe76" strokeWidth="2"/>
          <path d="M18 1L292 191Q300 196 308 191L582 1M54 16H546" fill="none" stroke="#edc683" strokeWidth=".9"/>
          <path d="M266 45H289M311 45H334M300 33L302 43L310 45L302 47L300 57L298 47L290 45L298 43Z"
            stroke="#ffda93" fill="#ffda93" strokeWidth="1"/>
        </svg>
      </div>
      <div className="pocket paper">
        <svg viewBox="0 0 600 354" preserveAspectRatio="none">
          <defs>
            <linearGradient id="front" x1="0" y1="1" x2=".2" y2=".05">
              <stop stopColor="var(--paper)" />
              <stop offset="1" stopColor="var(--paper-lit)" />
            </linearGradient>
          </defs>
          <path d="M0 354L282 154Q300 141 318 154L600 354Z" fill="url(#front)" stroke="#0003" strokeWidth="4"/>
          <path d="M0 353L282 154Q300 141 318 154L600 353M0 342L290 141M600 342L310 141" fill="none" stroke="#f5cb89" strokeWidth="1.3"/>
          <path d="M12 8V342H588V8" fill="none" stroke="#efce8b" opacity=".65" strokeWidth="1.1"/>
          {Array.from({length: 11}, (_, i) =>
            <path key={i} d={`M0 ${270+i*6} Q82 ${246+i*5} 170 ${291+i*4} T340 ${302+i*3} T500 ${285+i*5} T620 ${280+i*5}`}
              fill="none" stroke="#e8bd76" opacity={.32+i*.028} strokeWidth=".85"/>)}
        </svg>
      </div>
      <span className="seal"><img src="../gift-assets/seal.webp" alt="" draggable="false"/></span>
    </>
  );
}

function Glints() {
  return <div className="glints" aria-hidden="true">{Array.from({length: 56}, (_, i) => {
    const angle = i * 2.4, distance = 35 + (i * 43 % 48);
    return <i key={i} style={{
      '--dx': Math.cos(angle)*distance+'cqw', '--dy': Math.sin(angle)*distance*.74-18+'cqw',
      '--wait': (i%9)*.045+'s', '--size': 3+(i%6)*1.5+'px',
    } as CSSProperties}/>;
  })}</div>;
}

type Props = { present: Present; image: string; edit: () => void; preview: boolean };

export function Envelope({present, image, edit, preview}: Props) {
  const {voucher, greeting} = present;
  const [state, setState] = useState<'sealed'|'opening'|'opened'>('sealed');
  const dialog = useRef<HTMLDialogElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const previous = useRef<DOMRect | null>(null);
  const demo = !voucher.token;
  const automatic = !demo || preview || Boolean(greeting.to || greeting.from || greeting.note);
  const isOpen = state==='opened';
  const label = numberLabel(voucher.number);
  const greetingSize = Array.from(greeting.to).length;
  const titleClass = greetingSize>18 ? 'long' : greetingSize>10 ? 'medium' : '';
  const art = <img className="gift-image" src={image} alt={`Подарочный сертификат на ${voucher.amount} 000 тенге, ${label}`}/>;
  const details = voucher.number && <div className="receipt">
    <div className="serial">{label}</div>
  </div>;
  function open() {
    if(state!=='sealed') return;
    setState(matchMedia('(prefers-reduced-motion: reduce)').matches?'opened':'opening');
  }
  useEffect(()=>{
    if(state==='sealed' && automatic) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const timeout = window.setTimeout(()=>setState(reduced?'opened':'opening'),reduced?0:1050);
      return ()=>clearTimeout(timeout);
    }
    if(state==='opening') {
      const timeout = window.setTimeout(()=>{
        previous.current = stage.current?.getBoundingClientRect() ?? null;
        setState('opened');
      },2850);
      return ()=>clearTimeout(timeout);
    }
    if(state==='opened') replay.current?.focus({preventScroll:true});
  },[state,automatic]);
  useLayoutEffect(()=>{
    const before = previous.current;
    const el = stage.current;
    if (!before || !el || !isOpen) return;
    previous.current = null;
    const after = el.getBoundingClientRect();
    const dy = before.top - after.top + (before.height - after.height) / 2;
    el.animate([{transform:`translateY(${dy}px) scale(${before.width / after.width})`}, {transform:'none'}],
      {duration:450,easing:'ease-out'});
  },[isOpen]);
  function rewind() {
    setState('sealed');
    requestAnimationFrame(()=>openButton.current?.focus({preventScroll:true}));
  }
  return (
    <main className={`presentation ${state} tone-${voucher.amount}`}>
      <div className="salute">
        <h1 className={titleClass}>{greeting.to ? greeting.to + ',' : 'Для тебя'}<em>{greeting.to?'это тебе':'с любовью'}</em></h1>
      </div>
      <div className="stage" ref={stage}>
        <div className="aura"/>
        <div className="envelope" aria-hidden="true"><Paper /></div>
        <div className="letter" aria-hidden={!isOpen}>
          {art}<span className="gloss"/>
        </div>
        {state==='opening' && <Glints/>}
        {state==='sealed' && <button className="tap-area" tabIndex={-1} aria-label="Распечатать конверт" onClick={open}/>}
        {isOpen && <button className="tap-area zoom" aria-label="Увеличить сертификат" onClick={()=>dialog.current?.showModal()}><Maximize2 size={18}/></button>}
      </div>
      {isOpen ? <section className="after" aria-live="polite">
        <p className="wish">{greeting.note || 'Пусть будет больше тёплых встреч за одним столом!'}</p>
        {greeting.from && <p className="signature">{greeting.from}</p>}
        {details}
        {voucher.number && <button className="primary show-counter" onClick={()=>dialog.current?.showModal()}>
          <Maximize2 size={18}/>Показать на кассе
        </button>}
        <div className="actions">
          <button className="secondary icon" ref={replay} onClick={rewind} aria-label="Повторить анимацию"><RotateCcw size={20}/></button>
          {!preview && <a className={demo?'primary':'plain'} download={`Море продуктов ${voucher.number || voucher.amount + ' 000 ₸'}.jpg`} href={image}>
            <Download size={19}/> Сохранить сертификат
          </a>}
        </div>
        <a className="plain address" href="https://2gis.kz/astana/geo/70030076523488022" target="_blank" rel="noreferrer">
          <MapPin size={17}/>Астана, Бокейхана, 16
        </a>
        <p className="entrance">Вход в «Гастроном № 1», рыбный отдел</p>
        <dialog ref={dialog} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}} aria-label="Сертификат для кассы">
          <button type="button" className="icon secondary" onClick={()=>dialog.current?.close()} aria-label="Закрыть"><X/></button>
          {art}{details}
        </dialog>
      </section> : <div className="before">
        {greeting.from && <p className="sender">{greeting.from}</p>}
        {!automatic && <button type="button" ref={openButton} disabled={state!=='sealed'} className="primary unwrap" onClick={open}>
          <Gift size={21}/>Открыть подарок
        </button>}
      </div>}
      {(preview || !automatic) &&
        <button className="plain personalize" disabled={state==='opening'} onClick={edit}>{preview?'Вернуться к поздравлению':'Подписать и подарить'}</button>}
    </main>
  );
}
