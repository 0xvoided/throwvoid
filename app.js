const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* intro */
const intro=$('#intro');const skip=()=>intro.classList.add('hide');
intro.addEventListener('click',skip);addEventListener('keydown',skip,{once:true});
/* windows */
$$('[data-open]').forEach(b=>b.onclick=()=>{$('#'+b.dataset.open).classList.add('open');if(b.dataset.open==='moon')drawMoon()});
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('.win').classList.remove('open'));
$$('.win').forEach(w=>w.addEventListener('click',e=>{if(e.target===w)w.classList.remove('open')}));
/* themes */
$$('[data-theme]').forEach(b=>b.onclick=()=>{$$('[data-theme]').forEach(x=>x.classList.toggle('on',x===b));document.body.classList.remove('vhs','contrast','invert');if(b.dataset.theme!=='normal')document.body.classList.add(b.dataset.theme)});
$('#lights').onclick=()=>document.body.classList.toggle('lights');
/* social links */
SOCIAL.forEach(s=>{const a=document.createElement('a');a.className='btn';a.href=s.url;a.target='_blank';a.rel='noopener';
 const n=document.createElement('b'),h=document.createElement('small');n.textContent=s.name;h.textContent=' '+(s.handle||'');
 if(s.icon){const im=new Image();im.alt='';im.onerror=()=>{im.onerror=null;if(s.fallback)im.src=s.fallback};im.src=s.icon;a.append(im)}a.append(n,h);$('#social').append(a)});
/* clock + whispers */
const tickClock=()=>$('#clockTime').textContent=new Date().toLocaleTimeString('en-US',{timeZone:SITE.timezone,hour:'2-digit',minute:'2-digit'});
tickClock();setInterval(tickClock,1000);
(()=>{const el=$('#whisper'),L=SITE.whispers||[];if(!L.length){el.hidden=true;return}let i=0;el.textContent=L[0];
 setInterval(()=>{el.classList.add('out');setTimeout(()=>{i=(i+1)%L.length;el.textContent=L[i];el.classList.remove('out')},1200)},6000)})();
/* live discord status (Lanyard API): dot, custom status, spotify, game */
const fmtT=ms=>{const t=Math.floor(Math.max(0,ms)/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60,p=n=>String(n).padStart(2,'0');return h?`${h}:${p(m)}:${p(s)}`:`${m}:${p(s)}`};
const cardT={spotify:0,game:0};
function setCard(k,d){const c=$('#'+k+'Card');cardT[k]=d?d.start||0:0;if(!d){c.hidden=true;return}c.hidden=false;
 const im=$('#'+k+'Img');if(d.img){im.src=d.img;im.hidden=false}else im.hidden=true;
 $('#'+k+'Title').textContent=d.title;$('#'+k+'Sub').textContent=d.sub}
setInterval(()=>{for(const k in cardT)$('#'+k+'Time').textContent=cardT[k]?'· '+fmtT(Date.now()-cardT[k]):''},1000);
const assetUrl=(app,a)=>!a?null:a.startsWith('mp:external/')?`https://media.discordapp.net/${a.replace('mp:','')}`:`https://cdn.discordapp.com/app-assets/${app}/${a}.png`;
async function presence(){
 try{
  const r=await fetch(`https://api.lanyard.rest/v1/users/${SITE.discordId}`),j=await r.json();if(!j.success)throw 0;const d=j.data;
  const u=d.discord_user;if(u&&u.avatar){const ic=document.querySelector('link[rel="icon"]'),url=`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`;if(ic&&ic.href!==url){ic.type='image/png';ic.href=url}}
  $('#statusDot').className='status-dot '+(d.discord_status||'offline');
  const acts=d.activities||[],custom=acts.find(a=>a.type===4),game=acts.find(a=>a.type===0),st=custom&&custom.state,e=custom&&custom.emoji;
  $('#note').textContent=st?`${e&&e.name&&!e.id?e.name+' ':''}${st}`:'';$('#note').hidden=!st;
  const sp=d.listening_to_spotify&&d.spotify;
  setCard('spotify',sp?{img:sp.album_art_url,title:sp.song,sub:sp.artist,start:(sp.timestamps&&sp.timestamps.start)||0}:null);
  setCard('game',game?{img:assetUrl(game.application_id,game.assets&&game.assets.large_image),title:game.name,sub:game.details||game.state||'',start:(game.timestamps&&game.timestamps.start)||game.created_at||0}:null);
 }catch(e){$('#statusDot').className='status-dot offline';setCard('spotify',null);setCard('game',null)}
}
presence();setInterval(presence,10000);
/* songs: every .mp3 in /music shows up automatically, title = file name */
const isMp3=f=>/\.mp3$/i.test(f);
async function loadList(dir,json,test,g){
 let files=window[g]||[];
 if(!files.length)try{const r=await fetch(`${dir}/${json}`,{cache:'no-store'});if(r.ok)files=await r.json()}catch(e){}
 if(!files.length){try{const r=await fetch(dir+'/');if(r.ok){const d=new DOMParser().parseFromString(await r.text(),'text/html');
  files=[...d.querySelectorAll('a')].map(a=>decodeURIComponent((a.getAttribute('href')||'').split('/').pop()))}}catch(e){}}
 return [...new Set(files.filter(test))].sort((a,b)=>a.localeCompare(b))}
const loadSongs=()=>loadList(SITE.musicDir,'playlist.json',isMp3,'PLAYLIST').then(fs=>fs.map(f=>({file:f,title:f.replace(/\.mp3$/i,'')})));
const pl=$('#player');let songs=[],cur=-1,loop=false,auto=true,shuf=false;
/* covers: covers/<song name>.jpg|png|webp is picked up automatically, covers/default.svg otherwise */
const COV={};const addCov=m=>Object.entries(m||{}).forEach(([k,v])=>COV[k.toLowerCase()]=v);
addCov(window.COVERS);if(!Object.keys(COV).length)fetch(SITE.coversDir+'/covers.json').then(r=>r.ok?r.json():{}).then(addCov).catch(()=>{});
const coverUrl=t=>COV[t.toLowerCase()]?`${SITE.coversDir}/${encodeURIComponent(COV[t.toLowerCase()])}`:`${SITE.coversDir}/default.svg`;
/* player */
const seek=$('#seek'),fmt=t=>{if(!isFinite(t))return'0:00';t=Math.floor(t);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
let seeking=false;const setP=()=>seek.style.setProperty('--p',seek.value/10+'%');
function play(i){cur=i;const s=songs[i];pl.src=`${SITE.musicDir}/${encodeURIComponent(s.file)}`;pl.play();$('#np').classList.add('show');
 $('#npt').textContent=s.title;$('#npn').textContent=`${i+1} / ${songs.length}`;
 const im=$('#npimg');im.onerror=()=>{im.onerror=null;im.src=`${SITE.coversDir}/default.svg`};im.src=coverUrl(s.title);
 seek.value=0;setP();$('#tm').textContent='0:00';$('#dur').textContent='0:00';
 $$('#songs li').forEach((l,j)=>l.classList.toggle('on',j===i))}
const nextIdx=()=>shuf?Math.floor(Math.random()*songs.length):(cur+1)%songs.length;
loadSongs().then(list=>{songs=list;const ul=$('#songs');
 if(!songs.length){ul.innerHTML='<li style="cursor:default"><span>no songs found — put .mp3 files next to index.html and run update.bat</span></li>';return}
 songs.forEach((s,i)=>{const li=document.createElement('li');const b=document.createElement('b');b.textContent=s.title;
  const n=document.createElement('small');n.textContent=String(i+1).padStart(2,'0');li.append(b,n);li.onclick=()=>play(i);ul.append(li)})});
pl.onended=()=>{if(loop)return play(cur);if(!auto||!songs.length)return;play(nextIdx())};
pl.onloadedmetadata=()=>$('#dur').textContent=fmt(pl.duration);
pl.ontimeupdate=()=>{if(!seeking&&pl.duration){seek.value=pl.currentTime/pl.duration*1000;setP()}$('#tm').textContent=fmt(pl.currentTime)};
pl.onplay=()=>$('#pp').textContent='❚❚';pl.onpause=()=>$('#pp').textContent='▶';
$('#pp').onclick=()=>pl.paused?pl.play():pl.pause();
$('#next').onclick=()=>{if(songs.length)play(nextIdx())};
$('#prev').onclick=()=>{if(!songs.length)return;if(pl.currentTime>3)pl.currentTime=0;else play((cur-1+songs.length)%songs.length)};
seek.oninput=()=>{seeking=true;setP();if(pl.duration)$('#tm').textContent=fmt(seek.value/1000*pl.duration)};
seek.onchange=()=>{if(pl.duration)pl.currentTime=seek.value/1000*pl.duration;seeking=false};
const tog=(id,fn)=>$(id).onclick=e=>{e.target.classList.toggle('on');fn(e.target.classList.contains('on'))};
tog('#loop',v=>loop=v);tog('#auto',v=>auto=v);tog('#shuf',v=>shuf=v);
/* random sketches: random pictures from /images, scattered at random spots, white paper removed so they sit on the page; click one to swap it */
const isImg=f=>/\.(jpe?g|jfif|pjpeg|png|gif|webp|avif|bmp|svg)$/i.test(f);
loadList(SITE.imagesDir,'images.json',isImg,'IMAGES').then(list=>{
 const box=$('#sketches');if(!list.length){box.hidden=true;return}
 const src=f=>`${SITE.imagesDir}/${encodeURIComponent(f)}`,tilt=()=>(Math.random()*10-5).toFixed(1)+'deg';
 const cut=url=>new Promise(res=>{const i=new Image();i.onload=()=>{try{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;let sum=0;for(let k=0;k<p.length;k+=4)sum+=(p[k]+p[k+1]+p[k+2])/3;
  if(sum/(p.length/4)<110){res({u:url,raw:true});return}
  for(let k=0;k<p.length;k+=4){const m=Math.min(p[k],p[k+1],p[k+2]),l=(p[k]+p[k+1]+p[k+2])/3,t=Math.max(0,(130-l)/130)*.92;
   p[k]+=(235-p[k])*t;p[k+1]+=(235-p[k+1])*t;p[k+2]+=(235-p[k+2])*t;p[k+3]=Math.min(255,(255-m)*1.8)}
  x.putImageData(d,0,0);res({u:c.toDataURL('image/png'),raw:false})}catch(e){res({u:url,raw:true})}};i.onerror=()=>res({u:url,raw:true});i.src=url});
 const set=(im,f)=>cut(src(f)).then(r=>{im.classList.toggle('raw',r.raw);im.onload=()=>spot(im,+im.dataset.i);im.src=r.u;im.style.opacity=innerWidth>1000?1:.5});
 const n=SITE.sketchCount>0?Math.min(SITE.sketchCount,list.length):list.length;
 const shown=[...list].sort(()=>Math.random()-.5).slice(0,n);
 const side=Math.random()<.5?0:1;
 const spot=(im,i)=>{const W=innerWidth,H=Math.max(document.documentElement.scrollHeight,innerHeight),M=$('main').getBoundingClientRect(),w=im.offsetWidth||140,h=im.offsetHeight||220,r=(a,b)=>a+Math.random()*Math.max(0,b-a);
  let x;if(M.left>=w+30){const gap=20;x=i%2?M.right+gap:M.left-gap-w}else x=r(0,W-w);
  const rows=Math.ceil(n/2),row=Math.floor(i/2),last=rows<=2?(H-h)/2:H-h-60;let y=rows>1?90+row*(last-90)/(rows-1):90;
  y=Math.min(Math.max(90,y),H-h-12);
  im.style.setProperty('--l',Math.round(x)+'px');im.style.setProperty('--t',Math.round(y)+'px');im.style.setProperty('--rot',(Math.random()*8-4).toFixed(1)+'deg')};
 shown.forEach((f,i)=>{const im=new Image();im.alt='';im.dataset.i=i;spot(im,i);set(im,f);
  im.onclick=()=>{const pool=list.filter(x=>!shown.includes(x));if(!pool.length)return;const nx=pool[Math.floor(Math.random()*pool.length)];shown[i]=nx;
   im.style.opacity=0;setTimeout(()=>{spot(im,i);set(im,nx)},300)};
  box.append(im)});{let t;const re=()=>$$('#sketches img').forEach((im,i)=>spot(im,i));addEventListener('load',re);addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(re,250)})}});
/* volume */
let vol=.55;pl.volume=vol;
const setVol=d=>{vol=Math.min(1,Math.max(0,vol+d));pl.volume=vol;$('#vol').textContent=Math.round(vol*100)+'%'};
$('#vm').onclick=()=>setVol(-.05);$('#vp').onclick=()=>setVol(.05);
/* void box */
$('#bb').onclick=()=>{const t=$('#bt');if(!t.value.trim())return;t.classList.add('burning');
 setTimeout(()=>{t.value='';t.classList.remove('burning');$('#ash').textContent='...gone. the void took it. breathe.'},2200)};
$('#bc').onclick=()=>{$('#bt').value='';$('#ash').textContent='ready when you are.'};
/* moon */
function drawMoon(){const c=$('#mc'),x=c.getContext('2d'),r=100,cx=120,cy=120;
 const days=(Date.now()-Date.UTC(2000,0,6,18,14))/864e5,ph=((days%29.530588)+29.530588)%29.530588/29.530588;
 const names=['new moon','waxing crescent','first quarter','waxing gibbous','full moon','waning gibbous','last quarter','waning crescent'];
 $('#mname').textContent=names[Math.round(ph*8)%8];
 x.clearRect(0,0,240,240);x.fillStyle='#1a1a1a';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
 x.fillStyle='#ececec';const k=Math.cos(ph*2*Math.PI),waxing=ph<.5;
 x.beginPath();x.arc(cx,cy,r,-Math.PI/2,Math.PI/2,!waxing);
 x.ellipse(cx,cy,Math.abs(k)*r,r,0,Math.PI/2,-Math.PI/2,waxing?k<0:k>0);x.fill()}
/* terminal */
const cmds={help:()=>'commands: help, about, songs, links, moon, whoami, clear, date',
 about:()=>`${SITE.name} // static & noise`,whoami:()=>`${SITE.name}@void`,date:()=>new Date().toString(),
 songs:()=>songs.length?songs.map((s,i)=>`${i+1}. ${s.title}`).join('\n'):'no songs loaded',
 links:()=>SOCIAL.map(s=>`${s.name}: ${s.url||s.copy}`).join('\n'),
 moon:()=>$('#mname').textContent||'open the moon window first',
 clear:()=>{$('#out').textContent='';return ''}};
$('#cmd').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const v=e.target.value.trim();e.target.value='';
 const o=$('#out'),f=cmds[v];o.textContent+=`\n${SITE.name}@void:~$ ${v}\n`+(v?(f?f():`command not found: ${v}`):'');$('#term').scrollTop=1e9});
