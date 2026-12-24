import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, Copy, Eye, Send, Share2 } from 'lucide-react';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/800.css';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/500-italic.css';
import { readPresent, giftLink, type Present } from './voucher';
import { cleanGreeting, type Greeting } from './message';
import { picture, numberLabel } from './picture';
import { Envelope } from './Envelope';
import './present.css';

const wishes = [
  ['С любовью', 'Спасибо, что ты есть. Давай выберем что-нибудь вкусное и проведём этот вечер вместе!'],
  ['С днём рождения', 'С днём рождения! Пусть за твоим столом всегда будут любимые люди и много поводов для радости.'],
  ['Спасибо', 'Спасибо за твою заботу и тепло. Сегодня угощаю я!'],
  ['С Новым годом', 'С Новым годом! Желаю, чтобы в нём было больше тёплых вечеров в кругу самых близких.'],
];

type EditorProps = {present: Present; change: (g: Greeting) => void; preview: () => void};
function Editor({present,change,preview}: EditorProps) {
  const { voucher, greeting } = present;
  const [copied,setCopied] = useState(false);
  const [manual,setManual] = useState(false);
  const url = giftLink(voucher,greeting);
  const heading = voucher.token ? 'Для тебя подарок из «Море продуктов»' : 'Образец подарочной открытки «Море продуктов»';
  const link = 'https://wa.me/?text=' + encodeURIComponent(heading+'\n'+url);
  useEffect(()=>{
    setCopied(false);
    setManual(false);
  },[url]);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); }
    catch { setManual(true); }
  }
  async function share() {
    try { await navigator.share({title:heading,text:heading,url}); }
    catch (e) { if ((e as Error).name!=='AbortError') setManual(true); }
  }
  return <main className="composer">
    <h1>Для близких</h1>
    <p className="subtitle">{voucher.amount} 000 ₸ <span>·</span> {numberLabel(voucher.number)}</p>
    <div className="form">
      <div className="pair">
        <label>Кому<input maxLength={32} autoComplete="off" value={greeting.to} placeholder="Мама"
          onChange={e=>change({...greeting,to:e.target.value})}/></label>
        <label>От кого<input maxLength={32} autoComplete="off" value={greeting.from} placeholder="Твой сын"
          onChange={e=>change({...greeting,from:e.target.value})}/></label>
      </div>
      <label>Поздравление
        <textarea rows={3} value={greeting.note} maxLength={160} placeholder="Пусть будет больше тёплых встреч за одним столом!"
          onChange={e=>change({...greeting,note:e.target.value})}/>
      </label>
      <div className="choices">{wishes.map(([title,note])=>
        <button type="button" key={title} aria-pressed={greeting.note===note} onClick={()=>change({...greeting,note})}>{title}</button>)}
      </div>
      <button className="plain preview" onClick={preview}><Eye size={19}/>Посмотреть открытку</button>
      <div className="share-row">
        <a className="primary" target="_blank" rel="noreferrer" href={link}><Send size={18}/>Отправить в WhatsApp</a>
        {typeof navigator.share==='function' && <button className="icon secondary" onClick={share} aria-label="Поделиться"><Share2 size={20}/></button>}
      </div>
      <button className="plain copy" onClick={copy}>{copied?<><Check size={18}/>Ссылка скопирована</>:<><Copy size={18}/>Скопировать ссылку</>}</button>
      {manual && <label>Скопируйте ссылку<input autoFocus readOnly value={url} onFocus={e=>e.currentTarget.select()}/></label>}
    </div>
    <p className="notice">{voucher.token?'ПИН передайте получателю отдельно. Не пишите его в поздравлении.':'Это образец. Его можно переслать для просмотра, оплатить им покупку нельзя.'}</p>
  </main>;
}

function GiftPage({initial,src}: {initial:Present;src:string}) {
  const [mode,setMode] = useState<'open'|'edit'|'preview'>(initial.edit?'edit':'open');
  const [draft,change] = useState(initial.greeting);
  function view(next: typeof mode) {
    setMode(next);
    window.scrollTo(0,0);
  }
  return <>
    {!initial.voucher.token && <nav className="samples" aria-label="Образцы сертификатов">
      <span>Образец</span>
      {[10,20,30].map(value=><a key={value} href={`#demo=${value}${mode==='edit'?'&edit':''}`}
        aria-current={value===initial.voucher.amount?'page':undefined}>{value} 000 ₸</a>)}
    </nav>}
    {mode==='edit'
      ? <Editor present={{...initial,greeting:draft}} change={change} preview={()=>view('preview')}/>
      : <Envelope image={src} present={{...initial,greeting:cleanGreeting(draft)}} edit={()=>view('edit')} preview={mode==='preview'}/>}
  </>;
}

function App() {
  const [hash,setHash] = useState(location.hash);
  const [ready,setReady] = useState<{present:Present;src:string;hash:string}|null>(null);
  const [error,setError] = useState(false);
  useEffect(()=>{
    function reset() {setHash(location.hash);setError(false);window.scrollTo(0,0);}
    window.addEventListener('hashchange',reset);
    return ()=>window.removeEventListener('hashchange',reset);
  },[]);
  useEffect(()=>{
    let gone=false, src='';
    async function prepare() {
      const present = await readPresent(hash);
      src = await picture(present.voucher);
      if(gone) URL.revokeObjectURL(src);
      else setReady({present,src,hash});
    }
    prepare().catch(()=>{if(!gone)setError(true)});
    return ()=>{gone=true;if(src) URL.revokeObjectURL(src)};
  },[hash]);
  return <div className="page">
    <div className="sky" aria-hidden="true">
      {Array.from({length:56},(_,i)=><i key={i} style={{left:(i*67.75%99)+'%',top:((i*13.8)%91)+'%',animationDelay:-(i%13)*.35+'s'}}/>)}
    </div>
    <header><img src="../images/shop/logo.webp" alt=""/><div>Море продуктов<small>Астана</small></div></header>
    {error?<div className="error"><h1>Не удалось открыть подарок</h1><p>Проверьте, что ссылка скопирована целиком, и откройте её в обычном браузере.</p>
      <button className="secondary" onClick={()=>location.reload()}>Попробовать снова</button></div>
      :ready?.hash===hash?<GiftPage key={hash} initial={ready.present} src={ready.src}/>
      :<p className="loading" role="status">Готовим подарок…</p>}
  </div>;
}
createRoot(document.getElementById('gift')!).render(<App/>);
