import { createClient } from '@supabase/supabase-js';
import './style.css';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = URL && KEY ? createClient(URL, KEY) : null;
const $ = s => document.querySelector(s);
let user = null, categories = [], myVotes = new Set(), results = {}, tab = 'nominees';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = s => s.split(/[ +—]/)[0].slice(0,2).toUpperCase();

async function refresh() {
  if (!db) { renderSetup(); return; }
  const [{data: sessionData}, {data: rows, error}, {data: resultRows}] = await Promise.all([
    db.auth.getSession(),
    db.from('nominations').select('id,name,is_open,sort_order,nominees(id,name,sort_order)').order('sort_order'),
    db.rpc('get_vote_results')
  ]);
  user = sessionData.session?.user || null;
  if (error) { renderError(error.message); return; }
  categories = (rows || []).map(r => ({...r, nominees:(r.nominees||[]).sort((a,b)=>a.sort_order-b.sort_order)}));
  results = {};
  (resultRows || []).forEach(r => { results[`${r.nomination_id}:${r.nominee_id}`] = Number(r.vote_count); });
  myVotes = new Set();
  if (user) {
    const {data:votes} = await db.from('votes').select('nomination_id').eq('user_id',user.id);
    (votes||[]).forEach(v => myVotes.add(Number(v.nomination_id)));
  }
  render();
}
function renderSetup() {
  $('#app').innerHTML = `<main class="setup"><div class="eyebrow">BURSHTYN AWARDS</div><h1>Ще один крок<br><span>до запуску</span></h1><p>Сайт підготовлений для онлайн-голосування. Щоб усі друзі голосували за одним посиланням, потрібно створити базу Supabase та додати її ключі в налаштування хостингу.</p><p class="hint">Дивись README в архіві. Не вставляй сюди паролі чи секретний service_role key.</p></main>`;
}
function renderError(message) {
  $('#app').innerHTML = `<main class="setup"><h1>Не вдалося завантажити номінації</h1><p>${esc(message)}</p><button class="primary" id="retry">Спробувати ще раз</button></main>`;
  $('#retry').onclick=refresh;
}
function card(c,i) {
  const people = [...c.nominees].sort((a,b) => (tab==='results' ? (results[`${c.id}:${b.id}`]||0)-(results[`${c.id}:${a.id}`]||0) : a.sort_order-b.sort_order));
  const total = people.reduce((n,p)=>n+(results[`${c.id}:${p.id}`]||0),0);
  return `<article class="category"><div class="cat-top"><span class="cat-number">${String(i+1).padStart(2,'0')}</span><span class="cat-count">${people.length} НОМІНАНТІВ</span></div><h3>${esc(c.name)}</h3><div class="people">${people.map(p=>{
    const count=results[`${c.id}:${p.id}`]||0, voted=myVotes.has(Number(c.id));
    return `<div class="person"><div class="avatar">${initials(p.name)}</div><div class="person-name">${esc(p.name)}</div>${tab==='results'?`<div class="vote-count">${count} <small>гол.</small></div>`:voted?`<span class="hint">ГОЛОС ВІДДАНО</span>`:c.is_open?`<button class="vote-btn" data-vote="${c.id}" data-person="${p.id}">ГОЛОСУВАТИ <b>↗</b></button>`:`<span class="hint">ЗАКРИТО</span>`}</div>`;
  }).join('')}</div>${tab==='results'?`<div class="total">Усього голосів <b>${total}</b></div>`:''}</article>`;
}
function render() {
  const totalVotes=Object.values(results).reduce((a,b)=>a+b,0);
  $('#app').innerHTML=`<header class="top"><a class="brand" href="#"><span class="brand-mark">B</span><span>BURSHTYN <b>AWARDS</b></span></a><nav><button data-tab="nominees" class="${tab==='nominees'?'on':''}">Номінації</button><button data-tab="results" class="${tab==='results'?'on':''}">Результати</button></nav><div class="account">${user?`<span class="user-email">${esc(user.email||'Учасник')}</span><button class="outline" id="logout">Вийти</button>`:`<button class="outline" id="login">Увійти</button>`}</div></header><main><section class="hero"><div class="eyebrow"><i></i> СЕЗОН НАГОРОД</div><h1>BURSHTYN<br><span>AWARDS</span></h1><p>Голосуй за своїх фаворитів. Вирішує спільнота.</p><div class="hero-actions"><button class="primary" data-scroll="categories">Переглянути номінації <b>↗</b></button><span class="live"><i></i> ОНЛАЙН-ГОЛОСУВАННЯ</span></div><div class="hero-orb"></div></section><section class="stats"><div><strong>${String(categories.length).padStart(2,'0')}</strong><span>НОМІНАЦІЙ</span></div><div><strong>${categories.reduce((n,c)=>n+c.nominees.length,0)}</strong><span>НОМІНАНТІВ</span></div><div><strong>${totalVotes}</strong><span>ГОЛОСІВ</span></div></section><section id="categories" class="content"><div class="section-head"><div><div class="eyebrow">BURSHTYN AWARDS / 2026</div><h2>${tab==='results'?'Результати':'Номінації'}</h2></div><span class="muted">${tab==='results'?'ПОТОЧНИЙ РЕЙТИНГ':'ОБИРАЙ СВОЇХ'}</span></div><div class="category-grid">${categories.map(card).join('')}</div></section><footer><span class="brand small"><span class="brand-mark">B</span>BURSHTYN AWARDS</span><span>ЗРОБЛЕНО ДЛЯ СПІЛЬНОТИ</span></footer></main><div id="modal-root"></div>`;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
  document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>$('#categories').scrollIntoView({behavior:'smooth'}));
  $('#login')?.addEventListener('click',authModal);
  $('#logout')?.addEventListener('click',async()=>{await db.auth.signOut();await refresh();});
  document.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>voteModal(Number(b.dataset.vote),Number(b.dataset.person)));
}
function modal(html) {
  $('#modal-root').innerHTML=`<div class="backdrop"><div class="modal"><button class="close" id="close">×</button>${html}</div></div>`;
  $('#close').onclick=()=>$('#modal-root').innerHTML='';
  $('.backdrop').onclick=e=>{if(e.target.classList.contains('backdrop'))$('#modal-root').innerHTML='';};
}
function authModal() {
  modal(`<div class="eyebrow">ОБЛІКОВИЙ ЗАПИС</div><h2>Увійти для голосування</h2><p class="muted">Введи email. Ми надішлемо лист із посиланням для входу.</p><label>Email<input id="email" type="email" placeholder="name@example.com"></label><button class="primary full" id="auth-submit">Надіслати посилання</button><p class="hint" id="auth-msg">Перевір пошту та відкрий посилання з листа.</p>`);
  $('#auth-submit').onclick=async()=>{
    const email=$('#email').value.trim(), msg=$('#auth-msg');
    if(!email){msg.textContent='Введи коректну email-адресу.';return;}
    const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin,shouldCreateUser:true}});
    msg.textContent=error?error.message:'Лист надіслано! Відкрий його, щоб увійти.';
  };
}
function voteModal(cid,pid) {
  const c=categories.find(x=>Number(x.id)===cid), p=c?.nominees.find(x=>Number(x.id)===pid);
  if(!user){authModal();return;}
  if(!c||!p)return;
  modal(`<div class="eyebrow">${esc(c.name)}</div><h2>Віддати голос?</h2><p>Твій голос за <b>${esc(p.name)}</b> буде зарахований у цій номінації.</p><button class="primary full" id="confirm-vote">Підтвердити голос</button><p class="hint" id="vote-msg">Один акаунт може проголосувати один раз у кожній номінації.</p>`);
  $('#confirm-vote').onclick=async()=>{
    const btn=$('#confirm-vote'), msg=$('#vote-msg');btn.disabled=true;msg.textContent='Зараховуємо голос…';
    const {error}=await db.rpc('cast_vote',{p_nomination_id:cid,p_nominee_id:pid});
    if(error){msg.textContent=error.message;btn.disabled=false;}
    else{msg.textContent='Голос зараховано!';await refresh();setTimeout(()=>$('#modal-root').innerHTML='',700);}
  };
}
db?.auth.onAuthStateChange(async()=>{await refresh();});
refresh();
