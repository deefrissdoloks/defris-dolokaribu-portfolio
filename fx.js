(()=>{
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
// moving graph network
const c=$('#net'),x=c.getContext('2d'),m={x:-999,y:-999};let W,H,P=[];
const size=()=>{W=c.width=innerWidth;H=c.height=innerHeight;P=Array.from({length:Math.min(110,W*H/13000|0)},(_,i)=>({x:Math.random()*W,y:Math.random()*H,a:(Math.random()-.5)*.6,b:(Math.random()-.5)*.6,c:['#ff7a59','#ffc24b','#c06cff'][i%3]}))};
addEventListener('resize',size);addEventListener('pointermove',e=>{m.x=e.clientX;m.y=e.clientY});size();
function draw(t){x.clearRect(0,0,W,H);
P.forEach((p,i)=>{p.x=(p.x+p.a+W)%W;p.y=(p.y+p.b+H)%H;
for(let j=i+1;j<P.length;j++){const q=P[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<140){x.globalAlpha=(1-d/140)*.45;x.strokeStyle=p.c;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke();
if((i+j)%17==0){const k=(t/1800+i*.13)%1;x.globalAlpha=.9;x.fillStyle='#ffe7b8';x.fillRect(p.x+(q.x-p.x)*k-2,p.y+(q.y-p.y)*k-2,4,4)}}}
const d=Math.hypot(p.x-m.x,p.y-m.y);if(d<190){x.globalAlpha=1-d/190;x.strokeStyle='#ffc24b';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(m.x,m.y);x.stroke()}
x.globalAlpha=.85;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,2.2,0,7);x.fill()});
if(!still)requestAnimationFrame(draw)}
draw(0);
// console
const C={help:'about · focus · pkm · book · contact',about:'Defris Doloksaribu, D3 Computer Technology student at Institut Teknologi Del.',focus:'DevOps, Networking, Backend, IoT & Mobile.',pkm:'Member of the PkM team that brought an ATS hybrid energy system to the Tornauli Livestock Group.',book:'Member of the team that produced a 235-page graph theory book.',contact:'defrisdoloksaribu@gmail.com'};
let T;const run=k=>{k=k.trim().toLowerCase();const s='$ '+k+'\n'+(C[k]||'Command not found. Try "help".'),o=$('#con-out');let i=0;clearInterval(T);T=setInterval(()=>{o.textContent=s.slice(0,i+=2);if(i>=s.length)clearInterval(T)},15)};
document.querySelectorAll('.cmds button').forEach(b=>b.onclick=()=>run(b.textContent));
$('#con-in').onkeydown=e=>{if(e.key=='Enter'){run(e.target.value);e.target.value=''}};
// four basics
const F=[['DevOps Engineering','From commit to a running service, automatically.',['CI/CD with GitHub Actions','Docker and Kubernetes','Monitoring with Prometheus and Grafana']],
['Network Engineering','Connecting machines securely and reliably.',['TCP/IP and DNS services','WireGuard VPN','Labs with OpenStack and PNETLab']],
['Backend Development','The APIs and data behind an application.',['Python and FastAPI','PostgreSQL and SQL','API integration']],
['IoT & Mobile','Physical devices connected to software.',['Sensors and microcontrollers','Messaging and web dashboards','Mobile monitoring and control']]];
const B=[...document.querySelectorAll('.core-tabs button')];let k=0,auto;
const show=n=>{k=n;const f=F[n];B.forEach((b,i)=>b.classList.toggle('on',i==n));$('#core-n').textContent='0'+(n+1);$('#core-t').textContent=f[0];$('#core-d').textContent=f[1];$('#core-l').innerHTML=f[2].map(v=>'<li>'+v+'</li>').join('');const o=$('.core-out');o.classList.remove('pop');void o.offsetWidth;o.classList.add('pop')};
B.forEach((b,i)=>b.onclick=()=>{clearInterval(auto);show(i)});show(0);if(!still)auto=setInterval(()=>show((k+1)%4),4500);
// reveal + tilt
document.documentElement.classList.add('js');
const io=new IntersectionObserver(a=>a.forEach(e=>e.isIntersecting&&e.target.classList.add('in')),{threshold:.08});
document.querySelectorAll('[data-r]').forEach(e=>io.observe(e));
if(!still)document.querySelectorAll('.area-card').forEach(e=>{e.onpointermove=v=>{const r=e.getBoundingClientRect();e.style.transform=`perspective(900px) rotateY(${((v.clientX-r.left)/r.width-.5)*6}deg) rotateX(${(.5-(v.clientY-r.top)/r.height)*6}deg)`};e.onpointerleave=()=>e.style.transform=''});
})();
(()=>{
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const L=[...document.querySelectorAll('.layer')];let k=0,hold=false;
const on=i=>{k=i;L.forEach((e,j)=>e.classList.toggle('on',i===j))};on(0);
L.forEach((e,i)=>{e.onpointerenter=e.onfocus=()=>{hold=true;on(i)};e.onpointerleave=e.onblur=()=>hold=false;e.onclick=()=>{document.querySelectorAll('.core-tabs button')[i].click();document.querySelector('.core').scrollIntoView({behavior:'smooth',block:'center'})}});
if(!still)setInterval(()=>hold||on((k+1)%4),2400);
// flowing data streams
const c=document.querySelector('#stream'),x=c.getContext('2d'),col=['#ff7a59','#ffc24b','#c06cff','#ff5fa8'];let W,H;
const size=()=>{W=c.width=innerWidth;H=c.height=innerHeight};size();addEventListener('resize',()=>{size();still&&draw(0)});
const y=(u,i,t)=>H*(.1+i*.16)+Math.sin(u/230+i*1.7+t)*55+Math.sin(u/97-t*1.4+i)*18;
function draw(ms){const t=ms/2600;x.clearRect(0,0,W,H);x.font='12px monospace';
for(let i=0;i<6;i++){const s=col[i%4];x.strokeStyle=x.fillStyle=s;x.globalAlpha=.16;x.beginPath();for(let u=0;u<=W+20;u+=20)x.lineTo(u,y(u,i,t));x.stroke();
for(let p=0;p<4;p++){const head=(ms*(.07+i*.012)+p*(W+200)/4+i*137)%(W+200)-100;for(let n=0;n<16;n++){const u=head-n*7;x.globalAlpha=(1-n/16)*.8;x.fillRect(u,y(u,i,t)-1.5,5,3)}x.globalAlpha=.55;x.fillText((p+i)%2?'1011':'0110',head+10,y(head,i,t)-6)}}
if(!still)requestAnimationFrame(draw)}
requestAnimationFrame(draw);
})();
(()=>{
// floating servers
const box=document.createElement('div');box.id='servers';box.setAttribute('aria-hidden','true');
const rack='<svg viewBox="0 0 90 110" fill="#1d1230" stroke="#8f62c9" stroke-width="2">'+[0,1,2].map(i=>`<rect x="4" y="${6+i*34}" width="82" height="28" rx="6"/><path d="M38 ${20+i*34}h36"/><circle cx="17" cy="${20+i*34}" r="3.5" fill="#ffc24b" stroke="none" style="animation-delay:${i*.4}s"/><circle cx="28" cy="${20+i*34}" r="3.5" fill="#ff7a59" stroke="none" style="animation-delay:${i*.7}s"/>`).join('')+'</svg>';
box.innerHTML=[[4,18,90],[86,12,70],[72,70,110],[12,76,64],[47,8,48],[93,48,56],[38,86,76]].map(([l,t,w],i)=>rack.replace('<svg',`<svg width="${w}" style="left:${l}%;top:${t}%;animation-delay:-${i*1.3}s"`)).join('');
document.body.prepend(box);
// floating 4-layer icon
const N=['DevOps','Networking','Backend','IoT & Mobile'],C=['#ffc24b','#ff7a59','#c06cff','#ff5fa8'];
const g=document.createElement('button');g.type='button';g.className='gem say';g.setAttribute('aria-label','My four focus areas');
g.innerHTML=C.map((c,i)=>`<i style="--i:${i};--c:${c}"></i>`).join('')+'<span class="gem-tip">DevOps</span>';
document.body.append(g);let k=0;
setInterval(()=>{k=(k+1)%4;g.querySelector('.gem-tip').textContent=N[k]},2000);
setTimeout(()=>g.classList.remove('say'),8000);
g.onclick=()=>{document.querySelectorAll('.core-tabs button')[k].click();document.querySelector('.core').scrollIntoView({behavior:'smooth',block:'center'})};
})();
(()=>{
// falling data columns
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';document.body.prepend(c);
const x=c.getContext('2d');let W,H,D;
const size=()=>{W=c.width=innerWidth;H=c.height=innerHeight;D=Array.from({length:Math.ceil(W/64)},(_,i)=>({x:i*64+20,y:Math.random()*H,v:30+Math.random()*55}))};size();addEventListener('resize',size);
let last=0;const draw=ms=>{const dt=Math.min(ms-last,50)/1000;last=ms;x.clearRect(0,0,W,H);x.font='12px monospace';
D.forEach((d,i)=>{d.y=(d.y+d.v*dt)%(H+200);for(let n=0;n<10;n++){x.fillStyle=`rgba(192,140,255,${n?.2-n*.018:.45})`;x.fillText((i*7+n*3+(ms/500|0))%3?'0':'1',d.x,d.y-n*16)}});
if(!still)requestAnimationFrame(draw)};requestAnimationFrame(draw);
})();
