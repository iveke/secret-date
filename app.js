const s1=document.getElementById('s1'),s2=document.getElementById('s2'),s3=document.getElementById('s3'),s4=document.getElementById('s4');
const yesBtn=document.getElementById('yesBtn'),noBtn=document.getElementById('noBtn'),toDateBtn=document.getElementById('toDateBtn'),finBtn=document.getElementById('finBtn');
const items=document.querySelectorAll('.item'),dPick=document.getElementById('dPick'),tPick=document.getElementById('tPick'),sumBox=document.getElementById('sumBox');

// Локальная дата: valueAsDate работает в UTC и ночью показывал бы не тот день
const isoDay=shift=>{const d=new Date();d.setDate(d.getDate()+shift);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
dPick.min=isoDay(0);dPick.value=isoDay(1);

function moveNo(){
  const x=Math.max(15,Math.random()*(window.innerWidth-noBtn.offsetWidth-20));
  const y=Math.max(15,Math.random()*(window.innerHeight-noBtn.offsetHeight-20));
  noBtn.style.position='fixed';noBtn.style.left=x+'px';noBtn.style.top=y+'px';
}
noBtn.addEventListener('mouseover',moveNo);
noBtn.addEventListener('touchstart',e=>{e.preventDefault();moveNo()});
noBtn.addEventListener('click',e=>{e.preventDefault();moveNo()});

yesBtn.addEventListener('click',()=>{noBtn.style.display='none';s1.classList.remove('active');s2.classList.add('active')});

items.forEach(el=>{
  const toggle=()=>el.setAttribute('aria-checked',el.classList.toggle('checked'));
  el.addEventListener('click',toggle);
  el.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
});

toDateBtn.addEventListener('click',()=>{s2.classList.remove('active');s3.classList.add('active')});

// ---------- План: сохраняется на телефоне, поэтому таймер переживает закрытие страницы ----------
const KEY='secret-date-plan',DAY=864e5;
const $=id=>document.getElementById(id);
const show=s=>{[s1,s2,s3,s4].forEach(x=>x.classList.toggle('active',x===s))};
const planTime=p=>new Date(p.date+'T'+p.time).getTime(); // местное время
const store={
  save(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}},
  load(){
    try{
      const p=JSON.parse(localStorage.getItem(KEY));
      const ok=p&&/^\d{4}-\d\d-\d\d$/.test(p.date)&&/^\d\d:\d\d$/.test(p.time)&&Array.isArray(p.picks);
      return ok&&planTime(p)>Date.now()-DAY?p:null; // через сутки после встречи всё начинается заново
    }catch{return null}
  }
};

let ticker;
const plural=(n,[one,few,many])=>{const d=n%10,h=n%100;return d===1&&h!==11?one:d>1&&d<5&&(h<12||h>14)?few:many};
function startTimer(target){
  clearInterval(ticker);
  const tick=()=>{
    const left=Math.max(0,Math.ceil((target-Date.now())/1000));
    $('tiles').hidden=!left;
    $('timerTitle').textContent=left?'До встречи:':'Пора! Я уже жду 💙';
    if(!left){clearInterval(ticker);return}
    [['D',Math.floor(left/86400),['день','дня','дней']],['H',Math.floor(left/3600)%24,['час','часа','часов']],
     ['M',Math.floor(left/60)%60,['минута','минуты','минут']],['S',left%60,['секунда','секунды','секунд']]]
      .forEach(([k,n,w])=>{$('t'+k).textContent=n;$('l'+k).textContent=plural(n,w)});
  };
  ticker=setInterval(tick,1000);tick();
}

function showPlan(p){
  const chosen=[...items].filter((_,i)=>p.picks.includes(i)).map(el=>'• '+el.dataset.val);
  sumBox.innerHTML='<strong>📅 Когда:</strong> '+p.date.split('-').reverse().join('.')+' в '+p.time+'<br><br><strong>🎯 Программа:</strong><br>'+(chosen.length?chosen.join('<br>'):'• Сюрприз на моё усмотрение 😉')+'<br><br><strong>👗 Дресс-код:</strong> Твоя улыбка и тёплая одежда';
  startTimer(planTime(p));show(s4);
}

[dPick,tPick].forEach(el=>el.addEventListener('input',()=>tPick.setCustomValidity('')));
finBtn.addEventListener('click',()=>{
  dPick.required=tPick.required=true;
  const p={date:dPick.value,time:tPick.value.slice(0,5),picks:[...items].flatMap((el,i)=>el.classList.contains('checked')?[i]:[])};
  tPick.setCustomValidity(p.date&&p.time&&planTime(p)<=Date.now()?'Это время уже прошло, выбери попозже 😉':'');
  if(!dPick.reportValidity()||!tPick.reportValidity())return;
  store.save(p);showPlan(p);confetti();openMail();
});
$('editBtn').addEventListener('click',()=>{clearInterval(ticker);show(s2)});

const saved=store.load();
if(saved){
  items.forEach((el,i)=>{const on=saved.picks.includes(i);el.classList.toggle('checked',on);el.setAttribute('aria-checked',on)});
  dPick.value=saved.date;tPick.value=saved.time;showPlan(saved);
}

// ---------- Письмо ----------
const LETTER=`Наташ, секретная часть плана: будет один маленький сюрприз 🎁
Какой — не скажу. Узнаешь при встрече 😉

Подсказка: травоядным он не достанется. Их мы в этот день только чмырим, строго по программе 🌿😏

До встречи 💙`;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mailBox=$('mailBox');
const openMail=()=>{if(!mailBox.open)mailBox.showModal()};
$('mailOpen').addEventListener('click',openMail);
$('mailClose').addEventListener('click',()=>mailBox.close());
mailBox.addEventListener('click',e=>{if(e.target===mailBox)mailBox.close()}); // нажатие мимо письма
$('envelope').addEventListener('click',()=>{
  const env=$('envelope');
  if(env.classList.contains('open'))return;
  env.classList.add('open');
  setTimeout(()=>{env.hidden=true;$('mailHint').hidden=true;$('letter').hidden=false;typeLetter()},calm?0:1700);
});
function typeLetter(){
  const chars=Array.from(LETTER),t0=performance.now();
  let skip=calm;
  // невидимый остаток сразу занимает место, поэтому карточка не прыгает
  const put=n=>{$('typed').textContent=chars.slice(0,n).join('');$('rest').textContent=chars.slice(n).join('')};
  $('letter').addEventListener('click',()=>{skip=true});
  put(0);
  const id=setInterval(()=>{
    const n=skip?chars.length:Math.min(chars.length,Math.floor((performance.now()-t0)/50));
    put(n);if(n===chars.length)clearInterval(id);
  },50);
}

function confetti(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const c=document.getElementById('confetti'),ctx=c.getContext('2d');
  c.width=innerWidth;c.height=innerHeight;
  const cols=['#60a5fa','#f472b6','#22c55e','#3b82f6','#f9a8d4'];
  let pts=Array.from({length:160},(_,i)=>({x:Math.random()*c.width,y:-Math.random()*c.height,w:Math.random()*10+5,h:Math.random()*10+5,col:cols[i%cols.length],sp:Math.random()*180+160,a:Math.random()*6}));
  let last=performance.now();
  (function loop(now){
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    ctx.clearRect(0,0,c.width,c.height);
    pts=pts.filter(p=>p.y<c.height+20);
    for(const p of pts){p.y+=p.sp*dt;p.a+=2*dt;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.col;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore()}
    if(pts.length)requestAnimationFrame(loop);
  })(last);
}
