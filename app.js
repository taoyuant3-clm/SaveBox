{
const $=i=>document.getElementById(i);
const G=[['#c0392b','#e67e22'],['#2c3e50','#4ca1af'],['#1e3c72','#2a82d8'],['#134e5e','#5e9e6b'],['#5b247a','#1b9fbf'],['#da4453','#89216b'],['#e65100','#f9a825'],['#8e2de2','#4a00e0'],['#11998e','#2bb673'],['#fc466b','#3f5efb'],['#0f2027','#2c5364'],['#b24592','#f15f79']];
const UNCAT='未分類',DEF=['老香港','建築類','帷幕','屋頂','知識庫','美女','優惠','購物'];
let ready=false,cats=null,catsAt=0,items=new Map(),busy=false;
let view={cat:null,trash:false,q:'',plat:'',sort:'new',list:false},lim=60,picking=false,picked=new Set();
try{const s=JSON.parse(localStorage.sb||'{}');view.list=!!s.list;if(s.sort)view.sort=s.sort;if(s.shut)$('app').classList.add('shut')}catch{}
const keep=()=>{try{localStorage.sb=JSON.stringify({list:view.list,sort:view.sort,shut:$('app').classList.contains('shut'),last:lastCat})}catch{}};
let lastCat='';try{lastCat=JSON.parse(localStorage.sb||'{}').last||''}catch{}

/* ---------- helpers ---------- */
function h(tag,p,...kids){const e=document.createElement(tag);for(const k in p||{}){if(k==='on')for(const x in p.on)e.addEventListener(x,p.on[x]);else if(k in e&&k!=='style')e[k]=p[k];else if(p[k]!=null)e.setAttribute(k,p[k])}for(const c of kids.flat())if(c!=null)e.append(c);return e}
const live=()=>[...items.values()].filter(i=>!i.deleted);
function catList(){const base=cats||DEF,out=[...base],seen=new Set(out);for(const i of live())if(!seen.has(i.category)){seen.add(i.category);out.push(i.category)}return out}
const grad=(c,dir='90deg')=>{const n=catList().indexOf(c),g=c==null?['#434343','#1f6f78']:G[(n<0?0:n)%12];return `linear-gradient(${dir},${g[0]},${g[1]})`};
const safe=u=>/^https?:\/\//i.test(u||'')?u:null;
function urlOf(t){const m=(t||'').match(/https?:\/\/[^\s<>"'，。」）]+/);return m?m[0].replace(/[.,)!?]+$/,''):null}
function domain(u){try{return new URL(u).hostname.replace(/^(www|m)\./,'')}catch{return ''}}
function platform(u){const d=domain(u);if(!d)return '';for(const [r,n] of [[/tiktok|douyin/,'TikTok'],[/facebook|^fb\.(watch|com)$/,'Facebook'],[/instagram/,'Instagram'],[/threads/,'Threads'],[/youtube|^youtu\.be$/,'YouTube'],[/xiaohongshu|xhslink/,'小紅書'],[/^x\.com$|twitter/,'X'],[/bilibili|^b23\.tv$/,'Bilibili']])if(r.test(d))return n;return d}
const srcName=i=>i.url?platform(i.url):({image:'圖片',video:'影片',text:'文字'}[i.type]||'檔案');
const titleOf=i=>i.title||(i.text&&i.text!==i.url?i.text:'')||i.url||srcName(i);
const pad=n=>String(n).padStart(2,'0');
const day=t=>{const d=new Date(t);return `${d.getFullYear()}/${pad(d.getMonth()+1)}/${pad(d.getDate())}`};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const retry=f=>f();
const why=e=>e?.name==='QuotaExceededError'?'這台電腦的瀏覽器空間不足。':({too_large:'單一檔案不能超過 50 MB。',unsupported_type:'不支援這種檔案格式。'}[e?.code]||'未能完成，請再試一次。'+(e?.message?`（${e.message}）`:''));
let undo,tt;function toast(m,u){$('tM').textContent=m;undo=u;$('tU').hidden=!u;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,u?8000:4000)}
$('tU').onclick=()=>{$('toast').hidden=true;undo&&undo()};
function note(m){$('note').textContent=m||'';$('note').hidden=!m}
async function pool(list,n,f){let k=0;await Promise.all(Array.from({length:n},async()=>{while(k<list.length){const i=k++;await f(list[i],i)}}))}
const script=s=>new Promise((ok,no)=>{const e=h('script',{src:s});e.onload=ok;e.onerror=()=>no(new Error('元件載入失敗：'+s));document.head.append(e)});
let SQL;async function libs(){if(!window.JSZip)await script('vendor/jszip.min.js');if(!SQL){if(!window.initSqlJs)await script('vendor/sql-asm.js');SQL=await window.initSqlJs()}}
const later=t=>Math.max(Date.now(),(t||0)+1);
async function put(i){items.set(i.id,i);await idb('items',s=>s.put(i));draw2();soon()}
const set=(id,d)=>put({...d,id,updated_at:later(items.get(id)?.updated_at)});
const upd=(id,d)=>put({...items.get(id),...d,updated_at:later(items.get(id).updated_at)});
async function saveCats(l){cats=l;catsAt=later(catsAt);await idb('kv',s=>{s.put(cats,'cats');s.put(catsAt,'catsAt')});draw2();soon()}
function ask(title,text,val,yes='確定'){return new Promise(ok=>{$('aH').textContent=title;$('aP').textContent=text||'';$('aP').hidden=!text;$('aI').hidden=val==null;$('aI').value=val||'';$('aY').textContent=yes;const d=$('dA');let r=null;$('fA').onsubmit=e=>{e.preventDefault();r=val==null?true:$('aI').value.trim();d.close()};$('aN').onclick=()=>d.close();d.onclose=()=>ok(r);d.showModal()})}

/* ---------- drawing ---------- */
function shown(){const q=view.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 let l=[...items.values()].filter(i=>view.trash?i.deleted&&!i.purged:!i.deleted);
 if(!view.trash&&view.cat!=null)l=l.filter(i=>i.category===view.cat);
 if(q.length)l=l.filter(i=>{const s=[i.title,i.text,i.note,i.url,i.category].join(' ').toLowerCase();return q.every(w=>s.includes(w))});
 return l}
function drawNav(){const n=new Map();let bin=0;for(const i of items.values())i.deleted?(!i.purged&&bin++):n.set(i.category,(n.get(i.category)||0)+1);
 const row=(c,label,num)=>h('div',{class:'cat'},h('button',{'aria-current':String(!view.trash&&view.cat===c),style:`background:${grad(c)}`,on:{click:()=>go(c)}},h('span',{class:'nm'},label),h('span',{},String(num))),c!=null&&h('button',{class:'more','aria-label':'管理 '+label,title:'改名、排序、刪除',on:{click:()=>manage(c)}},'⋯')||null);
 $('nav').replaceChildren(row(null,'全部',live().length),...catList().map(c=>row(c,c,n.get(c)||0)),h('hr'),h('button',{class:'plain',on:{click:addCat}},'＋ 新增分類'),h('button',{class:'plain','aria-current':String(view.trash),on:{click:()=>go(null,true)}},`回收桶（${bin}）`))}
const cache=new Map();
/* YouTube：未有封面時直接顯示影片本身的封面；手機同步後會存下永久封面 */
function ytId(u){try{const x=new URL(u),d=x.hostname.replace(/^(www|m|music)\./,'');const v=d==='youtu.be'?x.pathname.slice(1).split('/')[0]:d==='youtube.com'?x.searchParams.get('v')||(x.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)||[])[1]:'';return /^[\w-]{11}$/.test(v||'')?v:''}catch{return ''}}
function ytImg(id,bad){const m=h('img',{alt:'',referrerpolicy:'no-referrer'}),q=['hq720','mqdefault'];let k=0;const next=()=>{k<q.length?m.src=`https://i.ytimg.com/vi/${id}/${q[k++]}.jpg`:bad(m)};m.onload=()=>{if(m.naturalWidth<=120)next()};m.onerror=next;next();return m} // 沒有該尺寸時 YouTube 會給 120px 的灰圖
function card(i){const key=[grad(i.category),picking,picked.has(i.id),view.trash].join();const c=cache.get(i.id);if(c&&c.i===i&&c.key===key)return c.el;
 const u=safe(i.url),media=i.file,open=()=>openItem(i);
 const im=i.thumb||(i.type==='image'&&i.file);
 const ph=()=>h('span',{class:'ph'},i.type==='text'?(i.text||'').slice(0,60):srcName(i));
 let pic;if(im){pic=h('img',{alt:''});const me=pic;me.style.visibility='hidden';me.onload=()=>me.style.visibility='';me.onerror=()=>me.replaceWith(ph());media$(im).then(u=>me.src=u,()=>{me.replaceWith(ph());cache.delete(i.id);failed.add(im)})}else if(i.type==='link'&&ytId(i.url)){pic=ytImg(ytId(i.url),m=>m.replaceWith(ph()));pic.loading='lazy'}else pic=ph();
 const kids=[pic,im||pic.tagName==='IMG'?h('span',{class:'pl'},srcName(i)):null],st=`background:${grad(i.category,'135deg')}`;
 const useLink=u&&!media;
 const th=useLink?h('a',{class:'th',style:st,href:u,target:'_blank',rel:'noopener noreferrer','aria-label':'開啟 '+titleOf(i).slice(0,60)},kids):h('button',{class:'th',style:st,'aria-label':'檢視 '+titleOf(i).slice(0,60),on:{click:open}},kids);
 const t=useLink?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},titleOf(i)):h('button',{class:'t',on:{click:open}},titleOf(i));
 const acts=view.trash?[h('button',{on:{click:()=>restore([i.id])}},'還原')]:[h('button',{on:{click:()=>copy(i)}},'複製'),h('button',{on:{click:()=>share([i])}},'分享'),h('button',{on:{click:()=>edit(i)}},'編輯')];
 const el=h('article',{class:'card'+(picked.has(i.id)?' on':'')},th,h('div',{class:'bd'},t,i.note?h('p',{},i.note):null),h('div',{class:'ft'},h('time',{},day(i.created_at)),acts),picking?h('button',{class:'pick','aria-pressed':String(picked.has(i.id)),'aria-label':'選取 '+titleOf(i).slice(0,60),on:{click:()=>{picked.has(i.id)?picked.delete(i.id):picked.add(i.id);draw()}}},h('i',{},picked.has(i.id)?'✓':'')):null);
 cache.set(i.id,{i,key,el});return el}
let last=[];
function draw(){drawNav();let l=shown();
 const pc=new Map();for(const i of l){const p=srcName(i);pc.set(p,(pc.get(p)||0)+1)}
 if(view.plat&&!pc.has(view.plat))view.plat='';
 $('plat').replaceChildren(h('option',{value:''},'全部來源'),...[...pc].sort((a,b)=>b[1]-a[1]).map(([p,n])=>h('option',{value:p,selected:p===view.plat},`${p}（${n}）`)));
 if(view.plat)l=l.filter(i=>srcName(i)===view.plat);
 l.sort(view.sort==='title'?(a,b)=>titleOf(a).localeCompare(titleOf(b),'zh-Hant'):view.sort==='old'?(a,b)=>a.created_at-b.created_at:(a,b)=>b.created_at-a.created_at);
 last=l;$('sort').value=view.sort;
 $('ttl').replaceChildren(view.trash?'回收桶':view.cat??'全部',h('small',{},ready?`${l.length} 項`:''));
 $('grid').className=view.list?'list':'';$('bView').textContent=view.list?'卡片':'列表';
 $('grid').replaceChildren(...l.slice(0,lim).map(card));
 $('bSel').hidden=picking||!l.length;$('sel').hidden=!picking;
 if(picking){$('selN').textContent=`已選 ${picked.size} 項`;$('selCat').hidden=$('selShare').hidden=view.trash;$('selShare').disabled=!picked.size;$('selCat').replaceChildren(h('option',{value:''},'移到分類…'),...catList().map(c=>h('option',{value:c},c)));$('selDel').textContent=view.trash?'永久刪除':'刪除';$('selDel').disabled=!picked.size}
 const e=$('empty');e.hidden=!ready||l.length>0;if(!ready)e.hidden=false;
 if(ready&&!l.length){const none=!live().length&&!view.trash;$('eT').textContent=none?'把手機的收藏搬過來':view.trash?'回收桶是空的':view.q||view.plat?'找不到符合的收藏':'這個分類還沒有收藏';$('eP').textContent=none?'按「設定同步」連接手機，之後兩邊會自動保持一致。也可以先直接貼上連結或截圖。':view.trash?'':'按 Ctrl+V 貼上連結或截圖，或把它拖進來，就會存到這裡。';$('eA').hidden=!none;$('eSet').hidden=!!cfg().token}}
function go(c,trash=false){view.cat=c;view.trash=trash;view.plat='';lim=60;picking=false;picked.clear();$('app').classList.remove('open');draw();scrollTo(0,0)}
const io=new IntersectionObserver(e=>{if(e[0].isIntersecting&&last.length>lim){lim+=60;draw()}},{rootMargin:'600px'});io.observe($('more'));

/* ---------- items ---------- */
async function copy(i){try{await navigator.clipboard.writeText(i.url||i.text||titleOf(i));toast('已複製')}catch{toast('瀏覽器不允許複製')}}
function openItem(i){$('vT').textContent=i.title||srcName(i);const b=[];
 if(i.file){const w=h('p',{class:'hint'},'載入中…');b.push(w);media$(i.file).then(s=>w.replaceWith(i.type==='image'?h('img',{src:s,alt:titleOf(i)}):i.type==='video'?h('video',{src:s,controls:true}):h('a',{href:s,download:i.title||i.file.split('/').pop()},'下載檔案')),()=>w.textContent='這個檔案還未同步過來，請稍後再試。')}
 if(i.text)b.push(h('pre',{},i.text));if(i.note)b.push(h('p',{},'備註：'+i.note));
 $('vB').replaceChildren(...b);$('dV').showModal()}
$('vC').onclick=()=>$('dV').close();$('dV').onclose=()=>$('vB').replaceChildren();
const shareText=i=>{const t=titleOf(i);return i.url?(t===i.url?t:t+'\n'+i.url):i.text||t};
async function share(l,cat){if(!l.length)return;const one=l.length===1&&cat==null?l[0]:null,head=cat!=null?`拾存 · ${cat}（${l.length} 項）`:one?titleOf(one):`拾存 · ${l.length} 項收藏`;
 const text=one?shareText(one):head+'\n\n'+l.map((i,n)=>`${n+1}. ${shareText(i)}`).join('\n\n'),u=one&&safe(one.url),q=encodeURIComponent,short=q(text).length<6000;
 $('hT').value=text;$('hP').textContent=(one?'':'包括標題和連結。')+(l.some(i=>i.note)?'備註不會分享出去。':'');$('hM').textContent='';
 const link=(id,url)=>{$(id).hidden=!url;if(url)$(id).href=url};
 link('hG',short&&`https://mail.google.com/mail/?view=cm&fs=1&su=${q(head.slice(0,150))}&body=${q(text)}`);link('hL',u&&`https://social-plugins.line.me/lineit/share?url=${q(u)}&text=${q(titleOf(one).slice(0,200))}`);link('hW',short&&`https://wa.me/?text=${q(text)}`);
 let f=null;const p=one&&one.file;$('hS').hidden=!navigator.share;
 $('hC').onclick=async()=>{try{await navigator.clipboard.writeText(text);$('dH').close();toast('已複製，可以貼到任何地方')}catch{$('hT').select();$('hM').textContent='請按 Ctrl+C 複製。'}};
 $('hS').onclick=async()=>{try{await navigator.share(f&&navigator.canShare?.({files:[f]})?{files:[f],title:head}:one&&u?{title:head,text:titleOf(one),url:u}:{title:head,text});$('dH').close()}catch(e){if(e.name!=='AbortError')$('hM').textContent='系統分享未能開啟，請改用複製。'}};
 $('dH').showModal();if(p&&navigator.share){try{const b=await blobOf(p);f=new File([b],p.split('/').pop(),{type:b.type})}catch{}}}
$('hX').onclick=()=>$('dH').close();
async function remove(ids){try{await pool(ids,3,id=>upd(id,{deleted:true}));toast(`已移到回收桶（${ids.length} 項）`,()=>restore(ids))}catch(e){toast(why(e))}}
async function restore(ids){try{await pool(ids,3,id=>upd(id,{deleted:false}));toast('已還原')}catch(e){toast(why(e))}}
async function purge(ids){if(!await ask('永久刪除？',`${ids.length} 項收藏會從回收桶移除，不能再還原。`,null,'永久刪除'))return;
 try{await pool(ids,2,async id=>{const i=items.get(id);await set(id,{deleted:true,purged:true});for(const p of [i.file,i.thumb])if(p){await idb('media',s=>s.delete(p));urls.delete(p)}});picked.clear();draw();toast('已永久刪除')}catch(e){toast(why(e))}}
function sniff(b){const s=String.fromCharCode(...b.slice(0,12));return b[0]===0xff&&b[1]===0xd8?'image/jpeg':s.startsWith('\x89PNG')?'image/png':s.startsWith('GIF8')?'image/gif':s.startsWith('RIFF')&&s.slice(8)==='WEBP'?'image/webp':s.startsWith('%PDF')?'application/pdf':s.slice(4,8)==='ftyp'&&!/^(qt|hei|mif|avi)/.test(s.slice(8))?'video/mp4':b[0]===0x1a&&b[1]===0x45?'video/webm':null}
async function up(blob,thumb){const t=sniff(new Uint8Array(await blob.slice(0,16).arrayBuffer()));if(!t)throw{code:'unsupported_type'};if(blob.size>50*1048576)throw{code:'too_large'};
 const p=`media/${thumb?'thumb_':''}${crypto.randomUUID()}.${thumb?'jpg':ext[t]}`;await idb('media',s=>s.put({b:new Blob([blob],{type:t}),pending:1},p));return p}

let cur=null,files=[];
function edit(i,pre={}){if(!ready){toast('資料還未載入，請稍候');return}
 cur=i||null;files=pre.files||[];$('eH').textContent=i?'編輯收藏':'新增收藏';$('eE').textContent='';$('dup').hidden=true;
 $('iU').value=i?(i.type==='text'?i.text||'':i.url||''):pre.text||'';$('iT').value=i?i.title||'':pre.title||'';$('iN').value=i?i.note||'':pre.note||'';$('iF').value='';
 $('iF').multiple=!i;$('iF').hidden=$('lF').hidden=!!(i&&i.type!=='link');$('lF').textContent=i?'封面圖':'圖片、影片或 PDF';$('hF').textContent=(i&&i.type!=='link')?'':i?'選一張圖作封面，或按 Ctrl+V 貼上截圖。':'有連結時，圖片會作為該連結的封面；也可以按 Ctrl+V 貼上截圖。';
 const want=i?i.category:pre.cat||view.cat||lastCat,l=catList();$('iC').replaceChildren(...l.map(c=>h('option',{value:c,selected:c===want},c)));
 $('eD').hidden=!i;drawFiles();dupe();if(!$('dE').open)$('dE').showModal();(i||pre.text?$('iT'):$('iU')).focus()}
function drawFiles(){$('pF').replaceChildren(...files.map(f=>f.type.startsWith('image/')?h('img',{src:URL.createObjectURL(f),alt:f.name||''}):h('span',{},f.name)));
 if(files.length)return;const y=ytId(urlOf($('iU').value)),own=cur&&cur.thumb,note=t=>$('hF').textContent=t;
 if(own){const m=h('img',{alt:'目前的封面'});media$(own).then(u=>m.src=u,()=>m.remove());$('pF').replaceChildren(m);note('目前的封面。想換才選另一張圖，或按 Ctrl+V 貼上截圖。')}
 else if(y&&(!cur||cur.type==='link')){$('pF').replaceChildren(ytImg(y,m=>m.remove()));note('自動使用影片封面。想換才選另一張圖，或按 Ctrl+V 貼上截圖。')}
 else if($('hF').textContent.startsWith('自動使用'))note('有連結時，圖片會作為該連結的封面；也可以按 Ctrl+V 貼上截圖。')}
function dupe(){const u=urlOf($('iU').value),d=u&&live().find(x=>x.url===u&&x!==cur&&x.id!==cur?.id);$('dup').hidden=!d;if(d)$('dup').textContent=`這個連結已存在「${d.category}」：${titleOf(d).slice(0,40)}`}
$('iU').oninput=()=>{dupe();drawFiles()};$('iF').onchange=()=>{files=[...$('iF').files];drawFiles()};$('eC').onclick=()=>$('dE').close();
$('eD').onclick=()=>{const id=cur.id;$('dE').close();remove([id])};
function stamp(){let t=Date.now();const s=new Set([...items.values()].map(i=>i.created_at));while(s.has(t))t++;return t}
const ext={'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','application/pdf':'pdf'};
$('fE').onsubmit=async e=>{e.preventDefault();const raw=$('iU').value.trim(),u=urlOf(raw),title=$('iT').value.trim()||null,note=$('iN').value.trim()||null,category=$('iC').value;
 if(!raw&&!files.length&&!(cur&&cur.file)){$('eE').textContent='請貼上連結、輸入文字，或選擇檔案。';return}
 $('eS').disabled=true;$('eS').textContent='儲存中…';$('eE').textContent='';
 try{if(cur){const d={title,note,category};if(cur.type==='text'){d.text=raw;if(u&&u===raw){d.type='link';d.url=u}}else if(cur.type==='link'){if(!u)throw{message:'連結格式不正確'};d.url=u;if(cur.text===cur.url)d.text=u}else d.url=u;
   if(files[0]&&cur.type==='link'){d.thumb=await up(files[0],1)}
   await upd(cur.id,d);toast('已更新')}
  else{const base={category,title,note,url:u,text:raw||null,updated_at:Date.now(),deleted:false},mk=t=>'w'+t+'-'+crypto.randomUUID().slice(0,8);
   if(u||!files.length){const d={...base,type:u?'link':'text',mime:'text/plain',file:null,thumb:null,created_at:stamp()};if(files[0]&&files[0].type.startsWith('image/')){d.thumb=await up(files[0],1)}await set(mk(d.created_at),d)}
   else{const t0=stamp();while(files.length){const f=files[0],m=sniff(new Uint8Array(await f.slice(0,16).arrayBuffer())),a=await up(f),type=m.startsWith('image')?'image':m.startsWith('video')?'video':'file';await set(mk(t0),{...base,type,mime:m,title:title||(type==='file'?f.name:null),file:a,thumb:null,created_at:t0});files.shift()}}
   lastCat=category;keep();toast(`已存到「${category}」`)}
  $('dE').close()}catch(x){$('eE').textContent=x.code?why(x):x.message||why(x);drawFiles()}
 $('eS').disabled=false;$('eS').textContent='儲存'};

/* ---------- categories ---------- */
async function guard(f){if(!ready)return toast('資料還未載入，請稍候');try{await f()}catch(e){toast(why(e))}}
const addCat=()=>guard(async()=>{const n=await ask('新增分類','','');if(!n)return;if(catList().includes(n))return toast('已有這個分類');await saveCats([...catList(),n]);go(n)});
function manage(c){const l=catList(),n=l.indexOf(c),cnt=live().filter(i=>i.category===c).length,d=$('dC');$('cH').textContent=c;
 const mv=k=>()=>guard(async()=>{const a=catList(),x=a.indexOf(c);a.splice(x,1);a.splice(k===-9?0:x+k,0,c);d.close();await saveCats(a)});
 const act=(t,f,o={})=>h('button',{class:'b '+(o.c||''),disabled:!!o.off,on:{click:f}},t);
 $('cB').replaceChildren(act('改名',()=>{d.close();guard(async()=>{const m=await ask('分類改名','',c);if(!m||m===c)return;const a=catList();const next=a.includes(m)?a.filter(x=>x!==c):a.map(x=>x===c?m:x);const ids=[...items.values()].filter(i=>i.category===c&&!i.purged).map(i=>i.id);await saveCats(a.includes(m)?a:[...a.slice(0,n+1),m,...a.slice(n+1)]);await pool(ids,3,id=>upd(id,{category:m}));await saveCats(next);if(view.cat===c)go(m);toast('已改名')})}),
 act('移到最前',mv(-9),{off:n===0}),act('上移一格',mv(-1),{off:n===0}),act('下移一格',mv(1),{off:n===l.length-1}),
 act('分享這個分類（清單）',()=>{d.close();share(live().filter(i=>i.category===c).sort((a,b)=>b.created_at-a.created_at),c)},{off:!cnt}),act('匯出這個分類（zip）',()=>{d.close();exportZip(c)},{off:!cnt}),
 act('刪除分類',()=>{d.close();guard(async()=>{if(cnt&&c===UNCAT)return toast('「未分類」內還有收藏，不能刪除');if(!await ask('刪除分類？',cnt?`「${c}」有 ${cnt} 項，會移到「${UNCAT}」。`:`「${c}」沒有收藏，會直接刪除。`,null,'刪除'))return;const ids=[...items.values()].filter(i=>i.category===c&&!i.purged).map(i=>i.id);let a=catList();if(ids.length&&!a.includes(UNCAT))await saveCats(a=[...a,UNCAT]);await pool(ids,3,id=>upd(id,{category:UNCAT}));await saveCats(a.filter(x=>x!==c));if(view.cat===c)go(null);toast('已刪除分類')})},{c:'d'}));d.showModal()}
$('cX').onclick=()=>$('dC').close();

/* ---------- phone backup ---------- */
const NOW="CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)"; // 與手機 App 第 2 版資料庫相同
const DDL=['CREATE TABLE items(id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, type TEXT NOT NULL, url TEXT, text TEXT, title TEXT, note TEXT, file TEXT, mime TEXT, thumb TEXT, created_at INTEGER NOT NULL, uid TEXT, updated_at INTEGER NOT NULL DEFAULT 0)','CREATE TABLE categories(name TEXT PRIMARY KEY, sort INTEGER NOT NULL)','CREATE TABLE deleted(uid TEXT PRIMARY KEY, at INTEGER NOT NULL)','CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT)','CREATE TABLE android_metadata (locale TEXT)','PRAGMA user_version=2',
'CREATE INDEX idx_items_cat ON items(category, created_at)','CREATE UNIQUE INDEX idx_items_uid ON items(uid)',
"CREATE TRIGGER t_ins AFTER INSERT ON items WHEN NEW.uid IS NULL BEGIN UPDATE items SET uid='p'||NEW.created_at||'-'||NEW.id, updated_at=NEW.created_at WHERE id=NEW.id; END",
`CREATE TRIGGER t_upd AFTER UPDATE OF category,type,url,text,title,note,file,thumb ON items WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE items SET updated_at=MAX(${NOW}, OLD.updated_at+1) WHERE id=NEW.id; END`,
`CREATE TRIGGER t_del AFTER DELETE ON items BEGIN INSERT OR REPLACE INTO deleted VALUES(OLD.uid, MAX(${NOW}, OLD.updated_at+1)); END`,
...['INSERT','UPDATE','DELETE'].map(e=>`CREATE TRIGGER t_cat_${e} AFTER ${e} ON categories BEGIN UPDATE meta SET v=${NOW} WHERE k='cats_at'; END`)];
const keyOf=r=>r.file||'t'+r.created_at;
function panel(t,p,zip){$('iH').textContent=t;$('iP').textContent=p;$('zF').hidden=!zip;$('zF').value='';$('iG').hidden=true;$('iE').textContent='';$('iY').hidden=true;$('iX').disabled=false;if(!$('dI').open)$('dI').showModal()}
$('dI').oncancel=e=>{if(busy)e.preventDefault()};$('iX').onclick=()=>$('dI').close();
function prog(n,m,t){$('iG').hidden=false;$('iG').max=m||1;$('iG').value=n;$('iP').textContent=t}
const openImport=()=>{if(!ready)return toast('資料還未載入，請稍候');panel('匯入備份','選擇拾存匯出的 zip，全部或單一分類都可以。只會加入這裡沒有的收藏，現有的不會改動。',true)};
$('zF').onchange=()=>$('zF').files[0]&&importZip($('zF').files[0]);
async function importZip(f){if(busy)return;if(!ready)return toast('資料還未載入，請稍候');panel('匯入備份','讀取備份中…',false);busy=true;$('iX').disabled=true;
 let add=0,same=0,miss=0,sq;
 try{await libs();let z;try{z=await JSZip.loadAsync(f)}catch{throw new Error('這不是有效的 zip 檔。')}
  const part=z.file('savebox-part.db'),e=part||z.file('savebox.db');if(!e)throw new Error('這不是拾存的備份檔（找不到 savebox.db）。');
  sq=new SQL.Database(await e.async('uint8array'));
  const all=q=>{const s=sq.prepare(q),o=[];while(s.step())o.push(s.getAsObject());s.free();return o};
  const rows=all('SELECT * FROM items ORDER BY created_at'),pc=all('SELECT name FROM categories ORDER BY sort').map(r=>String(r.name));
  const base=cats?[...cats]:[],names=[...base,...pc.filter(c=>!base.includes(c))];if(names.length&&names.join('\n')!==(cats||[]).join('\n'))await saveCats(names);
  const by=new Map([...items.values()].filter(i=>!i.purged).map(i=>[keyOf(i),i]));let done=0;const nw=[];
  const get=async p=>{if(!p)return null;const en=z.file(p);if(!en){miss++;return null}const b=await en.async('blob'),t=sniff(new Uint8Array(await b.slice(0,16).arrayBuffer()));if(!(await idb('media',s=>s.getKey(p))))await idb('media',s=>s.put({b:new Blob([b],{type:t||''}),pending:1},p));return p};
  for(const r of rows){const s=v=>v==null?null:String(v),id=s(r.uid)||`p${r.created_at}-${r.id}`;
   const old=items.get(id);if(old&&!(part&&old.deleted)||!old&&by.has(keyOf(r)))same++;else{const i={id,category:s(r.category)||UNCAT,type:s(r.type)||'link',url:s(r.url),text:s(r.text),title:s(r.title),note:s(r.note),mime:s(r.mime),file:await get(r.file),thumb:await get(r.thumb),created_at:Number(r.created_at),updated_at:old?later(old.updated_at):Number(r.updated_at||r.created_at)};nw.push(i);items.set(id,i);add++}
   if(++done%10===0||done===rows.length)prog(done,rows.length,`匯入中 ${done} / ${rows.length}`)}
  await idb('items',s=>nw.forEach(i=>s.put(i)));draw();soon();
  $('iH').textContent='匯入完成';$('iP').textContent=`新增 ${add} 項，${same} 項已經有。`;
  $('iE').textContent=miss?`備份內缺少 ${miss} 個圖片或影片。`:'';
 }catch(e){$('iH').textContent='匯入未完成';$('iP').textContent=add?`已匯入 ${add} 項，可再匯入同一個檔案繼續。`:'';$('iE').textContent=e.code?why(e):e.message}
 sq?.close();busy=false;$('iX').disabled=false}
function openExport(){if(!ready)return toast('資料還未載入，請稍候');const l=catList(),n=c=>live().filter(i=>i.category===c).length,cur=view.trash?null:view.cat;
 $('xC').replaceChildren(h('option',{value:''},`全部（${live().length} 項，可用作完整備份）`),...l.map((c,k)=>h('option',{value:'c'+k,selected:c===cur,disabled:!n(c)},`${c}（${n(c)} 項）`)));
 $('fX').onsubmit=e=>{e.preventDefault();const v=$('xC').value;$('dX').close();exportZip(v?l[+v.slice(1)]:null)};$('dX').showModal()}
$('xX').onclick=()=>$('dX').close();
/* cat: one category only. Its database is named savebox-part.db so that older app versions refuse it instead of replacing everything. */
async function exportZip(cat){if(!ready)return toast('資料還未載入，請稍候');if(busy)return;const l=live().filter(i=>cat==null||i.category===cat).sort((a,b)=>a.created_at-b.created_at);panel(cat==null?'匯出全部':`匯出「${cat}」`,`打包中…`,false);busy=true;$('iX').disabled=true;let miss=0;
 try{await libs();const z=new JSZip(),sq=new SQL.Database();DDL.slice(0,6).forEach(q=>sq.run(q));sq.run("INSERT INTO android_metadata VALUES('zh_TW')");if(cat==null)sq.run('INSERT INTO meta VALUES(?,?)',['cats_at',String(catsAt)]);
  (cat==null?catList():[cat]).forEach((c,n)=>sq.run('INSERT INTO categories VALUES(?,?)',[c,n]));const got=new Set();let done=0;
  const pk=async p=>{if(!p)return;try{z.file(p,await blobOf(p));got.add(p)}catch{miss++}};
  await pool(l,4,async i=>{await pk(i.file);await pk(i.thumb);prog(++done,l.length,`打包中 ${done} / ${l.length}`)});
  l.forEach((i,n)=>sq.run('INSERT INTO items VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[n+1,i.category,i.type,i.url??null,i.text??null,i.title??null,i.note??null,i.file??null,i.mime??null,got.has(i.thumb)?i.thumb:null,i.created_at,i.id,i.updated_at]));
  if(cat==null)for(const i of items.values())if(i.deleted)sq.run('INSERT INTO deleted VALUES(?,?)',[i.id,i.updated_at]);DDL.slice(6).forEach(q=>sq.run(q));
  z.file(cat==null?'savebox.db':'savebox-part.db',sq.export());sq.close();const blob=await z.generateAsync({type:'blob'}),t=new Date(),name=`${cat==null?'拾存備份':'拾存_'+cat.replace(/[\\/:*?"<>|\s]+/g,'-')}_${t.getFullYear()}${pad(t.getMonth()+1)}${pad(t.getDate())}.zip`;
  $('iH').textContent='檔案已準備好';$('iP').textContent=`${name}，共 ${l.length} 項。${cat==null?'這是完整備份，手機「匯入／還原」時會取代手機上全部收藏。':'匯入時只會加入，不會取代現有收藏。手機要 1.4 或以後版本。'}`;if(miss)$('iE').textContent=`有 ${miss} 個圖片或影片讀取不到，沒有包括在內。還原到手機會失去它們。`;
  $('iY').hidden=false;
  $('iY').onclick=()=>{const u=URL.createObjectURL(blob);h('a',{href:u,download:name}).click();setTimeout(()=>URL.revokeObjectURL(u),60000);$('dI').close();toast('已下載 '+name)};
 }catch(e){$('iH').textContent='匯出未完成';$('iP').textContent='';$('iE').textContent=e.message||why(e)}
 busy=false;$('iX').disabled=false}

/* ---------- controls ---------- */
$('bAdd').onclick=$('eAdd').onclick=()=>edit();$('bIn').onclick=$('eIn').onclick=openImport;$('eSet').onclick=$('bSync').onclick=openSync;$('bOut').onclick=openExport;
$('menu').onclick=()=>{$('app').classList.toggle(matchMedia('(max-width:760px)').matches?'open':'shut');keep()};
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{view.q=$('q').value;lim=60;draw()},150)};
$('plat').onchange=()=>{view.plat=$('plat').value;lim=60;draw()};$('sort').onchange=()=>{view.sort=$('sort').value;keep();draw()};
$('bView').onclick=()=>{view.list=!view.list;keep();draw()};
$('bSel').onclick=()=>{picking=true;picked.clear();draw()};$('selX').onclick=()=>{picking=false;picked.clear();draw()};
$('selAll').onclick=()=>{const all=last.every(i=>picked.has(i.id));picked=new Set(all?[]:last.map(i=>i.id));draw()};
$('selCat').onchange=async()=>{const c=$('selCat').value,ids=[...picked];if(!c||!ids.length){$('selCat').value='';if(!ids.length)toast('請先選取收藏');return}const old=new Map(ids.map(i=>[i,items.get(i).category]));picking=false;picked.clear();draw();try{await pool(ids,3,id=>upd(id,{category:c}));toast(`已把 ${ids.length} 項移到「${c}」`,()=>pool(ids,3,id=>upd(id,{category:old.get(id)})).catch(e=>toast(why(e))))}catch(e){toast(why(e))}};
$('selShare').onclick=()=>share(last.filter(i=>picked.has(i.id)));
$('selDel').onclick=async()=>{const ids=[...picked];if(view.trash){await purge(ids)}else{picking=false;picked.clear();draw();remove(ids)}};
const typing=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName),anyDlg=()=>document.querySelector('dialog[open]');
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||typing()||anyDlg())return;if(e.key==='/'){e.preventDefault();$('q').focus()}else if(e.key==='n'||e.key==='N'){e.preventDefault();edit()}});
function take(dt){const fs=[...dt.files||[]],zip=fs.find(f=>/\.zip$/i.test(f.name));if(zip){importZip(zip);return true}
 const okf=fs.filter(f=>/^(image\/(png|jpeg|gif|webp)|video\/(mp4|webm)|application\/pdf)$/.test(f.type));
 let text=(dt.getData('text/uri-list')||'').split('\n').find(x=>x&&x[0]!=='#')||dt.getData('text/plain')||'',title='';text=text.trim();
 const html=dt.getData('text/html');if(html&&safe(text)){const a=new DOMParser().parseFromString(html,'text/html').querySelector('a');title=(a?.textContent||'').trim().replace(/\s+/g,' ').slice(0,300);if(title===text)title=''}
 if(okf.length){if($('dE').open){files=cur?[okf[0]]:[...files,...okf];drawFiles()}else edit(null,{files:okf});return true}
 if(fs.length){toast('不支援這種檔案格式');return true}
 if(!text)return false;if($('dE').open)return false;edit(null,{text,title});return true}
addEventListener('paste',e=>{if(typing()&&!(($('dE').open)&&e.clipboardData.files.length&&!cur?.file))return;if(anyDlg()&&!$('dE').open)return;if(take(e.clipboardData))e.preventDefault()});
let dg=0;addEventListener('dragenter',e=>{dg++;if(!anyDlg())document.body.classList.add('drag')});addEventListener('dragleave',()=>{if(--dg<=0){dg=0;document.body.classList.remove('drag')}});addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dg=0;document.body.classList.remove('drag');if(!anyDlg()||$('dE').open)take(e.dataTransfer)});

/* ---------- local storage ---------- */
let dbp;function openDb(){return dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('savebox',1);r.onupgradeneeded=()=>{r.result.createObjectStore('items',{keyPath:'id'});r.result.createObjectStore('media');r.result.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function idb(store,f){const d=await openDb();return new Promise((ok,no)=>{const t=d.transaction(store,'readwrite'),q=f(t.objectStore(store));t.oncomplete=()=>ok(q&&'result' in q?q.result:undefined);t.onerror=t.onabort=()=>no(t.error)})}
let dt;function draw2(){clearTimeout(dt);dt=setTimeout(draw,30)}
const cfg=()=>{try{return JSON.parse(localStorage.sbSync||'{}')}catch{return {}}};

/* ---------- media ---------- */
const urls=new Map(),jobs=[],failed=new Set();let running=0;
const okPath=p=>/^media\/[\w-][\w.-]*$/.test(p);
const TYPES={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',pdf:'application/pdf'};
async function blobOf(p){const m=await idb('media',s=>s.get(p));if(m)return m.b;const c=cfg();if(!c.token||!okPath(p))throw new Error('missing');
 const r=await gh('GET','/contents/'+p,null,true);const raw=await r.blob(),head=new Uint8Array(await raw.slice(0,16).arrayBuffer()),b=new Blob([raw],{type:sniff(head)||TYPES[p.split('.').pop().toLowerCase()]||''});await idb('media',s=>s.put({b},p));return b}
function media$(p){if(!urls.has(p)){const w=new Promise((ok,no)=>jobs.push(async()=>{try{ok(URL.createObjectURL(await blobOf(p)))}catch(e){urls.delete(p);failed.add(p);no(e)}}));urls.set(p,w);pump()}return urls.get(p)}
function pump(){while(running<6&&jobs.length){running++;jobs.shift()().finally(()=>{running--;pump()})}}

/* ---------- GitHub sync ----------
   Repo layout: data.json (all items) + media/. The newer updated_at wins per item. Every commit names the
   version it was built on; if another device wrote first, read again, merge, retry. */
let API='https://api.github.com';if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))API=localStorage.sbApi||API;
const COLS=['category','type','url','text','title','note','file','mime','thumb'];
let state='',detail='',syncing=false,again=false,lastHead='',dirty=true,st,okAt=0;
class Stale extends Error{}
async function gh(m,path,body,raw){const c=cfg(),r=await fetch(API+(path==='/graphql'?path:'/repos/'+c.repo+path),{method:m,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 if(!r.ok){const e=new Error(await r.text().catch(()=>''));e.status=r.status;e.step=m+' '+path.split('?')[0];throw e}return r}
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function getHead(){const c=cfg();if(!c.branch){c.branch=(await(await gh('GET','')).json()).default_branch||'main';localStorage.sbSync=JSON.stringify(c)}
 for(let k=0;;k++)try{return(await(await gh('GET','/git/ref/heads/'+c.branch)).json()).object.sha}catch(e){if(k>3||![404,409].includes(e.status))throw e;if(k){await wait(1500);continue}await gh('PUT','/contents/README.md',{message:'建立拾存同步倉庫',content:await b64(new Blob(['# 拾存同步資料\n由拾存 App 和網頁版自動寫入，請勿手動修改。\n']))})}}
/* slow connections: split a batch in halves and try again; a single file goes through the contents API */
async function commit(head,msg,files){try{return await gql(head,msg,files)}catch(e){if(!([499,408,413].includes(e.status)||e.status>=500))throw e}
 if(files.length>1){const m=files.length>>1;return commit(await commit(head,msg,files.slice(0,m)),msg,files.slice(m))}
 const f=files[0],c=cfg();try{const k=(await(await gh('PUT','/contents/'+f.path,{message:msg,branch:c.branch,content:f.contents,...(f.path==='data.json'&&dataSha?{sha:dataSha}:{})})).json()).commit;if(k.parents?.[0]?.sha!==head)throw new Stale();return k.sha}catch(e){if([409,422].includes(e.status))throw new Stale();throw e}}
let dataSha=null;async function blobSha(b){const d=new Uint8Array(await crypto.subtle.digest('SHA-1',await new Blob([`blob ${b.byteLength}\0`,b]).arrayBuffer()));return [...d].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function gql(head,msg,files){const c=cfg(),r=await(await gh('POST','/graphql',{query:'mutation($i:CreateCommitOnBranchInput!){createCommitOnBranch(input:$i){commit{oid}}}',variables:{i:{branch:{repositoryNameWithOwner:c.repo,branchName:c.branch},message:{headline:msg},expectedHeadOid:head,fileChanges:{additions:files}}}})).json(),e=r.errors?.[0];
 if(e){if(e.type==='STALE_DATA'||/expectedHeadOid|Expected branch to point to/.test(e.message))throw new Stale();const x=new Error(e.message);x.step='commit';x.status={FORBIDDEN:403,NOT_FOUND:404,RATE_LIMITED:429}[e.type]||422;throw x}
 return r.data.createCommitOnBranch.commit.oid}
const pub=i=>{const o={uid:i.id};for(const k of COLS)o[k]=i[k]??null;o.created_at=i.created_at;o.updated_at=i.updated_at;return o};
const own=(o,t)=>{const i={id:o.uid};for(const k of COLS)i[k]=o[k]??null;i.category||=UNCAT;i.type||='link';i.created_at=Number(o.created_at)||t;i.updated_at=t;return i};
function merge(r){const R=new Map((r.items||[]).map(o=>[o.uid,o])),D=r.deleted||{},out=[],del={},put=[];let push=!r.items;
 for(const u of new Set([...items.keys(),...R.keys(),...Object.keys(D)])){const l=items.get(u),ri=R.get(u),rd=D[u],lt=l?l.updated_at:-1,rt=Math.max(ri?ri.updated_at:-1,rd?rd.at:-1),isItem=ri&&(!rd||ri.updated_at>rd.at);
  if(lt>rt){push=true;if(l.deleted)del[u]={at:lt,item:l.purged?null:l.type?pub(l):ri||rd?.item||null};else out.push(pub(l))}
  else if(isItem){out.push(ri);if(rt>lt||l.deleted)put.push(own(ri,rt))}
  else{del[u]=rd;if(rt>lt||!l.deleted)put.push(rd.item?{...own(rd.item,rt),deleted:true}:{id:u,updated_at:rt,deleted:true,purged:true})}}
 const rc=r.categories||null,rAt=rc?r.categories_at||0:-1,base=rAt>=catsAt&&rc?rc:cats||(rc??DEF);const nAt=Math.max(rAt,catsAt),s=new Set(base);
 out.sort((a,b)=>a.created_at-b.created_at||(a.uid<b.uid?-1:1));for(const o of out)s.add(o.category||UNCAT);const nc=[...s];
 if(!rc||nc.join('\n')!==rc.join('\n')||nAt!==rAt)push=true;
 for(const i of put){items.set(i.id,i);cache.delete(i.id)}
 const cc=!cats||nc.join('\n')!==cats.join('\n')||nAt!==catsAt;cats=nc;catsAt=nAt;
 return{put,cc,text:push?`{"v":1,\n"categories_at":${nAt},\n"categories":${JSON.stringify(nc)},\n"items":[\n${out.map(o=>JSON.stringify(o)).join(',\n')}\n],\n"deleted":${JSON.stringify(del)}}\n`:null}}
async function pushMedia(head){const keys=[];await idb('media',s=>{const q=s.openCursor();q.onsuccess=()=>{const c=q.result;if(c){if(c.value.pending)keys.push(c.key);c.continue()}}});
 const used=new Set();for(const i of items.values())if(!i.deleted)for(const p of [i.file,i.thumb])if(p)used.add(p);const todo=keys.filter(p=>used.has(p)&&okPath(p));if(!todo.length)return head;
 const have=new Set((await(await gh('GET',`/git/trees/${head}?recursive=1`)).json()).tree.map(t=>t.path));let batch=[],size=0;
 const clean=async ps=>{for(const p of ps){const m=await idb('media',s=>s.get(p));if(m)await idb('media',s=>s.put({b:m.b},p))}};
 const flush=async()=>{if(!batch.length)return;head=await commit(head,'同步圖片（網頁）',batch);await clean(batch.map(f=>f.path));batch=[];size=0};
 let n=0;for(const p of todo){n++;if(have.has(p)){await clean([p]);continue}status(`上傳圖片 ${n}/${todo.length}`);const m=await idb('media',s=>s.get(p));
  if(m.b.size>2097152){await flush();const c=cfg(),k=(await(await gh('PUT','/contents/'+p,{message:'同步檔案（網頁）',branch:c.branch,content:await b64(m.b)})).json()).commit;await clean([p]);if(k.parents?.[0]?.sha!==head)throw new Stale();head=k.sha;continue}
  if(size+m.b.size>614400||batch.length>=40)await flush();batch.push({path:p,contents:await b64(m.b)});size+=m.b.size}
 await flush();return head}
function status(t,bad){state=t;$('bSync').textContent=t;$('bSync').classList.toggle('bad',!!bad)}
const clock=()=>{const d=new Date(okAt);return `已同步 ${pad(d.getHours())}:${pad(d.getMinutes())}`};
async function sync(){const c=cfg();if(!c.token){status('設定同步');return}if(syncing){again=true;return}syncing=true;
 const go=async()=>{for(let k=0;k<12;k++){try{let head=await getHead();if(head===lastHead&&!dirty){okAt=Date.now();return}
   status('同步中…');dirty=false;let r={};dataSha=null;try{const b=await(await gh('GET','/contents/data.json?ref='+head,null,true)).arrayBuffer();dataSha=await blobSha(b);r=JSON.parse(new TextDecoder().decode(b))}catch(e){if(e.status!==404)throw e}
   const m=merge(r);if(m.put.length)await idb('items',s=>m.put.forEach(i=>s.put(i)));if(m.cc)await idb('kv',s=>{s.put(cats,'cats');s.put(catsAt,'catsAt')});if(m.put.length||m.cc)draw2();
   if(m.text)head=await commit(head,'同步收藏（網頁）',[{path:'data.json',contents:await b64(new Blob([m.text]))}]);
   head=await pushMedia(head);if(failed.size&&head!==lastHead){failed.clear();draw2()}lastHead=head;okAt=Date.now();if(dirty)continue;return}
  catch(e){dirty=true;if(!(e instanceof Stale))throw e;await wait(400+Math.random()*1200)}}throw new Error('busy')};
 try{await go();detail='';status(clock())}
 catch(e){let s=e.status,msg=e.message||'';try{msg=JSON.parse(msg).message||msg}catch{}
  if(s===404||s===403&&/not accessible/.test(msg))try{await gh('GET','');s='perm'}catch(x){s=x.status||s}
  detail=e.status?`GitHub 回應：${e.status} ${msg.slice(0,140)}（${e.step||''}）`:msg.slice(0,140);
  status(s===401?'密鑰無效或過期':s==='perm'?'密鑰欠寫入權限':s===404?'找不到倉庫':s===403||s===429?'GitHub 限次，稍後再試':e instanceof TypeError?'未連線':'同步未完成',true);console.warn(e)}
 syncing=false;if($('dS').open)showSync();if(again){again=false;sync()}}
function soon(){dirty=true;clearTimeout(st);st=setTimeout(sync,1200)}
setInterval(()=>{if(document.visibilityState==='visible')sync()},20000);
addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh().then(sync)});addEventListener('online',()=>sync());
addEventListener('beforeunload',e=>{if(cfg().token&&dirty&&ready&&syncing)e.preventDefault()});
/* another tab of this page may have saved something */
async function refresh(){if(!ready)return;let n=0;for(const i of await idb('items',s=>s.getAll())){const o=items.get(i.id);if(!o||o.updated_at<i.updated_at){items.set(i.id,i);cache.delete(i.id);n++}}const a=await idb('kv',s=>s.get('catsAt'));if(a>catsAt){catsAt=a;cats=await idb('kv',s=>s.get('cats'));n++}if(n)draw2()}

function showSync(){const c=cfg();$('sO').hidden=!!c.token;$('sD').hidden=!c.token;$('sE').textContent=state==='密鑰欠寫入權限'?'倉庫找到了，但這個密鑰不能寫入。請在 GitHub 開啟該密鑰，按 Edit，在 Permissions 加入 Contents，並設為 Read and write，再按 Update。密鑰不用重貼。':'';$('sG').textContent=c.token?detail:'';$('sP').textContent=c.token?'狀態：'+state:'手機和網頁共用你的 GitHub 私人倉庫，兩邊改動會自動合併。只需設定一次。'}
function openSync(){const c=cfg();$('sR').value=c.repo||'taoyuant3-clm/savebox-data';$('sT').value='';$('sT').placeholder=c.token?'已設定，留空即不變':'github_pat_…';showSync();$('dS').showModal()}
$('sX').onclick=()=>$('dS').close();
$('fS').onsubmit=async e=>{e.preventDefault();const old=cfg(),repo=$('sR').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,''),token=$('sT').value.trim()||old.token;
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo))return $('sE').textContent='倉庫要寫成 帳戶/名稱。';if(!token)return $('sE').textContent='請貼上密鑰。';
 $('sY').disabled=true;$('sE').textContent='';try{const r=await fetch(API+'/repos/'+repo,{headers:{Authorization:'Bearer '+token}});if(r.status===401)throw'密鑰無效或已過期。';if(r.status===404)throw'找不到倉庫。請檢查名稱，以及密鑰有沒有勾選這個倉庫。';if(!r.ok)throw'GitHub 回應錯誤 '+r.status;const j=await r.json();if(j.private===false)throw'這個倉庫是公開的，任何人都看得到。請在 GitHub 改為 Private 再設定。';
  localStorage.sbSync=JSON.stringify({repo,token,branch:j.default_branch});lastHead='';dirty=true;$('dS').close();draw();sync()}catch(x){$('sE').textContent=typeof x==='string'?x:'暫時連不上 GitHub。'}$('sY').disabled=false};
$('sD').onclick=async()=>{$('dS').close();if(!await ask('從這台電腦登出？','會移除這個瀏覽器內的密鑰和收藏。雲端和手機不受影響；未同步的改動會失去。',null,'登出'))return;localStorage.removeItem('sbSync');items.clear();cache.clear();urls.clear();cats=null;catsAt=0;await idb('items',s=>s.clear());await idb('media',s=>s.clear());await idb('kv',s=>s.clear());lastHead='';status('設定同步');draw()};

/* ---------- quick add ----------
   擴充功能以 #add?u=連結&t=標題 開啟小視窗。只預填表格，要用戶按「儲存」才會存；存好並同步後自動關閉。 */
let mini=false;
function quick(){const m=location.hash.match(/^#add\?(.*)$/);if(!m)return;const q=new URLSearchParams(m[1]);history.replaceState(null,'',location.pathname);const u=(q.get('u')||'').trim();if(!u)return;
 mini=true;const n=items.size;edit(null,{text:u,title:(q.get('t')||'').trim()});if(!cfg().token)$('eE').textContent='這個 Chrome 未設定拾存同步，儲存後只會留在這裡。請按「取消」，先設定同步。';
 $('dE').addEventListener('close',async()=>{if(!mini)return;mini=false;if(items.size===n)return window.close();clearTimeout(st);toast('已儲存，正在同步…');
  if(cfg().token){for(let k=0;k<3&&dirty;k++){await sync();while(syncing)await wait(150)}if(dirty)return toast('已存在這台電腦，但未同步：'+state)}
  toast('已存到拾存');setTimeout(()=>window.close(),900)},{once:true})}
addEventListener('hashchange',()=>{if(ready&&!$('dE').open)quick()});

/* ---------- start ---------- */
draw();
(async()=>{try{for(const i of await idb('items',s=>s.getAll()))items.set(i.id,i);cats=await idb('kv',s=>s.get('cats'))||null;catsAt=await idb('kv',s=>s.get('catsAt'))||0;ready=true}catch(e){note('這個瀏覽器不允許儲存資料（可能是無痕模式），請用一般視窗開啟。');$('eT').textContent='未能載入收藏';return}
 if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
 navigator.storage?.persist?.();draw();quick();sync()})();

}
