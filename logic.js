'use strict';
const normalize = text => text.trim().toLocaleLowerCase('ru').replace(/\s+/g,' ');
function urlForSite(raw) {
  let s = raw.trim();
  if (!s || /\s/.test(s) || /^[^/:]+:(?!\/\/|\d+(?:\/|$))/i.test(s)) return null;
  try {
    let explicit = /^https?:\/\//i.test(s);
    let u = new URL(explicit ? s : 'https://' + s);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    if (!explicit && !/^(?:localhost|(?:[\w-]+\.)+[a-z]{2,}|(?:[\w-]+\.)+xn--[\w-]+|\d+\.\d+\.\d+\.\d+|\[[\da-f:]+\])$/i.test(u.hostname)) return null;
    return u.href;
  } catch { return null; }
}
function target(query, ai) {
  const q = query.trim();
  if (!q) return ai ? 'https://www.google.com/aimode?hl=ru' : null;
  const site = !ai && urlForSite(q);
  if (site) return site;
  const u = new URL('https://www.google.com/search');
  if (ai) u.searchParams.set('udm','50');
  u.searchParams.set('q',q);
  return u.href;
}
function extract(items) {
  const entries = [];
  for (const item of items) {
    try {
      const u = new URL(item.url);
      if (!/^(www\.)?google\.(com|ru)$/.test(u.hostname) || u.pathname !== '/search') continue;
      const text = u.searchParams.get('q')?.trim();
      if (text && text.length <= 4000) entries.push({text,ai:u.searchParams.get('udm')==='50',time:item.lastVisitTime||0});
    } catch {}
  }
  return entries.sort((a,b)=>b.time-a.time);
}
function optionsFor(query, ai, history, online) {
  const pattern = normalize(query), seen = new Set(), options = [];
  const insert = (text,type) => {
    const k = normalize(text);
    if(k && !seen.has(k)){seen.add(k);options.push({text,type});}
  };
  if(pattern) insert(query.trim(),urlForSite(query)&&!ai?'site':'search');
  for(const entry of history){
    if(entry.ai === ai && normalize(entry.text).includes(pattern)) insert(entry.text,'history');
    if(pattern && options.length>=4) break;
  }
  if(pattern) for(const suggestion of online) insert(suggestion,'search');
  return options.slice(0,ai ? 5 : 8);
}
function canSuggest(raw) {
  const q = raw.trim();
  return q.length>0 && q.length<=160 && !urlForSite(q) && !/@|:\/\/|[\\/\n]|^[\w.-]+[:?]|^[\w-]{25,}$/.test(q);
}
if(typeof module!=='undefined') module.exports={urlForSite,target,extract,optionsFor,canSuggest};
