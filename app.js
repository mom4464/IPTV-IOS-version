'use strict';
const AR={Favorites:'المفضلة',Movies:'الأفلام',Series:'المسلسلات','Live TV':'البث المباشر',Search:'بحث',Settings:'الإعدادات',Help:'المساعدة',Login:'دخول','Server URL':'رابط الخادم',Username:'اسم المستخدم',Password:'كلمة المرور','M3U link':'رابط M3U','Load link':'تحميل الرابط','Or choose a downloaded M3U file':'أو اختر ملف M3U منزّلاً','Loading…':'جارٍ التحميل…','Could not load. See Help.':'تعذر التحميل. راجع المساعدة.',All:'الكل','Server order':'ترتيب الخادم','Top rated':'الأعلى تقييماً','Recently added':'المضاف حديثاً','Name A-Z':'الاسم أ-ي',More:'المزيد','Nothing here yet':'لا يوجد شيء بعد',Close:'إغلاق',Play:'تشغيل','Open in VLC':'فتح في VLC','This stream only plays in VLC.':'هذا البث يعمل في VLC فقط.','Add favorite':'أضف للمفضلة','Remove favorite':'إزالة من المفضلة',Season:'الموسم',Previous:'السابق',Next:'التالي',Language:'اللغة','Gist token (gist scope only)':'رمز Gist (صلاحية gist فقط)','Save token':'حفظ الرمز','Export backup':'تصدير نسخة','Import backup':'استيراد نسخة','Log out':'تسجيل الخروج',Saved:'تم الحفظ',Player:'المشغل','Built-in player':'المشغل المدمج','VLC (outside app)':'VLC (تطبيق خارجي)','Cannot play here. Try VLC.':'تعذر التشغيل هنا. جرّب VLC.',Trailer:'الإعلان',Director:'المخرج',Creator:'المؤلف',Back:'رجوع',Biography:'السيرة الذاتية','On your server':'المتوفر على خادمك','Not on your server':'غير متوفر على خادمك','TMDB top rated':'الأعلى في TMDB','TMDB popular':'الأكثر شعبية','TMDB box office':'شباك التذاكر','TMDB API key':'مفتاح TMDB','Save key':'حفظ المفتاح','TMDB did not load. Check the key.':'تعذر تحميل TMDB. تحقق من المفتاح.','Add a TMDB key in Settings for cast and director.':'أضف مفتاح TMDB في الإعدادات لعرض الممثلين والمخرج.','Not saved online':'لم يُحفظ على الإنترنت','Cloud data is newer. OK loads it onto this phone.':'بيانات السحابة أحدث. موافق لتحميلها إلى الهاتف.','Replace the newer cloud data with this phone’s data?':'هل تستبدل بيانات السحابة الأحدث ببيانات هذا الهاتف؟'};
const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let lang=get('lang','en'),login=get('login',null),data=get('data',{fav:[],seen:[]}),tab='f',cache={};
const t=s=>lang=='ar'?AR[s]||s:s;
function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(x=>x!=null&&x!==false));return e}
const btn=(s,f,c)=>el('button',{type:'button',className:c||'',onclick:f},t(s));
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7).toString(36);
const src=()=>login?hash((login.server||login.url||'file')+(login.user||'')):'';
function db(mode,val){return new Promise((ok,no)=>{const r=indexedDB.open('motv',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onerror=()=>no(r.error);r.onsuccess=()=>{const s=r.result.transaction('s',mode).objectStore('s'),q=mode=='readonly'?s.get('m3u'):s.put(val,'m3u');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}})}
function parse(text){const out={l:[],m:[],s:[],eps:{}},shows={};let info='';
for(let line of text.split(/\r?\n/)){line=line.trim();if(line.startsWith('#EXTINF')){info=line;continue}if(!info||!line||line[0]=='#')continue;
const q=info.lastIndexOf('",'),n=info.slice(q>=0?q+2:info.indexOf(',')+1).trim(),i=(info.match(/tvg-logo="(.*?)"/)||[])[1]||'',c=(info.match(/group-title="(.*?)"/)||[])[1]||'Other';
const video=/\/(movie|series)\/|\.(mp4|mkv|avi)$/i.test(line),m=video&&n.match(/^(.*?)[\s._-]*s(\d{1,2})\s*e(\d{1,3})/i);
if(m){const show=m[1]||n;if(!shows[show]){shows[show]=1;out.s.push({k:'s',id:show,n:show,i,c});out.eps[show]=[]}out.eps[show].push({id:line,s:+m[2],e:+m[3],title:n,url:line})}
else{const k=video?'m':'l';out[k].push({k,id:line,n,i,c})}info=''}
return out}
async function api(extra,l=login){const r=await fetch(`${l.server}/player_api.php?username=${encodeURIComponent(l.user)}&password=${encodeURIComponent(l.pass)}${extra}`);if(!r.ok)throw 0;return r.json()}
const ACT={l:'live_streams',m:'vod_streams',s:'series'},CAT={l:'live',m:'vod',s:'series'};
async function list(k){if(cache[k])return cache[k];
if(login.type!='x'){const p=await db('readonly');if(!p)throw 0;for(const x of 'lms')cache[x]={items:p[x],cats:[...new Set(p[x].map(o=>o.c))].map(c=>[c,c])};cache.eps=p.eps;return cache[k]}
const [items,cats]=await Promise.all([api('&action=get_'+ACT[k]),api(`&action=get_${CAT[k]}_categories`)]);
return cache[k]={cats:cats.map(c=>[String(c.category_id),c.category_name]),items:items.map(o=>({k,id:String(o.series_id??o.stream_id),n:o.name||'',i:o.stream_icon||o.cover||'',c:String(o.category_id),x:o.container_extension,a:+(o.added||o.last_modified||0),r:+o.rating||0}))}}
function url(k,id,x){if(login.type!='x')return id;const u=encodeURIComponent;return `${login.server}/${{l:'live',m:'movie',s:'series'}[k]}/${u(login.user)}/${u(login.pass)}/${id}.${k=='l'?'m3u8':x||'mp4'}`}
const IMG='https://image.tmdb.org/t/p/';
async function tm(path,q={}){const r=await fetch('https://api.themoviedb.org/3/'+path+'?'+new URLSearchParams({api_key:get('tmdb',''),language:lang=='ar'?'ar':'en-US',...q}));if(!r.ok)throw 0;return r.json()}
const title=s=>s.replace(/^\s*[A-Z]{2,3}\s*[-|]\s*/,'').replace(/\[.*?\]|\(.*?\)|\|.*?\||\b(4k|uhd|fhd|hd|sd|hevc|x26[45]|h265|2160p|1080p|720p|multi|dubbed|bluray|web-?dl)\b/gi,' ').replace(/^[\s\-_.]+|[\s\-_.]+$/g,'').replace(/(?<=.)\b(19|20)\d\d$/,'').replace(/[\s\-_.]+$/,'');
const norm=s=>title(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),yr=s=>+(s.match(/(19|20)\d\d/g)||[]).pop()||0,near=(a,b)=>!a||!b||Math.abs(a-b)<=1;
async function ranked(items,mode,k){const tv=k=='s',path=mode==6?'discover/movie':(tv?'tv':'movie')+(mode==4?'/top_rated':'/popular');
const pages=await Promise.all([...Array(10)].map((_,i)=>tm(path,{page:i+1,language:'en-US',...(mode==6?{sort_by:'revenue.desc'}:{})}))),map=new Map();
pages.flatMap(x=>x.results).forEach((x,rank)=>{for(const n of [x.title||x.name,x.original_title||x.original_name]){const key=norm(n||'');if(key&&!map.has(key))map.set(key,[rank,yr(x.release_date||x.first_air_date||'')])}});
const score=o=>{const h=map.get(norm(o.n));return h&&near(yr(o.n),h[1])?h[0]:1e9};return items.map(o=>[score(o),o]).sort((a,b)=>a[0]-b[0]).map(a=>a[1])}
async function extras(o,hint,box,plot,again){const type=o.k=='s'?'tv':'movie';let id=+hint;
if(!id){const y=yr(o.n),q={query:title(o.n),language:'en-US'};if(y)q[type=='tv'?'first_air_date_year':'year']=y;id=(await tm('search/'+type,q)).results[0]?.id}
if(!id)return;const m=await tm(type+'/'+id,{append_to_response:'credits,videos',include_video_language:'en,ar'});
if(m.overview)plot.textContent=m.overview;
const people=[...(m.credits?.crew||[]).filter(c=>c.job=='Director').map(c=>({...c,role:'Director'})),...(m.created_by||[]).map(c=>({...c,role:'Creator'})),...(m.credits?.cast||[]).slice(0,15)];
const tr=m.videos?.results.find(v=>v.site=='YouTube'&&v.type=='Trailer');
box.replaceChildren(...[m.backdrop_path&&el('img',{className:'wide',src:IMG+'w780'+m.backdrop_path,alt:''}),el('p',{},[(m.release_date||m.first_air_date||'').slice(0,4),m.vote_average&&'★ '+m.vote_average.toFixed(1),(m.genres||[]).map(g=>g.name).join(', ')].filter(Boolean).join(' • ')),
tr&&el('a',{className:'btn',target:'_blank',href:'https://www.youtube.com/watch?v='+tr.key},t('Trailer')),
el('div',{className:'people'},...people.map(c=>el('button',{onclick:()=>person(c.id,again)},c.profile_path?el('img',{src:IMG+'w185'+c.profile_path,alt:''}):el('div',{className:'ph'}),el('b',{},c.name),el('small',{},c.role?t(c.role):c.character||''))))].filter(Boolean));
return id}
async function person(id,again){const body=el('div',{},t('Loading…'));show(btn('Back',again),body);
try{const p=await tm('person/'+id,{language:'en-US',append_to_response:'combined_credits'});let bio=p.biography;if(lang=='ar')bio=(await tm('person/'+id)).biography||bio;
const lists=await Promise.all(['m','s'].map(list)),mine=new Map();lists.flatMap(l=>l.items).forEach(o=>{const key=o.k+norm(o.n);mine.set(key,[...(mine.get(key)||[]),o])});
const seen=new Set(),works=[...p.combined_credits.crew.filter(c=>c.job=='Director'||c.job=='Creator'),...p.combined_credits.cast].filter(c=>!seen.has(c.media_type+c.id)&&seen.add(c.media_type+c.id)).sort((a,b)=>b.popularity-a.popularity).map(c=>{const k=c.media_type=='tv'?'s':'m',y=yr(c.release_date||c.first_air_date||'');const found=[c.title||c.name,c.original_title||c.original_name].flatMap(n=>n&&norm(n)?mine.get(k+norm(n))||[]:[]).find(o=>near(yr(o.n),y));return {c,found,y}}).sort((a,b)=>!a.found-!b.found);
body.replaceChildren(el('h2',{},p.name),el('p',{},[p.birthday,p.place_of_birth].filter(Boolean).join(' • ')),el('details',{},el('summary',{},t('Biography')),el('p',{dir:'auto'},bio||'')),el('h3',{},t('On your server')+': '+works.filter(w=>w.found).length),
el('div',{className:'grid'},...works.map(({c,found,y})=>el('button',{className:'tile'+(found?'':' seen'),onclick:()=>found?open(found,[found]):alert(t('Not on your server'))},c.poster_path?el('img',{src:IMG+'w185'+c.poster_path,loading:'lazy',alt:''}):el('div',{className:'ph'}),el('span',{dir:'auto'},(found?'✓ ':'✗ ')+(c.title||c.name)+' '+(y||''))))))}
catch{body.textContent=t('Could not load. See Help.')}}
function player(link){const box=el('div'),vlc=el('a',{className:'btn',href:'vlc-x-callback://x-callback-url/stream?url='+encodeURIComponent(link)},t('Open in VLC'));
if(get('player','in')=='vlc'){box.append(vlc);return box}
const msg=el('p');if(link.startsWith('https:')&&!/\.(mkv|avi|ts)(\?|$)/i.test(link)){const src=link+(login.type=='x'?'?app=1':'');box.append(el('video',{src,controls:true,playsInline:true,autoplay:true,onerror:()=>msg.textContent=t('Cannot play here. Try VLC.')}))}else msg.textContent=t('Cannot play here. Try VLC.');
box.append(msg,vlc);return box}
const same=(a,b)=>a.k==b.k&&a.id==b.id&&a.src==src();
function show(...kids){const d=$('#sheet');d.replaceChildren(btn('Close',()=>d.close()),...kids.filter(Boolean));if(!d.open)d.showModal();d.scrollTop=0}
$('#sheet').onclose=()=>{$('#sheet').replaceChildren();if(tab=='f')render()};
async function open(o,all){
const fav=btn(data.fav.some(f=>same(f,o))?'Remove favorite':'Add favorite',()=>{const had=data.fav.some(f=>same(f,o));data.fav=had?data.fav.filter(f=>!same(f,o)):[...data.fav,{...o,src:src()}];changed();fav.textContent=t(had?'Add favorite':'Remove favorite')});
const head=el('h2',{dir:'auto'},o.n),body=el('div'),more=el('div'),plot=el('p',{dir:'auto'});show(head,fav,body);
const tmdb=hint=>get('tmdb','')?extras(o,hint,more,plot,()=>open(o,all)).catch(()=>{more.textContent=t('TMDB did not load. Check the key.')}):(more.textContent=t('Add a TMDB key in Settings for cast and director.'),Promise.resolve());
try{if(o.k=='l'){const i=all.findIndex(x=>x.id==o.id),go=d=>open(all[(i+d+all.length)%all.length],all);body.append(player(url('l',o.id)),el('div',{className:'row'},btn('Previous',()=>go(-1)),btn('Next',()=>go(1))))}
else if(o.k=='m'){const slot=el('div');body.append(btn('Play',()=>slot.replaceChildren(player(url('m',o.id,o.x))),'go'),slot);let d={};if(login.type=='x')d=await api('&action=get_vod_info&vod_id='+o.id);plot.textContent=d.info?.plot||d.info?.description||'';body.append(plot,more);tmdb(d.info?.tmdb_id)}
else{let eps,hint,tid;if(login.type=='x'){const d=await api('&action=get_series_info&series_id='+o.id);plot.textContent=d.info?.plot||'';hint=d.info?.tmdb_id||d.info?.tmdb;eps=Object.values(d.episodes||{}).flat().map(e=>({id:String(e.id),s:+e.season,e:+e.episode_num,title:e.title,url:url('s',e.id,e.container_extension)}))}else{await list('s');eps=cache.eps[o.id]||[]}
const slot=el('div'),rows=el('div'),sel=el('select');[...new Set(eps.map(e=>e.s))].sort((a,b)=>a-b).forEach(s=>sel.append(el('option',{value:s},t('Season')+' '+s)));
const draw=()=>rows.replaceChildren(...eps.filter(e=>e.s==sel.value).map(e=>{const key=src()+':'+hash(e.id),b=el('button',{className:'ep'+(data.seen.includes(key)?' seen':''),dir:'auto',onclick:()=>{if(!data.seen.includes(key)){data.seen.push(key);changed()}b.classList.add('seen');slot.replaceChildren(player(e.url));slot.scrollIntoView()}},`${e.e}. ${e.title}`);b.dataset.e=e.e;return b}));
const stills=async()=>{const n=sel.value;if(!tid)return;const r=await tm(`tv/${tid}/season/${n}`);if(sel.value!=n)return;for(const x of r.episodes){const b=rows.querySelector(`[data-e="${x.episode_number}"]`);if(b&&x.still_path&&!b.querySelector('img'))b.prepend(el('img',{src:IMG+'w300'+x.still_path,alt:''}))}};
sel.onchange=()=>{draw();stills().catch(()=>{})};body.append(plot,more,slot,sel,rows);draw();tmdb(hint).then(id=>{tid=id;return stills()}).catch(()=>{})}}catch{body.append(el('p',{},t('Could not load. See Help.')))}}
function grid(items){const g=el('div',{className:'grid'}),wrap=el('div',{},g);let n=0;const more=btn('More',()=>add());
function add(){items.slice(n,n+=60).forEach(o=>g.append(el('button',{className:'tile'+(o.k=='l'?' l':''),onclick:()=>open(o,items)},/^https:/.test(o.i)?el('img',{src:o.i,loading:'lazy',alt:''}):el('div',{className:'ph'}),el('span',{dir:'auto'},o.n+(o.r?' ★'+o.r:'')))));more.hidden=n>=items.length}
add();wrap.append(more);if(!items.length)wrap.prepend(el('p',{},t('Nothing here yet')));return wrap}
async function browse(k,box){const {items,cats}=await list(k);const c=el('select'),s=el('select'),out=el('div');c.append(el('option',{value:''},t('All')),...cats.map(x=>el('option',{value:x[0]},x[1])));
['Server order','Top rated','Recently added','Name A-Z',...(k=='l'?[]:['TMDB top rated','TMDB popular']),...(k=='m'?['TMDB box office']:[])].forEach((x,i)=>s.append(el('option',{value:i},t(x))));
let turn=0;c.onchange=s.onchange=async()=>{const mine=++turn;let r=items.filter(o=>!c.value||o.c==c.value);const f=[null,(a,b)=>b.r-a.r,(a,b)=>b.a-a.a,(a,b)=>a.n.localeCompare(b.n)][s.value];if(f)r=[...r].sort(f);
if(s.value>=4){if(!get('tmdb',''))alert(t('Add a TMDB key in Settings for cast and director.'));else{out.textContent=t('Loading…');try{r=await ranked(r,+s.value,k)}catch{alert(t('TMDB did not load. Check the key.'))}}}
if(mine!=turn)return;out.replaceChildren(grid(r))};
box.replaceChildren(el('div',{className:'row'},c,s),out);c.onchange()}
const plain=s=>s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
function loginView(){const f=(p,type='text')=>el('input',{placeholder:t(p),type,dir:'ltr',autocapitalize:'off'}),s=f('Server URL'),u=f('Username'),p=f('Password','password'),m=f('M3U link'),msg=el('p');
const done=l=>{login=l;cache={};set('login',l);tab='m';render()},fail=()=>msg.textContent=t('Could not load. See Help.');
const save=async text=>{const r=parse(text);if(!(r.l.length+r.m.length+r.s.length))throw 0;await db('readwrite',r)};
const x=async(server,user,pass)=>{msg.textContent=t('Loading…');try{if(!/^https?:/.test(server))server='http://'+server;const l={type:'x',server:server.replace(/\/+$/,''),user,pass};const r=await api('',l);if(r.user_info?.auth!=1)throw 0;done(l)}catch{fail()}};
const file=el('input',{type:'file',onchange:async()=>{msg.textContent=t('Loading…');try{await save(await file.files[0].text());done({type:'file'})}catch{fail()}}});
return [s,u,p,btn('Login',()=>x(s.value.trim(),u.value.trim(),p.value.trim()),'go'),m,btn('Load link',async()=>{const link=m.value.trim();try{const q=new URL(link);if(q.searchParams.get('username'))return x(q.origin,q.searchParams.get('username'),q.searchParams.get('password'));msg.textContent=t('Loading…');await save(await(await fetch(link)).text());done({type:'m3u',url:link})}catch{fail()}},'go'),el('p',{},t('Or choose a downloaded M3U file')),file,msg]}
const HELP={en:['TMDB: sign up free at themoviedb.org → Settings → API, copy the API Key (not the long Read Access Token) into Mo&So TV Settings.','Upload all files to a public GitHub repo, then Settings → Pages → Deploy from a branch → main → / (root).','Open https://USERNAME.github.io/REPO/ in Safari, tap Share → Add to Home Screen. Log in inside the Home Screen app.','Install VLC (free) from the App Store to play MKV, TS and http streams.','If login fails: your server is probably http only or blocks web apps. In Safari open SERVER/get.php?username=NAME&password=PASS&type=m3u_plus, save the file, then choose it on the login screen.','Online backup of favorites and watched marks: GitHub → Settings → Developer settings → Personal access tokens (classic) → tick only gist → copy it into Mo&So TV Settings. Anyone with a secret Gist’s link can read it. Favorites from M3U logins are not uploaded.','Export a backup before updates. Deleting the Home Screen icon can erase everything.'],
ar:['TMDB: سجّل مجاناً في themoviedb.org ثم Settings ← API وانسخ API Key (وليس الرمز الطويل) إلى إعدادات Mo&So TV.','ارفع كل الملفات إلى مستودع عام في GitHub، ثم Settings ← Pages ← Deploy from a branch ← main ← / (root).','افتح https://USERNAME.github.io/REPO/ في Safari، ثم اضغط مشاركة ← إضافة إلى الشاشة الرئيسية. سجّل الدخول من داخل التطبيق.','ثبّت VLC (مجاني) من App Store لتشغيل MKV وTS وروابط http.','إذا فشل الدخول: غالباً خادمك يعمل بـ http فقط أو يمنع تطبيقات الويب. افتح في Safari الرابط SERVER/get.php?username=NAME&password=PASS&type=m3u_plus واحفظ الملف ثم اختره في شاشة الدخول.','لحفظ المفضلة وعلامات المشاهدة على الإنترنت: GitHub ← Settings ← Developer settings ← Personal access tokens (classic) ← اختر gist فقط ← الصق الرمز في إعدادات Mo&So TV. أي شخص لديه رابط Gist السري يستطيع قراءته. مفضلة M3U لا تُرفع.','صدّر نسخة احتياطية قبل التحديث. حذف أيقونة التطبيق قد يمسح كل البيانات.']};
function settings(){const l=el('select',{onchange:()=>{lang=l.value;set('lang',lang);render()}},el('option',{value:'en'},'English'),el('option',{value:'ar'},'العربية'));l.value=lang;
const tk=el('input',{type:'password',dir:'ltr',value:get('token','')});
const key=el('input',{type:'password',dir:'ltr',value:get('tmdb','')});
const pl=el('select',{onchange:()=>set('player',pl.value)},el('option',{value:'in'},t('Built-in player')),el('option',{value:'vlc'},t('VLC (outside app)')));pl.value=get('player','in');
const imp=el('input',{type:'file',accept:'.json',onchange:async()=>{try{const j=JSON.parse(await imp.files[0].text());if(!Array.isArray(j.fav)||!Array.isArray(j.seen))throw 0;data={fav:j.fav,seen:j.seen};changed();alert(t('Saved'))}catch{alert(t('Could not load. See Help.'))}}});
return [el('p',{},t('Language')),l,el('p',{},t('Player')),pl,el('p',{},t('TMDB API key')),key,btn('Save key',()=>{set('tmdb',key.value.trim());alert(t('Saved'))},'go'),el('p',{},t('Gist token (gist scope only)')),tk,btn('Save token',()=>{set('token',tk.value.trim());set('gist','');set('base',0);set('dirty',!!(data.fav.length+data.seen.length));sync()},'go'),
btn('Export backup',()=>{const f=new File([JSON.stringify(data)],'motv-backup.json',{type:'application/json'});if(navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else el('a',{href:URL.createObjectURL(f),download:f.name}).click()}),el('p',{},t('Import backup')),imp,btn('Log out',()=>{login=null;cache={};set('login',null);render()})]}
async function render(){document.documentElement.lang=lang;document.documentElement.dir=lang=='ar'?'rtl':'ltr';
$('#nav').replaceChildren(...[['f','★','Favorites'],['m','🎬','Movies'],['s','📺','Series'],['l','📡','Live TV'],['q','🔍','Search'],['c','⚙','Settings'],['h','?','Help']].map(([k,i,n])=>el('button',{className:tab==k?'on':'',onclick:()=>{tab=k;render()}},el('i',{},i),t(n))));
const box=el('div');$('#main').replaceChildren(box);
if(tab=='h')return box.append(...HELP[lang].map(x=>el('p',{},x)));
if(tab=='c')return box.append(...settings());
if(!login)return box.append(...loginView());
if(tab=='f'){const f=data.fav.filter(o=>o.src==src());return box.append(grid(f.filter(o=>o.k!='l')),el('h3',{},t('Live TV')),grid(f.filter(o=>o.k=='l')))}
if(tab=='q'){const i=el('input',{type:'search',placeholder:t('Search')}),out=el('div');i.onchange=async()=>{const q=plain(i.value.trim());if(!q)return;out.textContent=t('Loading…');try{const all=await Promise.all(['m','s','l'].map(list));out.replaceChildren(grid(all.flatMap(a=>a.items).filter(o=>plain(o.n).includes(q))))}catch{out.textContent=t('Could not load. See Help.')}};return box.append(i,out)}
box.textContent=t('Loading…');try{await browse(tab,box)}catch{box.textContent=t('Could not load. See Help.')}}
function changed(){set('data',data);set('dirty',true);sync()}
let chain=Promise.resolve();
const sync=()=>chain=chain.then(run).catch(()=>$('#status').textContent=t('Not saved online'));
async function run(){const token=get('token','');if(!token)return;
const gh=async(p,o={})=>{const r=await fetch('https://api.github.com/gists'+p,{...o,cache:'no-store',headers:{Authorization:'Bearer '+token}});if(!r.ok)throw 0;return r.json()};
let id=get('gist','');if(!id){id=(await gh('?per_page=100')).find(g=>g.files['motv.json'])?.id||'';set('gist',id)}
let cloud=null;if(id){const f=(await gh('/'+id)).files['motv.json'];cloud=JSON.parse(f.truncated?await(await fetch(f.raw_url)).text():f.content)}
if(cloud&&cloud.time>get('base',0)){if(!get('dirty',false)||confirm(t('Cloud data is newer. OK loads it onto this phone.'))){data={fav:[...cloud.fav,...data.fav.filter(o=>/^https?:/.test(o.id))],seen:cloud.seen};set('data',data);set('base',cloud.time);set('dirty',false);$('#status').textContent=t('Saved');if(tab=='f')render();return}
if(!confirm(t('Replace the newer cloud data with this phone’s data?')))throw 0}
if(id&&!get('dirty',false))return;
const time=Date.now(),sent=JSON.stringify(data);
const safe=data.fav.filter(o=>!/^https?:/.test(o.id)&&!o.id.includes('://')).map(({i,...o})=>o);
const body=JSON.stringify({public:false,files:{'motv.json':{content:JSON.stringify({time,fav:safe,seen:data.seen})}}});
const g=await gh(id?'/'+id:'',{method:id?'PATCH':'POST',body});set('gist',g.id);set('base',time);if(JSON.stringify(data)==sent)set('dirty',false);$('#status').textContent=t('Saved')}
addEventListener('online',sync);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
render();sync();
