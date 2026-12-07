(async()=>{
const NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id);
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const PLACEHOLDER='icons/placeholder.png';
let DATA;
try{
  const r=await fetch('plots.json');
  if(!r.ok)throw new Error(r.status);
  DATA=await r.json();
}catch(err){
  $('err').textContent='Could not load plots.json. If you opened index.html straight from your computer, run a local web server instead (see the README).';
  $('err').hidden=false;
  return;
}
/* Load every icon first so each one can be scaled to fit inside its circle */
const loaded={};
const loadIcon=src=>loaded[src]||(loaded[src]=new Promise(res=>{const i=new Image();i.onload=()=>res({src,w:i.naturalWidth,h:i.naturalHeight});i.onerror=()=>res(null);i.src=src}));
const fallback=(await loadIcon(PLACEHOLDER))||{src:PLACEHOLDER,w:1,h:1};
await Promise.all(DATA.map(async d=>{d.ic=(await loadIcon(d.icon||PLACEHOLDER))||fallback}));
const MODES={regular:{R:80,GX:36,GY:210},compact:{R:46,GX:30,GY:110}};
let mode='regular',R=46,sel=null,term='';
const by={},kids={};
DATA.forEach(d=>{by[d.id]=d;kids[d.id]=[]});
DATA.forEach(d=>{if(d.parent)kids[d.parent].push(d.id)});
const rootId=DATA.find(d=>!d.parent).id;

/* Tidy top-down tree: leaves take consecutive slots, parents sit above the middle of their children */
function render(){
  const m=MODES[mode];R=m.R;
  let slot=0;
  (function place(id,depth){
    const n=by[id],c=kids[id];
    if(!c.length){n.x=slot++*(2*R+m.GX)}
    else{c.forEach(k=>place(k,depth+1));n.x=(by[c[0]].x+by[c[c.length-1]].x)/2}
    n.y=depth*m.GY;
  })(rootId,0);
  $('edges').textContent='';$('nodes').textContent='';
  $('nodes').classList.toggle('reg',mode==='regular');
  DATA.forEach(d=>{if(d.parent){const p=by[d.parent];d.edge=el('line',{class:'edge',x1:p.x,y1:p.y,x2:d.x,y2:d.y},$('edges'))}});
  DATA.forEach(d=>{
    const g=d.g=el('g',{class:'node','data-id':d.id,transform:`translate(${d.x} ${d.y})`},$('nodes'));
    el('circle',{r:R},g);
    if(mode==='regular'){
      /* Largest rectangle with the icon's proportions that fits inside the circle, with a little margin */
      const ic=d.ic;
      const fw=2*R/Math.hypot(1,ic.h/ic.w)*.86,fh=fw*ic.h/ic.w;
      el('image',{href:ic.src,x:-fw/2,y:-fh/2,width:fw,height:fh},g);
      const t=el('text',{y:R+22},g);t.style.fontSize='14px';t.textContent=d.name;
    }else{
      const lines=d.name.length>9&&d.name.includes(' ')?d.name.split(' '):[d.name];
      const t=el('text',{},g);
      t.style.fontSize=(Math.max(...lines.map(l=>l.length))>9?10.5:12)+'px';
      lines.forEach((l,i)=>{const s=el('tspan',{x:0,dy:i?'1.1em':(0.35-(lines.length-1)*0.55)+'em'},t);s.textContent=l});
    }
  });
  paint();
}

/* View: pan and zoom */
const stage=$('stage'),world=$('world'),view={x:0,y:0,k:1};
function apply(){
  world.style.transform=`translate(${view.x}px,${view.y}px) scale(${view.k})`;
  stage.style.backgroundSize=`${32*view.k}px ${32*view.k}px`;
  grid();
}
/* Slow drift of the background grid to the right. The offset is counted in grid cells (.25 per second), so it stays consistent while zooming. */
let drift=0,last=null;
function grid(){stage.style.backgroundPosition=`${view.x+drift*32*view.k}px ${view.y}px`}
function tick(t){
  if(last!==null){drift=(drift+Math.min(t-last,100)/1000*.25)%1;grid()}
  last=t;requestAnimationFrame(tick);
}
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)requestAnimationFrame(tick);
function zoomAt(cx,cy,f){
  const r=stage.getBoundingClientRect(),mx=cx-r.left,my=cy-r.top;
  const k=Math.min(2.5,Math.max(.15,view.k*f)),s=k/view.k;
  view.x=mx-(mx-view.x)*s;view.y=my-(my-view.y)*s;view.k=k;
}
function fit(){
  const xs=DATA.map(d=>d.x),ys=DATA.map(d=>d.y);
  const x0=Math.min(...xs)-R,x1=Math.max(...xs)+R,y0=Math.min(...ys)-R,y1=Math.max(...ys)+R+(mode==="regular"?34:0);
  const w=stage.clientWidth,h=stage.clientHeight;
  view.k=Math.min(1,(w-60)/(x1-x0),(h-130)/(y1-y0));
  view.x=w/2-(x0+x1)/2*view.k;view.y=(h+50)/2-(y0+y1)/2*view.k;apply();
}
function centerOn(d){
  const w=stage.clientWidth,h=stage.clientHeight,wide=innerWidth>600;
  view.x=(wide?(w-320)/2:w/2)-d.x*view.k;view.y=(wide?h/2:h*.28)-d.y*view.k;apply();
}

const ptrs=new Map();let moved=0,downNode=null;
stage.addEventListener('pointerdown',e=>{
  stage.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1){moved=0;downNode=e.target.closest('.node')}else moved=99;
});
stage.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;
  const nx=e.clientX,ny=e.clientY;
  if(ptrs.size===1){moved+=Math.abs(nx-p.x)+Math.abs(ny-p.y);view.x+=nx-p.x;view.y+=ny-p.y}
  else if(ptrs.size===2){
    const o=[...ptrs.entries()].find(([id])=>id!==e.pointerId)[1];
    const d0=Math.hypot(p.x-o.x,p.y-o.y)||1,d1=Math.hypot(nx-o.x,ny-o.y);
    const cx=(nx+o.x)/2,cy=(ny+o.y)/2;
    zoomAt(cx,cy,d1/d0);view.x+=cx-(p.x+o.x)/2;view.y+=cy-(p.y+o.y)/2;
  }
  p.x=nx;p.y=ny;apply();
});
const end=e=>{
  if(!ptrs.delete(e.pointerId))return;
  if(ptrs.size===0&&e.type==='pointerup'&&moved<6)select(downNode?downNode.dataset.id:null);
};
stage.addEventListener('pointerup',end);
stage.addEventListener('pointercancel',end);
stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015));apply()},{passive:false});

/* Selection and info panel */
/* Seconds to a readable duration, e.g. 165 becomes "2m 45s" */
function fmt(s){
  if(typeof s!=='number')return 'Unknown';
  if(s<=0)return '0s';
  const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=Math.round(s%60);
  return [h&&h+'h',m&&m+'m',r&&r+'s'].filter(Boolean).join(' ');
}
function paint(){
  const path=new Set();
  for(let n=sel&&by[sel];n;n=by[n.parent])path.add(n.id);
  $('nodes').classList.toggle('has',!!sel);$('edges').classList.toggle('has',!!sel);
  DATA.forEach(d=>{
    d.g.classList.toggle('sel',d.id===sel);d.g.classList.toggle('on',path.has(d.id));
    d.g.classList.toggle('hit',!!term&&(d.name.toLowerCase().includes(term)||(d.builds||[]).some(b=>b.toLowerCase().includes(term))));
    if(d.edge)d.edge.classList.toggle('on',path.has(d.id));
  });
  return path;
}
function select(id){
  sel=id;const path=paint();
  $('panel').classList.toggle('open',!!id);
  if(!id)return;
  const d=by[id];
  $('crumb').textContent=[...path].reverse().map(i=>by[i].name).join(' › ');
  $('pname').textContent=d.name;
  $('picon').src=d.ic.src;$('picon').alt=d.name+' icon';
  const ul=$('pbuilds');ul.textContent='';
  (d.builds&&d.builds.length?d.builds:['Nothing listed yet']).forEach(b=>{const li=document.createElement('li');li.textContent=b;ul.appendChild(li)});
  /* Total time = this plot plus every plot above it, back to the top plot */
  const times=[...path].map(i=>by[i].time);
  const total=times.every(t=>typeof t==='number')?times.reduce((a,b)=>a+b,0):null;
  $('ptime').textContent=fmt(d.time)+(total===null||path.size===1?'':' ('+fmt(total)+' total)');
  $('pdesc').textContent=d.desc||'No description yet.';
}
$('close').addEventListener('click',()=>select(null));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){select(null);$('res').hidden=true}});

/* Search */
const q=$('q');
const res=$('res'),has=(s,t)=>s.toLowerCase().includes(t);
/* Each result is a plot whose name matches, or an item a plot can build */
function results(t){
  const out=[];
  DATA.forEach(d=>{
    if(has(d.name,t))out.push({d,title:d.name,sub:d.parent?'Built in '+by[d.parent].name:'Plot'});
    (d.builds||[]).forEach(b=>{if(has(b,t))out.push({d,title:b,sub:'Built in '+d.name})});
  });
  return out;
}
function showResults(){
  res.textContent='';
  if(!term){res.hidden=true;return}
  const list=results(term);
  if(!list.length){const n=document.createElement('div');n.className='none';n.textContent='No plots or items match';res.appendChild(n)}
  list.forEach(r=>{
    const b=document.createElement('button');b.type='button';b.textContent=r.title;
    const s=document.createElement('span');s.className='rs';s.textContent=r.sub;b.appendChild(s);
    b.addEventListener('click',()=>{select(r.d.id);centerOn(r.d);res.hidden=true});
    res.appendChild(b);
  });
  res.hidden=false;
}
q.addEventListener('input',()=>{term=q.value.trim().toLowerCase();paint();showResults()});
q.addEventListener('focus',showResults);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.sw'))res.hidden=true});
q.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  const r=term&&results(term)[0];
  if(r){select(r.d.id);centerOn(r.d);res.hidden=true}
});

/* Compact and Regular modes */
function setMode(m){
  if(m===mode)return;
  mode=m;
  $('mCompact').setAttribute('aria-pressed',m==='compact');
  $('mRegular').setAttribute('aria-pressed',m==='regular');
  render();fit();
}
$('mCompact').addEventListener('click',()=>setMode('compact'));
$('mRegular').addEventListener('click',()=>setMode('regular'));
$('fit').addEventListener('click',fit);
render();fit();
})();
