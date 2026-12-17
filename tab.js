'use strict';
const $ = id => document.getElementById(id);
const q = $('q'), box = $('box'), list = $('list');
const read = (key, fallback) => {
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}
};
const store = (key, value) => localStorage.setItem(key,JSON.stringify(value));
function node(tag, cls, text) {
  const item=document.createElement(tag);
  if(cls) item.className=cls;
  if(text!==undefined)item.textContent=text;
  return item;
}
function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  use.setAttribute('href','#'+name);
  svg.append(use);
  return svg;
}
function button(label,symbol,action,cls='round'){
  const b=node('button',cls);
  b.type='button';
  b.title=label;
  b.setAttribute('aria-label',label);
  if(symbol)b.append(icon(symbol));
  b.onclick=action;
  return b;
}
let toastTimer;
function notify(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent=msg;
  $('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3500);
}
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function theme(){
  const choice=read('theme','auto');
  document.documentElement.dataset.theme=choice==='auto'?(systemTheme.matches?'dark':'light'):choice;
  for(const btn of document.querySelectorAll('[data-theme]:is(button)')){
    btn.setAttribute('aria-pressed',String(btn.dataset.theme===choice));
    btn.onclick=()=>{store('theme',btn.dataset.theme);theme();};
  }
}
systemTheme.onchange=theme;
theme();

let ai=false, active=false, typed='', cursor=-1, rows=[], recents=[], suggestions=[];
let request, timer, version=0, historyVersion=0, loadingHistory=false, loadedAt=0;
function enabled(key){return read(key,false);}
async function digest(text){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalize(text)));
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
async function loadHistory(force=false){
  if(!force && (loadingHistory || Date.now()-loadedAt<3000))return;
  const v=++historyVersion;
  loadingHistory=false;
  if(!enabled('recent')){recents=[];render();if($('past').open)fillPast();return;}
  loadingHistory=true;
  try{
    const chunks=await Promise.all(['google.com/search','google.ru/search'].map(text =>
      chrome.history.search({text,startTime:Date.now()-90*86400000,maxResults:350})));
    const found=extract(chunks.flat());
    const excluded=read('hiddenQueries',{});
    let results=found;
    if(Object.keys(excluded).length){
      const ids=await Promise.all(found.map(x=>digest(x.text)));
      results=found.filter((x,i)=>!(excluded[ids[i]]>=x.time));
    }
    if(v!==historyVersion)return;
    recents=results;
    loadedAt=Date.now();
    if(active && cursor<0)render();
  } catch {
    if(v===historyVersion) {recents=[];notify('Нет доступа к истории Edge. Проверь разрешения расширения.');}
  } finally {
    if(v===historyVersion){
      loadingHistory=false;
      if($('past').open)fillPast();
    }
  }
}
async function hideQuery(text) {
  const id=await digest(text), hidden=read('hiddenQueries',{});
  hidden[id]=Date.now();
  store('hiddenQueries',hidden);
  recents=recents.filter(r=>normalize(r.text)!==normalize(text));
  cursor=-1;q.value=typed;render();q.focus();
}
function stopOnline() {
  version++;
  clearTimeout(timer);
  request?.abort();
  suggestions=[];
}
function complete(){
  stopOnline();
  if(!enabled('remote') || !canSuggest(typed))return;
  const v=version, text=typed.trim();
  timer=setTimeout(async()=>{
    request=new AbortController();
    try{
      const url=new URL('https://suggestqueries.google.com/complete/search');
      url.search=new URLSearchParams({client:'firefox',hl:'ru',oe:'utf-8',q:text});
      const res=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.any([request.signal,AbortSignal.timeout(3000)])});
      if(!res.ok)return;
      const data=await res.json();
      if(v!==version || !active || !Array.isArray(data[1]))return;
      suggestions=data[1].filter(s=>typeof s==='string' && s.length<=250).slice(0,10);
      if(cursor<0)render();
    } catch { /* Offline search still offers local history. */ }
  },180);
}
function visit(text, useAI=ai){
  const href=target(text,useAI);
  if(href){stopOnline();location.assign(href);}
}
function render(){
  document.body.classList.toggle('active',active);
  box.classList.toggle('ai',ai);
  q.placeholder=ai?'Задайте вопрос':'Google';
  q.setAttribute('aria-label',ai?'Спросите в режиме ИИ':'Google');
  $('mode').hidden=ai;
  $('exit').hidden=!ai;
  $('send').hidden=!ai||!q.value.trim();
  $('mic').hidden=ai ? !!q.value.trim() : active;
  $('lens').hidden=active||ai;
  $('aiHistory').hidden=!ai||!active;
  rows=active ? optionsFor(typed,ai,recents,suggestions):[];
  list.replaceChildren();
  list.hidden=!rows.length;
  q.setAttribute('aria-expanded',String(rows.length>0));
  q.removeAttribute('aria-activedescendant');
  rows.forEach(({text,type},i)=>{
    const row=node('div','option');
    row.id='item'+i;
    row.setAttribute('role','option');
    row.setAttribute('aria-selected','false');
    const label=node('span');
    label.dir='auto';
    if(typed && type==='search' && normalize(text).startsWith(normalize(typed)) && text.length>typed.length){
      label.append(text.slice(0,typed.length),node('b','',text.slice(typed.length)));
    }else label.textContent=text;
    if(!ai && i===0 && type!=='site')label.append(node('small','',' - Поиск Google'));
    row.append(icon(type==='history'?'clock':'mag'),label);
    row.onmousedown=e=>e.preventDefault();
    row.onclick=()=>visit(text);
    if(type==='history'){
      const hide=button('Скрыть из подсказок','cross',e=>{e.stopPropagation();hideQuery(text);});
      hide.tabIndex=-1;
      row.append(hide);
    }
    list.append(row);
  });
}
function openBox(){
  if(active)return;
  active=true;typed=q.value;cursor=-1;render();loadHistory();
}
function closeBox(){
  stopOnline();
  if(cursor>=0)q.value=typed;
  active=false;ai=false;cursor=-1;
  q.blur();render();
}
function setMode(on){
  ai=on;cursor=-1;typed=q.value;
  active=true;render();q.focus();loadHistory();
  q.setSelectionRange(q.value.length,q.value.length);
}
function update(){
  active=true;typed=q.value;cursor=-1;
  complete();render();
}
q.onfocus=openBox;
q.onclick=openBox;
q.oninput=e=>{if(!e.isComposing)update();};
q.oncompositionend=update;
box.onsubmit=e=>{e.preventDefault();visit(q.value);};
$('mode').onclick=()=>{
  const text=q.value.trim();
  if(text && rows[cursor]?.type!=='site'){
    visit(text,true);
    return;
  }
  q.value='';
  setMode(true);
};
$('exit').onclick=()=>setMode(false);
q.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter' && !(ai && e.shiftKey)){
    e.preventDefault();visit(q.value);return;
  }
  if(e.key==='Delete' && e.shiftKey && rows[cursor]?.type==='history'){
    e.preventDefault();hideQuery(rows[cursor].text);return;
  }
  if(!['ArrowDown','ArrowUp'].includes(e.key) || !rows.length)return;
  e.preventDefault();
  const next=cursor+(e.key==='ArrowDown'?1:-1);
  cursor=next<-1?rows.length-1:next>=rows.length?-1:next;
  q.value=rows[cursor]?.text ?? typed;
  [...list.children].forEach((el,i)=>el.setAttribute('aria-selected',String(cursor===i)));
  if(cursor>=0){
    q.setAttribute('aria-activedescendant','item'+cursor);
    list.children[cursor].scrollIntoView({block:'nearest'});
  }else q.removeAttribute('aria-activedescendant');
  if(ai){$('send').hidden=!q.value.trim();$('mic').hidden=!!q.value.trim();}
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape' || document.querySelector('dialog[open],:popover-open'))return;
  if(active){e.preventDefault();closeBox();}
});
document.addEventListener('pointerdown',e=>{
  if(active && !box.contains(e.target) && !e.target.closest('dialog, [popover]'))closeBox();
});
document.addEventListener('focusin',e=>{
  if(active && !box.contains(e.target) && !e.target.closest('dialog,[popover]'))closeBox();
});
function fillPast(){
  const past=$('previous'),seen=new Set();past.replaceChildren();
  for(const r of recents){
    if(!r.ai||seen.has(normalize(r.text)))continue;
    seen.add(normalize(r.text));
    const b=node('button','',r.text);
    b.onclick=()=>{$('past').close();q.value=r.text;setMode(true);};
    past.append(b);
  }
  if(!past.childElementCount)past.append(node('p','',loadingHistory?'Загружаем историю…':enabled('recent')?'В журнале Edge за последние 90 дней нет доступных запросов режима ИИ.':'История отключена в настройках вкладки.'));
}
$('aiHistory').onclick=()=>{
  fillPast();
  $('past').showModal();
};
$('lens').onclick=()=>location.assign('https://www.google.com/imghp?hl=ru');
$('attach').addEventListener('click',e=>{if(e.target.closest('a'))$('attach').hidePopover();});
let recognition;
$('mic').onclick=()=>{
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  $('voice').showModal();
  const message=$('voiceMsg');
  if(!Speech){message.textContent='Для голосового поиска открой Google и нажми на микрофон.';return;}
  message.textContent='Разреши использование микрофона и произнеси запрос.';
  try {
    const speech=recognition=new Speech();
    speech.lang='ru-RU';
    speech.onstart=()=>message.textContent='Говорите…';
    speech.onresult=e=>{
      if(!$('voice').open)return;
      const text=e.results[0][0].transcript;
      $('voice').close();
      q.value=text;
      q.focus();update();
    };
    speech.onerror=()=>message.textContent='Речь не распознана. Проверь доступ к микрофону или воспользуйся поиском на сайте Google.';
    speech.start();
  } catch {message.textContent='Голосовой ввод недоступен. Попробуй на сайте Google.';}
};
$('voice').onclose=()=>recognition?.abort();

function siteIcon(href,label,tag='span'){
  const fallback=node(tag,'',Array.from(label)[0]?.toUpperCase()||'•');
  if(!globalThis.chrome?.runtime?.getURL)return fallback;
  const img=node('img');img.alt='';img.loading='lazy';
  const src=new URL(chrome.runtime.getURL('/_favicon/'));
  src.searchParams.set('pageUrl',href);
  src.searchParams.set('size','32');
  img.onerror=()=>img.replaceWith(fallback);
  img.src=src.href;
  return img;
}
let loadedApps=false;
$('apps').addEventListener('beforetoggle',e=>{
  if(loadedApps||e.newState!=='open')return;
  loadedApps=true;
  const apps=[['Аккаунт','myaccount.google.com'],['Поиск','www.google.com'],['Карты','maps.google.com'],['YouTube','www.youtube.com'],['Gmail','mail.google.com'],['Диск','drive.google.com'],['Календарь','calendar.google.com'],['Переводчик','translate.google.com'],['Фото','photos.google.com'],['Документы','docs.google.com'],['Таблицы','sheets.google.com'],['Gemini','gemini.google.com']];
  for(const [name,host] of apps){
    const link=node('a');link.href='https://'+host+'/';
    const appIcon=icon('app-'+(host==='www.youtube.com'?'youtube':host.split('.')[0]));
    appIcon.setAttribute('viewBox','0 0 32 32');
    link.append(appIcon,node('span','',name));
    $('apps').append(link);
  }
});
let editing=-1,tileVersion=0;
function edit(index){
  editing=index;
  const entry=read('links',[])[index];
  $('editTitle').textContent=entry?'Изменить ярлык':'Новый ярлык';
  $('name').value=entry?.title??'';
  $('url').value=entry?.url??'';
  $('url').setCustomValidity('');
  $('remove').hidden=!entry;
  $('edit').showModal();$('name').focus();
}
$('url').oninput=()=>$('url').setCustomValidity('');
$('editForm').onsubmit=e=>{
  e.preventDefault();
  const url=urlForSite($('url').value);
  const links=read('links',[]);
  const problem=!url?'Введи адрес сайта, например google.com':links.some((l,i)=>i!==editing&&l.url===url)?'Такой ярлык уже есть':'';
  if(problem){$('url').setCustomValidity(problem);$('url').reportValidity();return;}
  const entry={url,title:$('name').value.trim()||new URL(url).hostname};
  if(editing<0)links.push(entry);else links[editing]=entry;
  store('links',links.slice(0,10));$('edit').close();tiles();
};
$('remove').onclick=()=>{
  const links=read('links',[]);links.splice(editing,1);
  store('links',links);$('edit').close();tiles();
};
async function tiles(){
  const v=++tileVersion, host=$('shortcuts'), choice=read('tiles','manual');
  host.replaceChildren();
  if(choice==='none')return;
  let links=read('links',[]),most=choice==='top';
  if(most){
    try{
      const skip=read('hiddenSites',[]);
      links=(await chrome.topSites.get()).filter(l=>/^https?:\/\//i.test(l.url)&&!skip.includes(l.url)).slice(0,10);
      if(!links.length)links=read('links',[]),most=false;
    } catch {most=false;notify('Частые сайты недоступны. Показаны твои ярлыки.');}
  }
  if(v!==tileVersion)return;
  links.forEach(({url,title},i)=>{
    const href=urlForSite(url);if(!href)return;
    const label=title||new URL(href).hostname;
    const tile=node('div','tile'),a=node('a'),bubble=node('div','bubble');
    a.href=href;a.title=label;
    bubble.append(siteIcon(href,label));a.append(bubble,node('span','',label));
    const more=most?button('Скрыть сайт','cross',()=>{store('hiddenSites',[...read('hiddenSites',[]),url]);tiles();}):button('Изменить ярлык','more',()=>edit(i));
    tile.append(a,more);host.append(tile);
  });
  if(!most && links.length<10){
    const tile=node('div','tile'),b=button('Новый ярлык',null,()=>edit(-1),'create');
    const bubble=node('div','bubble');bubble.append(icon('plus'));
    b.append(bubble,node('span','','Новый ярлык'));tile.append(b);host.append(tile);
  }
}
$('custom').onclick=()=>{
  for(const el of document.querySelectorAll('[name=tiles]')){
    el.checked=read('tiles','manual')===el.value;
    el.onchange=()=>{store('tiles',el.value);tiles();};
  }
  for(const id of ['recent','remote']){
    $(id).checked=enabled(id);
    $(id).onchange=()=>{
      store(id,$(id).checked);
      if(id==='remote')stopOnline();else loadHistory(true);
    };
  }
  $('unhide').hidden=!read('hiddenSites',[]).length;
  $('restore').hidden=!Object.keys(read('hiddenQueries',{})).length;
  $('settings').showModal();
};
$('unhide').onclick=()=>{localStorage.removeItem('hiddenSites');$('unhide').hidden=true;tiles();};
$('restore').onclick=()=>{localStorage.removeItem('hiddenQueries');$('restore').hidden=true;loadHistory(true);};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
for(const d of document.querySelectorAll('dialog'))d.onclick=e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
};
window.addEventListener('storage',e=>{
  if(e.key==='theme')theme();
  if(['links','tiles','hiddenSites'].includes(e.key))tiles();
  if(['recent','hiddenQueries'].includes(e.key))loadHistory(true);
  if(e.key==='remote'){stopOnline();render();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    historyVersion++;loadingHistory=false;loadedAt=0;
    stopOnline();recents=[];if(active)render();
  } else if(active)loadHistory(true);
});
window.addEventListener('pageshow',e=>{if(e.persisted){closeBox();tiles();}});
tiles();
requestIdleCallback(()=>{if(!document.hidden && enabled('recent'))loadHistory();},{timeout:500});
