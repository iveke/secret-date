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

finBtn.addEventListener('click',()=>{
  const chosen=[];
  items.forEach(el=>{if(el.classList.contains('checked'))chosen.push('• '+el.dataset.val)});
  let dStr='Когда скажешь';
  if(dPick.value){const p=dPick.value.split('-');dStr=p[2]+'.'+p[1]+'.'+p[0]}
  const tStr=tPick.value?' в '+tPick.value:'';
  sumBox.innerHTML='<strong>📅 Когда:</strong> '+dStr+tStr+'<br><br><strong>🎯 Программа:</strong><br>'+(chosen.length?chosen.join('<br>'):'• Сюрприз на моё усмотрение 😉')+'<br><br><strong>👗 Дресс-код:</strong> Твоя улыбка и тёплая одежда';
  s3.classList.remove('active');s4.classList.add('active');confetti();
});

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
