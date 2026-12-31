/* Animated form demos for the gym tracker: a jointed figure drawn in SVG, frame by frame.
 * Every move has a "do" and a "dont" loop. Poses only live here; names and cues are in tracker.js.
 * The working muscles are drawn on the figure and light up. No outside images or video are used. */
"use strict";
(() => {
/* ---------- geometry: 2-bone IK, side + front views ---------- */
const GY=230,LN={to:50,nk:15,hr:11,ua:28,fa:26,th:40,sh:38,ft:13},RD=Math.PI/180;
const dv=a=>[Math.cos(a*RD),Math.sin(a*RD)];
const ad=(p,v,k=1)=>[p[0]+v[0]*k,p[1]+v[1]*k];
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/RD;
const lerp=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const unit=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
const r1=v=>Math.round(v*10)/10;
function ik(A,T,a,b,s){const dx=T[0]-A[0],dy=T[1]-A[1];let d=Math.hypot(dx,dy);const base=Math.atan2(dy,dx);d=Math.min(Math.max(d,Math.abs(a-b)+.5),a+b-.01);const off=Math.acos(Math.min(1,Math.max(-1,(a*a+d*d-b*b)/(2*a*d))));const g=base+s*off;return[[A[0]+a*Math.cos(g),A[1]+a*Math.sin(g)],[A[0]+d*Math.cos(base),A[1]+d*Math.sin(base)]]}
const KEEP=new Set(['eb','ebf','kn','knf','fd','view','el','er','kl','kr','back','nf','step']);
function mix(a,b,k){if(typeof a=='number'&&typeof b=='number')return a+(b-a)*k;if(Array.isArray(a)&&Array.isArray(b))return a.map((v,i)=>mix(v,b[i],k));if(a&&b&&typeof a=='object'&&typeof b=='object'){const o={};for(const x in a)o[x]=KEEP.has(x)?a[x]:(x in b?mix(a[x],b[x],k):a[x]);for(const x in b)if(!(x in a))o[x]=b[x];return o}return k<.5?a:b}
function norm(p){const q=Object.assign({t:-90,c:0,ho:0,fd:90,fa:0,eb:1,kn:-1},p);if(!('ffa'in q))q.ffa=q.fa;if(!('ebf'in q))q.ebf=q.eb;if(!('knf'in q))q.knf=q.kn;if(!q.hf)q.hf=q.hn;if(!q.ff)q.ff=q.fn;if(q.kp&&!q.kpf)q.kpf=q.kp;if(!q.kp){delete q.kp;delete q.kpf}return q}
function solveSide(p){
  const H=p.hip,d=dv(p.t),n=[-d[1],d[0]],cs=p.fd<0?-1:1,N=ad(H,d,LN.to),M=ad(ad(H,d,LN.to/2),n,-p.c*cs);
  const q=u=>{const a=(1-u)**2,b=2*u*(1-u),e=u*u;return[a*H[0]+b*M[0]+e*N[0],a*H[1]+b*M[1]+e*N[1]]};
  const S=q(.88),tg=ang(M,N),hd=tg+p.ho,Hd=ad(N,dv(hd),LN.nk),fc=p.fq!=null?p.fq:hd+p.fd;
  const res=v=>v&&v.s?ad(S,v.s):v;
  const [eN,hN]=ik(S,res(p.hn),LN.ua,LN.fa,p.eb),[eF,hF]=ik(S,res(p.hf),LN.ua,LN.fa,p.ebf);
  let [kN,aN]=ik(H,p.fn,LN.th,LN.sh,p.kn),[kF,aF]=ik(H,p.ff,LN.th,LN.sh,p.knf);
  if(p.kp){kN=p.kp;aN=p.fn}if(p.kpf){kF=p.kpf;aF=p.ff}
  return{H,N,M,S,Hd,fc,eN,hN,eF,hF,kN,aN,kF,aF,q,front:[n[0]*cs,n[1]*cs],tN:ad(aN,dv(p.fa),LN.ft),tF:ad(aF,dv(p.ffa),LN.ft)};
}
function solveFront(p){
  const cx=p.cx??160,hy=p.hy??149,ln=p.lean||0,sh=p.shrug||0,u=dv(ln-90),pp=dv(ln);
  const H=[cx,hy],N=ad(H,u,LN.to),Sc=ad(N,u,-(6-sh));
  const SL=ad(Sc,pp,-21),SR=ad(Sc,pp,21),HL=ad(H,pp,-10),HR=ad(H,pp,10),Hd=ad(N,u,LN.nk+2);
  const [eL,hL]=ik(SL,p.hl,LN.ua,LN.fa,p.el??1),[eR,hR]=ik(SR,p.hr,LN.ua,LN.fa,p.er??-1);
  const aL=p.fl,aR=p.fr,kL=[(HL[0]+aL[0])/2,(HL[1]+aL[1])/2],kR=[(HR[0]+aR[0])/2,(HR[1]+aR[1])/2];
  return{H,N,SL,SR,HL,HR,Hd,eL,hL,eR,hR,kL,aL,kR,aR,u,pp,side:ad(ad(H,u,26),pp,15)};
}
/* ---------- drawing ---------- */
const P=(...a)=>a.map(v=>r1(v)).join(' ');
const F='var(--fig)',B='var(--fig2)',HOT='var(--hot)',MUS='var(--mus)',MUS2='var(--mus2)';
// tapered limb with round ends
function limb(a,b,ra,rb,fill){const u=unit(a,b),n=[-u[1],u[0]];return`<path d="M${P(...ad(a,n,ra))}L${P(...ad(b,n,rb))}A${P(rb,rb)} 0 0 0 ${P(...ad(b,n,-rb))}L${P(...ad(a,n,-ra))}A${P(ra,ra)} 0 0 0 ${P(...ad(a,n,ra))}Z" fill="${fill}"/>`}
// a muscle belly: a lens along a->b, bulging toward dir
function belly(a,b,dir,t0,t1,inn,out,fill,op=1){const p0=lerp(a,b,t0),p1=lerp(a,b,t1),m=lerp(p0,p1,.45);return`<path d="M${P(...ad(p0,dir,inn))}Q${P(...ad(m,dir,out*2-inn),...ad(p1,dir,inn))}Q${P(...ad(m,dir,-inn),...ad(p0,dir,inn))}Z" fill="${fill}"${op<1?` opacity="${op}"`:''}/>`}
const dot=(c,r,f,op=1)=>`<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${r1(r)}" fill="${f}"${op<1?` opacity="${op}"`:''}/>`;
function bell(c){return`<path d="M${P(c[0]-6,c[1]-6)}Q${P(c[0],c[1]-19,c[0]+6,c[1]-6)}" fill="none" stroke="var(--iron)" stroke-width="3.6" stroke-linecap="round"/><circle cx="${r1(c[0])}" cy="${r1(c[1]+2)}" r="10.5" fill="var(--iron)"/><circle cx="${r1(c[0])}" cy="${r1(c[1]+2)}" r="5" fill="var(--tape)"/><path d="M${P(c[0]-7,c[1]-1)}a8 8 0 0 1 7-5" fill="none" stroke="var(--shine)" stroke-width="1.8" stroke-linecap="round"/>`}
function bottle(c){return`<rect x="${r1(c[0]-4.5)}" y="${r1(c[1]-9)}" width="9" height="19" rx="3" fill="var(--water)"/><rect x="${r1(c[0]-2.2)}" y="${r1(c[1]-12.5)}" width="4.4" height="4" rx="1" fill="var(--water)"/>`}
// a dumbbell, seen from the side
function dumbbell(c){const x=c[0],y=c[1];return`<path d="M${P(x-10,y)}h20" stroke="var(--shine)" stroke-width="3.4" stroke-linecap="round"/>`+[[-13,11],[-9.5,15],[5.5,15],[9,11]].map(([o,h])=>`<rect x="${r1(x+o)}" y="${r1(y-h/2)}" width="4" height="${h}" rx="1.4" fill="var(--shine)" stroke="var(--cut)" stroke-width=".8"/>`).join('')}
function propSVG(pr,t){return(pr||[]).map(o=>{
  if(o.t=='box')return`<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${GY-o.y}" rx="4" fill="var(--prop)"/><rect x="${o.x}" y="${o.y}" width="${o.w}" height="7" rx="3.5" fill="var(--prop2)"/>`;
  if(o.t=='mat')return`<rect x="${o.x}" y="${GY-1}" width="${o.w}" height="5" rx="2.5" fill="var(--mat)"/>`;
  if(o.t=='chair')return`<g stroke="var(--prop2)" stroke-width="4" stroke-linecap="round" fill="none"><path d="M${o.x} ${o.y}h52M${o.x+4} ${o.y}V${GY}M${o.x+48} ${o.y}V${GY}M${o.x+48} ${o.y}V${o.y-52}"/></g>`;
  if(o.t=='bar')return`<g stroke="var(--prop2)" stroke-linecap="round"><path d="M${o.x+10} ${o.y-14}V${o.y}M${o.x+o.w-10} ${o.y-14}V${o.y}" stroke-width="4"/><path d="M${o.x} ${o.y}h${o.w}" stroke="var(--iron)" stroke-width="6"/></g>`;
  if(o.t=='wall')return`<rect x="${o.x-10}" y="20" width="10" height="${GY-20}" fill="var(--prop)"/>`;
  if(o.t=='road'){const off=(t*.22)%24;let s='';for(let x=-24+((24-off)%24);x<330;x+=24)s+=`<rect x="${r1(x)}" y="${GY+5}" width="12" height="3" rx="1.5" fill="var(--line)"/>`;return s}
  return''}).join('')}
// front-of-leg / front-of-arm normal, from the way the joint bends
const legF=(a,b,kn)=>{const g=unit(a,b);return[g[1]*-kn,-g[0]*-kn]};
const armF=(a,b,eb)=>{const g=unit(a,b);return[g[1]*eb,-g[0]*eb]};
function leg(H,K,A,T,kn,on,near){
  const base=near?F:B,ms=near?MUS:MUS2,op=near?1:.55,f=legF(H,K,kn),b=[-f[0],-f[1]],g=legF(K,A,kn),c=[-g[0],-g[1]];
  const w=near?1:.92,h=(m,a,z,d,t0,t1,i,o)=>belly(a,z,d,t0,t1,i,o,on.has(m)?HOT:ms,on.has(m)?op:1);
  return limb(A,T,4.6*w,3.2*w,near?'var(--shoe)':'var(--shoe2)')+limb(K,A,6.4*w,4.2*w,base)+limb(H,K,9.4*w,6.4*w,base)
    +h('quads',H,K,f,.1,.92,1.5,7.2)+h('hamstrings',H,K,b,.16,.94,2.2,6.6)+h('calves',K,A,c,.04,.66,1.2,6);
}
function arm(S,E,Hn,eb,on,near){
  const base=near?F:B,ms=near?MUS:MUS2,op=near?1:.55,f=armF(S,E,eb),b=[-f[0],-f[1]],g=armF(E,Hn,eb);
  const w=near?1:.92,h=(m,a,z,d,t0,t1,i,o)=>belly(a,z,d,t0,t1,i,o,on.has(m)?HOT:ms,on.has(m)?op:1);
  return limb(S,E,6.2*w,4.6*w,base)+limb(E,Hn,4.7*w,3.3*w,base)+dot(Hn,4.4*w,base)
    +h('biceps',S,E,f,.18,.92,1,4.9)+h('triceps',S,E,b,.14,.94,1,4.9)+h('forearms',E,Hn,g,.02,.7,-.6,4)+dot(S,6*w,on.has('shoulders')?HOT:ms,on.has('shoulders')?op:1);
}
function head(Hd,fc,fem,nf){const fv=dv(fc);let s='';
  if(fem){const bk=ad(Hd,fv,-11);s+=dot(ad(bk,[0,-2]),5.4,'var(--hair)')+`<path d="M${P(...ad(Hd,dv(fc-95),11.4))}A11.4 11.4 0 0 0 ${P(...ad(Hd,dv(fc+150),11.4))}Q${P(...ad(Hd,fv,-2),...ad(Hd,dv(fc-95),11.4))}Z" fill="var(--hair)"/>`}
  return dot(Hd,LN.hr,F)+s+(nf?'':dot(ad(Hd,fv,9.4),3.2,F))}
function drawSide(p,on,fem){
  const k=solveSide(p),f=k.front,b=[-f[0],-f[1]];let s='';
  s+=`<ellipse cx="${r1((k.H[0]+k.aN[0])/2)}" cy="${GY+1}" rx="48" ry="4" fill="var(--shadow)"/>`;
  s+=leg(k.H,k.kF,k.aF,k.tF,p.knf,on,false)+arm(k.S,k.eF,k.hF,p.ebf,on,false);
  if(p.blf)s+=bell(ad(k.hF,p.blf.o));if(p.btf)s+=bottle(ad(k.hF,p.btf.o));if(p.dbf)s+=dumbbell(ad(k.hF,p.dbf.o));
  s+=`<path d="M${P(...k.N)}L${P(...ad(k.N,dv(ang(k.N,k.Hd)),7))}" stroke="${F}" stroke-width="8" stroke-linecap="round"/>`;
  s+=`<path d="M${P(...k.H)}Q${P(...k.M,...k.q(.93))}" fill="none" stroke="${F}" stroke-width="18.5" stroke-linecap="round"/>`;
  const tm=(m,d,u0,u1,i,o)=>{const a=k.q(u0),z=k.q(u1),mid=k.q((u0+u1)/2);return`<path d="M${P(...ad(a,d,i))}Q${P(...ad(mid,d,o*2-i),...ad(z,d,i))}Q${P(...ad(mid,d,i*.2),...ad(a,d,i))}Z" fill="${on.has(m)?HOT:MUS}"/>`};
  s+=tm('abs',f,.1,.56,5,8.6)+tm('chest',f,.56,.97,4,9.8)+tm('lowback',b,.08,.44,5,8.6)+tm('upperback',b,.44,.98,4,9.4)+tm('obliques',f,.14,.5,.5,3.4);
  s+=leg(k.H,k.kN,k.aN,k.tN,p.kn,on,true);
  {const hb=ad(k.H,b,4.4),up=dv(p.t);s+=`<ellipse cx="${r1(hb[0]-up[0]*2)}" cy="${r1(hb[1]-up[1]*2)}" rx="8.4" ry="6.6" transform="rotate(${r1(p.t)} ${r1(hb[0]-up[0]*2)} ${r1(hb[1]-up[1]*2)})" fill="${on.has('glutes')?HOT:MUS}"/>`}
  s+=head(k.Hd,k.fc,fem,p.nf);
  if(p.bl)s+=bell(ad(k.hN,p.bl.o));if(p.bt)s+=bottle(ad(k.hN,p.bt.o));if(p.db)s+=dumbbell(ad(k.hN,p.db.o));
  s+=`<path d="M${P(...k.S)}L${P(...k.eN)}L${P(...k.hN)}" fill="none" stroke="var(--cut)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`+arm(k.S,k.eN,k.hN,p.eb,on,true);
  return{svg:s,k};
}
function drawFront(p,on,fem){
  const k=solveFront(p),bk=p.back;let s='';const C=m=>on.has(m)?HOT:MUS,at=(x,y)=>ad(ad(k.H,k.u,y),k.pp,x);
  const quad=(m,pts)=>`<path d="M${P(...at(...pts[0]))}Q${P(...at(...pts[1]),...at(...pts[2]))}Q${P(...at(...pts[3]),...at(...pts[0]))}Z" fill="${C(m)}"/>`;
  s+=`<ellipse cx="${r1(k.H[0])}" cy="${GY+1}" rx="34" ry="4" fill="var(--shadow)"/>`;
  [[k.HL,k.kL,k.aL,-1],[k.HR,k.kR,k.aR,1]].forEach(([h,kn,a,sd])=>{
    s+=limb(a,ad(a,[sd*7,3]),4.6,3.4,'var(--shoe)')+limb(kn,a,6.4,4.2,F)+limb(h,kn,9.6,6.4,F);
    s+=belly(h,kn,[sd,0],.08,.92,-1,7,C(bk?'hamstrings':'quads'))+belly(h,kn,[-sd,0],.2,.92,-1,5.4,C(bk?'hamstrings':'quads'))+belly(kn,a,[sd,0],.06,.62,0,6,C('calves'))});
  s+=`<path d="M${P(...k.HL)}L${P(...at(-11,20))}L${P(...k.SL)}Q${P(...at(0,48),...k.SR)}L${P(...at(11,20))}L${P(...k.HR)}Z" fill="${F}" stroke="${F}" stroke-width="9" stroke-linejoin="round"/>`;
  if(bk){s+=quad('upperback',[[-3,14],[-26,30],[-17,43],[-4,40]])+quad('upperback',[[3,14],[26,30],[17,43],[4,40]])+quad('lowback',[[-2,2],[-9,10],[-3,17],[-2,10]])+quad('lowback',[[2,2],[9,10],[3,17],[2,10]])+quad('glutes',[[-1,-6],[-20,-6],[-9,5],[-1,6]])+quad('glutes',[[1,-6],[20,-6],[9,5],[1,6]])}
  else{s+=quad('chest',[[-1,31],[-22,26],[-17,40],[-6,44]])+quad('chest',[[1,31],[22,26],[17,40],[6,44]])+quad('abs',[[0,2],[-11,14],[0,28],[11,14]])+quad('obliques',[[-9,3],[-17,14],[-13,27],[-8,14]])+quad('obliques',[[9,3],[17,14],[13,27],[8,14]])}
  s+=`<path d="M${P(...k.N)}L${P(...k.Hd)}" stroke="${F}" stroke-width="9" stroke-linecap="round"/>`+dot(k.Hd,LN.hr,F);
  if(fem)s+=dot(ad(k.Hd,k.u,12),5.2,'var(--hair)')+`<path d="M${P(...ad(ad(k.Hd,k.u,1),k.pp,-11.2))}A11.2 11.2 0 0 1 ${P(...ad(ad(k.Hd,k.u,1),k.pp,11.2))}Q${P(...ad(k.Hd,k.u,bk?-14:6),...ad(ad(k.Hd,k.u,1),k.pp,-11.2))}Z" fill="var(--hair)"/>`;
  if(p.blL)s+=bell(ad(k.hL,p.blL.o));if(p.blR)s+=bell(ad(k.hR,p.blR.o));
  if(p.btL)s+=bottle(ad(k.hL,p.btL.o));if(p.btR)s+=bottle(ad(k.hR,p.btR.o));if(p.dbL)s+=dumbbell(ad(k.hL,p.dbL.o));if(p.dbR)s+=dumbbell(ad(k.hR,p.dbR.o));
  s+=arm(k.SL,k.eL,k.hL,bk?-(p.el??1):(p.el??1),on,true)+arm(k.SR,k.eR,k.hR,bk?-(p.er??-1):(p.er??-1),on,true);
  return{svg:s,k};
}
function pt(k,name){if(!name)return null;if(name.startsWith('sp:'))return k.q?k.q(+name.slice(3)):null;return({hip:k.H,neck:k.N,head:k.Hd,sh:k.S,kn:k.kN,an:k.aN,el:k.eN,hn:k.hN,sl:k.SL,sr:k.SR,side:k.side})[name]}
/* frame at time ms for variant v = {f:[poses],m:[move ms],h:[hold ms]} */
function poseAt(v,ms){const n=v.f.length;if(n==1)return{p:v.f[0],i:0,k:0,rep:Math.floor(ms/3000)};let tot=0;for(let i=0;i<n;i++)tot+=(v.h[i]||0)+(v.m[i]||600);let t=ms%tot;const rep=Math.floor(ms/tot);for(let i=0;i<n;i++){const h=v.h[i]||0,m=v.m[i]||600;if(t<h)return{p:v.f[i],i,k:0,rep};t-=h;if(t<m){const e=t/m,k=e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2;return{p:mix(v.f[i],v.f[(i+1)%n],k),i,k,rep}}t-=m}return{p:v.f[0],i:0,k:0,rep}}
function render(ex,which,ms,mu,fem){
  const v=ex[which],{p,rep,i,k}=poseAt(v,ms),front=ex.view=='front',vb=ex.vb,on=new Set(mu||[]);
  const r=front?drawFront(p,on,fem):drawSide(p,on,fem);let s=`<line x1="${vb[0]-60}" y1="${GY+1.5}" x2="${vb[0]+vb[2]+60}" y2="${GY+1.5}" stroke="var(--line)" stroke-width="2.5" stroke-linecap="round"/>`;
  s+=propSVG(ex.props,ms)+r.svg;
  if(which=='do'||ex.guideBoth)(ex.guide||[]).forEach(g=>{if(g=='plumb'){const a=r.k.aN;s+=`<line x1="${r1(a[0])}" y1="30" x2="${r1(a[0])}" y2="${GY}" stroke="var(--go)" stroke-width="2" stroke-dasharray="5 6" opacity=".9"/>`}else{const a=pt(r.k,g[0]),b=pt(r.k,g[1]);if(a&&b){const u=dv(ang(a,b)),A=ad(a,u,-14),Bp=ad(b,u,14);s+=`<line x1="${r1(A[0])}" y1="${r1(A[1])}" x2="${r1(Bp[0])}" y2="${r1(Bp[1])}" stroke="var(--go)" stroke-width="2.2" stroke-dasharray="6 6" stroke-linecap="round"/>`}}});
  if(which=='dont'&&ex.dont.fault){const c=pt(r.k,ex.dont.fault),Bd=v.bad,n=v.f.length,op=Bd.includes(i)*(1-k)+Bd.includes((i+1)%n)*k;if(c&&op>.02){const pr=1+.12*Math.sin(ms/180);s+=`<circle opacity="${r1(op)}" cx="${r1(c[0])}" cy="${r1(c[1])}" r="${r1(17*pr)}" fill="var(--bad-soft)" stroke="var(--bad)" stroke-width="2.6" stroke-dasharray="5 4" stroke-dashoffset="${r1(-ms/40%18)}"/>`}}
  return{svg:s,rep};
}
/* ---------- pose helpers ---------- */
const ST=(x=150,o={})=>Object.assign({hip:[x,149],t:-90,fn:[x+3,226],ff:[x-3,226],hn:[x+3,152],hf:[x-3,152]},o);
function plk(A,th,o={}){const h=ad(A,dv(th),77),s=ad(A,dv(th),121);return Object.assign({hip:h,t:th,fn:A,ff:ad(A,[-4,0]),fa:78,hn:[s[0]+1,GY-2],hf:[s[0]-3,GY-2]},o)}
function sag(A,legTh,S,o={}){const h=ad(A,dv(legTh),77);return Object.assign({hip:h,t:ang(h,S),fn:A,ff:ad(A,[-4,0]),fa:78,c:-5},o)}
const swap=p=>Object.assign({},p,{fn:p.ff,ff:p.fn,fa:p.ffa,ffa:p.fa,hn:p.hf,hf:p.hn,kn:p.knf,knf:p.kn,eb:p.ebf,ebf:p.eb,kp:p.kpf,kpf:p.kp});
/* ---------- exercise library ---------- */
const EX={};
function X(k,o){o.k=k;EX[k]=o;['do','dont'].forEach(w=>{const v=o[w];v.f=v.f.map(norm);v.m=v.m||v.f.map(()=>650);v.h=v.h||v.f.map(()=>250)});if(!o.dont.bad)o.dont.bad=o.dont.f.length==2?[1]:o.dont.f.map((_,i)=>i);o.vb=fit(o)}
function fit(o){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add_=(p,r=0)=>{x0=Math.min(x0,p[0]-r);x1=Math.max(x1,p[0]+r);y0=Math.min(y0,p[1]-r);y1=Math.max(y1,p[1]+r)};
['do','dont'].forEach(w=>o[w].f.forEach(p=>{if(o.view=='front'){const k=solveFront(p);[k.H,k.SL,k.SR,k.HL,k.HR,k.eL,k.eR,k.aL,k.aR].forEach(q=>add_(q,8));add_(k.Hd,12);[k.hL,k.hR].forEach(q=>add_(q,(p.blL||p.blR||p.btL||p.dbL)?26:8))}else{const k=solveSide(p);[k.H,k.N,k.S,k.eN,k.eF,k.kN,k.kF,k.aN,k.aF,k.tN,k.tF].forEach(q=>add_(q,8));add_(k.Hd,12);[k.hN,k.hF].forEach(q=>add_(q,(p.bl||p.bt||p.db)?24:7))}}));
(o.props||[]).forEach(r=>{if(r.t=='box')add_([r.x,r.y]),add_([r.x+r.w,GY]);if(r.t=='chair')add_([r.x,r.y-52]),add_([r.x+52,GY]);if(r.t=='table')add_([r.x,r.y]),add_([r.x+r.w,GY]);if(r.t=='wall')add_([r.x-10,y0]);if(r.t=='bar')add_([r.x,r.y-14]),add_([r.x+r.w,r.y])});
if(o.guide&&o.guide.includes('plumb'))y0=Math.min(y0,40);
if(o.pad)y0-=o.pad;add_([x0,GY+6]);let w=x1-x0+28,h=y1-y0+24;const A=4/3;if(w/h>A)h=w/A;else w=h*A;if(w<190){h*=190/w;w=190}const cx=(x0+x1)/2;return[r1(cx-w/2),r1(GY+8-h),r1(w),r1(h)]}
/* push-up */
{const A=[70,218],T=plk(A,-20),Bt=plk(A,-4,{hn:T.hn,hf:T.hf});
X('pu',{guide:[['an','sh']],do:{f:[T,Bt],m:[1300,700],h:[300,150]},
dont:{f:[sag(A,-8,[184,176],{hn:T.hn,hf:T.hf,ho:30}),sag(A,-3,[190,200],{hn:T.hn,hf:T.hf,ho:36})],m:[900,600],h:[200,100],fault:'hip'}});}
/* decline push-up */
{const A=[60,176],T=plk(A,-1,{hn:[182,228],hf:[178,228]}),Bt=plk(A,14,{hn:[182,228],hf:[178,228]});
X('decline',{props:[{t:'box',x:14,y:188,w:62}],guide:[['an','sh']],do:{f:[T,Bt],m:[1300,700],h:[300,150]},
dont:{f:[sag(A,12,[182,176],{hn:[182,228],hf:[178,228],ho:30}),sag(A,18,[188,198],{hn:[182,228],hf:[178,228],ho:36})],m:[900,600],fault:'hip'}});}
/* bodyweight squat */
X('sq',{do:{f:[ST(150),{hip:[133,200],t:-55,fn:[153,226],ff:[149,226],hn:[206,161],hf:[202,163]}],m:[1100,700],h:[200,200]},
dont:{f:[ST(150),{hip:[141,203],t:-40,c:12,fn:[153,219],ff:[149,219],fa:58,hn:[186,190],hf:[182,192]}],m:[900,600],fault:'an'}});
/* KB deadlift */
X('kbdl',{guide:[['hip','neck']],do:{f:[ST(150,{hn:[156,158],hf:[152,158],bl:{o:[0,13]}}),{hip:[124,176],t:-28,fn:[154,226],ff:[150,226],hn:[157,207],hf:[153,207],bl:{o:[0,13]}}],m:[1100,800],h:[300,250]},
dont:{f:[ST(150,{hn:[156,158],hf:[152,158],bl:{o:[0,13]}}),{hip:[130,166],t:-14,c:17,fn:[154,226],ff:[150,226],hn:[157,207],hf:[153,207],bl:{o:[0,13]}}],m:[900,700],fault:'sp:.55'}});
/* swing */
X('swing',{do:{f:[{hip:[122,176],t:-24,fn:[156,226],ff:[152,226],hn:[137,198],hf:[134,199],bl:{o:[-9,9]}},{hip:[152,149],t:-92,fn:[156,226],ff:[152,226],hn:[205,105],hf:[201,107],bl:{o:[12,2]}}],m:[430,520],h:[90,130]},
dont:{f:[{hip:[134,201],t:-52,fn:[156,226],ff:[152,226],hn:[161,206],hf:[158,207],bl:{o:[0,11]}},{hip:[160,151],t:-106,c:-10,fn:[156,226],ff:[152,226],hn:[166,52],hf:[162,54],bl:{o:[2,-12]}}],m:[480,560],h:[80,150],fault:'sp:.25'}});
/* goblet squat */
X('goblet',{do:{f:[ST(150,{hn:[168,110],hf:[165,112],bl:{o:[3,11]}}),{hip:[136,204],t:-74,fn:[154,226],ff:[150,226],hn:[166,170],hf:[163,172],bl:{o:[3,11]}}],m:[1500,800],h:[200,250]},
dont:{f:[ST(150,{hn:[168,110],hf:[165,112],bl:{o:[3,11]}}),{hip:[128,196],t:-38,c:12,fn:[154,226],ff:[150,226],hn:[196,182],hf:[193,184],bl:{o:[3,11]}}],m:[1000,700],fault:'sp:.5'}});
/* clean & press */
X('press',{guide:[['hn','an']],do:{f:[ST(150,{hn:[161,104],hf:[147,152],bl:{o:[-7,5]}}),ST(150,{hn:[152,44],hf:[147,152],bl:{o:[-8,2]}})],m:[750,950],h:[350,350]},
dont:{f:[ST(150,{hn:[161,104],hf:[147,152],bl:{o:[-7,5]}}),{hip:[160,150],t:-107,c:-10,fn:[153,226],ff:[147,226],hn:[136,52],hf:[147,152],bl:{o:[-8,2]}}],m:[700,800],fault:'sp:.25'}});
/* single-arm row */
{const C=[{t:'chair',x:198,y:168}];
X('row',{props:C,guide:[['hip','neck']],do:{f:[{hip:[124,152],t:-14,fn:[150,226],ff:[106,226],hf:[208,168],hn:[171,193],bl:{o:[0,12]},ebf:-1},{hip:[124,152],t:-14,fn:[150,226],ff:[106,226],hf:[208,168],hn:[142,151],bl:{o:[0,12]},ebf:-1}],m:[750,1100],h:[200,350]},
dont:{f:[{hip:[126,150],t:-34,c:13,fn:[150,226],ff:[106,226],hf:[208,168],hn:[166,196],bl:{o:[0,12]},ebf:-1},{hip:[126,148],t:-46,c:13,fn:[150,226],ff:[106,226],hf:[208,168],hn:[146,128],bl:{o:[0,12]},ebf:-1}],m:[380,700],h:[100,100],fault:'sp:.5'}});}
/* pike push-up */
X('pike',{do:{f:[{hip:[150,154],t:45,fn:[104,219],ff:[100,219],fa:78,hn:[214,228],hf:[210,228]},{hip:[157,160],t:57,fn:[104,219],ff:[100,219],fa:78,hn:[214,228],hf:[210,228]}],m:[1200,700],h:[300,200]},
dont:{f:[plk([70,218],-18),plk([70,218],-5,{hn:[184,228],hf:[180,228]})],m:[900,600],fault:'hip'}});
/* overhead triceps */
X('ohtri',{do:{f:[ST(150,{hn:[153,46],hf:[150,47],bl:{o:[0,-11]}}),ST(150,{hn:[135,86],hf:[132,88],bl:{o:[-3,12]}})],m:[1300,700],h:[200,250]},
dont:{f:[ST(150,{hn:[153,46],hf:[150,47],bl:{o:[0,-11]}}),{hip:[156,150],t:-103,c:-9,fn:[153,226],ff:[147,226],hn:[142,98],hf:[139,100],bl:{o:[-3,12]}}],m:[900,600],fault:'el'}});
/* curl */
X('curl',{do:{f:[ST(150,{hn:[156,152],hf:[152,153],bl:{o:[0,9]}}),ST(150,{hn:[166,110],hf:[162,111],bl:{o:[2,9]}})],m:[800,1300],h:[200,250]},
dont:{f:[ST(150,{hn:[156,152],hf:[152,153],bl:{o:[0,9]}}),{hip:[157,150],t:-105,c:-7,fn:[153,226],ff:[147,226],hn:[174,97],hf:[170,98],bl:{o:[2,9]}}],m:[500,600],fault:'sp:.25'}});
/* calf raise */
X('calf',{props:[{t:'box',x:158,y:196,w:70}],do:{f:[{hip:[151,124],t:-90,fn:[151,200],ff:[147,200],fa:-18,hn:[155,176],hf:[147,177],bl:{o:[0,12]}},{hip:[156,110],t:-90,fn:[156,186],ff:[152,186],fa:50,hn:[160,162],hf:[152,163],bl:{o:[0,12]}}],m:[900,1100],h:[400,500]},
dont:{f:[{hip:[144,136],t:-84,fn:[151,196],ff:[147,196],fa:-5,hn:[155,182],hf:[147,182],bl:{o:[0,12]}},{hip:[146,130],t:-84,fn:[153,192],ff:[149,192],fa:20,hn:[157,176],hf:[149,177],bl:{o:[0,12]}}],m:[260,260],h:[0,0],fault:'kn'}});
/* reverse lunge */
X('lunge',{do:{f:[ST(150,{hn:{s:[18,7]},hf:{s:[15,9]},bl:{o:[3,11]}}),{hip:[130,186],t:-84,fn:[166,226],ff:[92,219],ffa:72,hn:{s:[18,7]},hf:{s:[15,9]},bl:{o:[3,11]}}],m:[1100,800],h:[200,250]},
dont:{f:[ST(150,{hn:{s:[18,7]},hf:{s:[15,9]},bl:{o:[3,11]}}),{hip:[150,192],t:-58,c:9,fn:[166,226],ff:[100,219],ffa:72,hn:{s:[24,14]},hf:{s:[21,16]},bl:{o:[3,11]}}],m:[700,600],fault:'kn'}});
/* Bulgarian split squat */
X('bss',{props:[{t:'box',x:20,y:186,w:74}],do:{f:[{hip:[138,150],t:-88,fn:[172,226],ff:[90,180],ffa:185,knf:-1,hn:{s:[6,44]},hf:{s:[2,44]}},{hip:[132,190],t:-82,fn:[172,226],ff:[90,180],ffa:185,knf:-1,hn:{s:[8,44]},hf:{s:[4,44]}}],m:[1500,800],h:[200,250]},
dont:{f:[{hip:[138,150],t:-88,fn:[172,226],ff:[90,180],ffa:185,knf:-1,hn:{s:[6,44]},hf:{s:[2,44]}},{hip:[148,194],t:-56,c:10,fn:[172,220],fa:28,ff:[90,180],ffa:185,knf:-1,hn:{s:[20,40]},hf:{s:[16,40]}}],m:[700,600],fault:'kn'}});
/* single-leg glute bridge */
X('bridge',{guide:[['neck','kn']],do:{f:[{hip:[142,220],t:180,fn:[192,226],ff:[208,179],ffa:-60,hn:[124,227],hf:[120,227],eb:-1},{hip:[144,184],t:150,fn:[192,226],ff:[210,142],ffa:-60,hn:[124,227],hf:[120,227],eb:-1}],m:[700,1100],h:[300,700]},
dont:{f:[{hip:[142,220],t:180,fn:[192,226],ff:[208,179],ffa:-60,hn:[124,227],hf:[120,227],eb:-1},{hip:[147,172],t:145,c:-8,fn:[192,226],ff:[213,132],ffa:-60,hn:[124,227],hf:[120,227],eb:-1}],m:[600,700],fault:'sp:.3'}});
/* McGill Big 3 */
X('curlup',{do:{f:[{hip:[126,220],t:0,fd:-90,fn:[92,226],kn:1,fa:180,ff:[50,222],ffa:-90,knf:1,hn:[132,224],hf:[128,224],eb:1},{hip:[126,220],t:-9,fd:-90,fn:[92,226],kn:1,fa:180,ff:[50,222],ffa:-90,knf:1,hn:[132,224],hf:[128,224],eb:1}],m:[700,700],h:[600,2000]},
dont:{f:[{hip:[126,220],t:0,fd:-90,fn:[92,226],kn:1,fa:180,ff:[50,222],ffa:-90,knf:1,hn:[132,224],hf:[128,224],eb:1},{hip:[126,220],t:-40,c:6,ho:-48,fd:-90,fn:[92,226],kn:1,fa:180,ff:[50,222],ffa:-90,knf:1,hn:[132,224],hf:[128,224],eb:1}],m:[600,600],fault:'head'}});
X('sideplank',{guide:[['an','sh']],do:{f:[plk([67,219],-10.2,{hn:[212,226],hf:[143,202]}),plk([67,219],-11.2,{hn:[212,226],hf:[143,201]})],m:[1500,1500],h:[400,400]},
dont:{f:[sag([67,219],-1,[186,198],{hn:[212,226],hf:[144,214]}),sag([67,219],1,[186,200],{hn:[212,226],hf:[144,216]})],m:[1500,1500],fault:'hip'}});
X('birddog',{guide:[['hip','neck']],do:{f:[{hip:[118,172],t:0,fn:[82,222],ff:[82,222],fa:180,hn:[164,227],hf:[160,227]},{hip:[118,172],t:0,fn:[82,222],ff:[42,170],fa:180,ffa:180,hn:[216,168],hf:[160,227]}],m:[900,900],h:[400,1800]},
dont:{f:[{hip:[118,172],t:0,fn:[82,222],ff:[82,222],fa:180,hn:[164,227],hf:[160,227]},{hip:[118,174],t:-4,c:-9,ho:-32,fn:[82,222],ff:[56,124],fa:180,ffa:200,hn:[212,150],hf:[160,227]}],m:[500,600],h:[150,500],fault:'sp:.3'}});
X('deadbug',{do:{f:[{hip:[126,220],t:0,fd:-90,fn:[88,180],ff:[88,180],kn:1,fa:180,hn:[172,166],hf:[168,166]},{hip:[126,220],t:0,fd:-90,fn:[88,180],kn:1,fa:180,ff:[52,206],ffa:180,knf:1,hn:[224,210],hf:[168,166]}],m:[1300,1000],h:[300,500]},
dont:{f:[{hip:[126,220],t:0,fd:-90,fn:[88,180],ff:[88,180],kn:1,fa:180,hn:[172,166],hf:[168,166]},{hip:[126,218],t:0,c:-9,fd:-90,fn:[88,180],kn:1,fa:180,ff:[50,222],ffa:180,knf:1,hn:[226,214],hf:[168,166]}],m:[700,600],fault:'sp:.3'}});
/* floor press */
X('floorpress',{do:{f:[{hip:[120,220],t:0,fd:-90,fn:[86,226],ff:[82,226],kn:1,fa:180,hn:[166,166],hf:[126,226],eb:-1,ebf:1,bl:{o:[3,-11]}},{hip:[120,220],t:0,fd:-90,fn:[86,226],ff:[82,226],kn:1,fa:180,hn:[150,196],hf:[126,226],eb:-1,ebf:1,bl:{o:[3,-11]}}],m:[1500,700],h:[300,300]},
dont:{f:[{hip:[120,220],t:0,fd:-90,fn:[86,226],ff:[82,226],kn:1,fa:180,hn:[192,168],hf:[126,226],eb:-1,ebf:1,bl:{o:[3,-11]}},{hip:[120,220],t:0,fd:-90,fn:[86,226],ff:[82,226],kn:1,fa:180,hn:[150,200],hf:[126,226],eb:-1,ebf:1,bl:{o:[3,-11]}}],m:[400,450],fault:'hn'}});
/* prone Y-T-W */
X('ytw',{do:{f:[{hip:[118,221],t:0,fn:[42,222],fa:170,hn:[214,226],hf:[210,226]},{hip:[118,221],t:0,fn:[42,222],fa:170,hn:[216,212],hf:[212,212]}],m:[800,800],h:[300,900]},
dont:{f:[{hip:[118,221],t:0,fn:[42,222],fa:170,hn:[214,226],hf:[210,226]},{hip:[118,221],t:-16,c:-6,ho:-38,fn:[42,222],fa:170,hn:[204,190],hf:[200,190]}],m:[500,600],fault:'head'}});
/* rear delt fly */
X('rdfly',{guide:[['hip','neck']],do:{f:[{hip:[124,152],t:-16,fn:[150,226],ff:[146,226],hn:[170,192],hf:[166,193],bt:{o:[0,6]},btf:{o:[0,6]}},{hip:[124,152],t:-16,fn:[150,226],ff:[146,226],hn:[178,150],hf:[150,148],bt:{o:[0,6]},btf:{o:[0,6]},ebf:-1}],m:[700,1100],h:[200,350]},
dont:{f:[{hip:[126,150],t:-36,c:13,fn:[150,226],ff:[146,226],hn:[168,196],hf:[164,197],bt:{o:[0,6]},btf:{o:[0,6]}},{hip:[128,148],t:-56,c:13,fn:[150,226],ff:[146,226],hn:[184,138],hf:[158,134],bt:{o:[0,6]},btf:{o:[0,6]},ebf:-1}],m:[400,600],fault:'sp:.5'}});
/* Turkish get-up (first half) */
{const P1={hip:[170,220],t:180,fn:[214,226],ff:[246,224],ffa:-80,knf:-1,hn:{s:[0,-54]},hf:[160,227],ebf:-1,bl:{o:[0,-11]}};
const P2=Object.assign({},P1,{t:205,hf:[112,226],ebf:1}),P3=Object.assign({},P1,{t:228,hf:[112,227],ebf:1}),P4=Object.assign({},P1,{hip:[156,190],t:202,ff:[228,226],hf:[114,227],ebf:1});
const bad=p=>Object.assign({},p,{hn:{s:[24,-38]},ho:-30});
X('getup',{do:{f:[P1,P2,P3,P4,P3,P2],m:[800,700,800,800,700,800],h:[400,350,350,500,0,0]},
dont:{f:[bad(P1),bad(P2),bad(P3),bad(P2)],m:[700,700,700,700],h:[200,200,200,0],fault:'el'}});}
/* running */
{const A={hip:[160,141],t:-84,fn:[170,226],fa:-4,ff:[118,194],ffa:112,knf:-1,hn:{s:[-20,26]},hf:{s:[24,14]},ebf:-1},
B={hip:[160,138],t:-84,fn:[160,226],fa:0,ff:[146,180],ffa:100,knf:-1,hn:{s:[-6,30]},hf:{s:[10,26]},ebf:-1},
C={hip:[160,140],t:-84,fn:[132,221],fa:58,ff:[178,206],ffa:4,knf:-1,hn:{s:[22,14]},hf:{s:[-20,26]},ebf:1,eb:-1},
D={hip:[160,135],t:-84,fn:[124,197],fa:112,ff:[180,222],ffa:-6,kn:-1,hn:{s:[24,14]},hf:{s:[-20,26]},eb:-1,ebf:1},
seq=[A,B,C,D].map(norm),full=seq.concat(seq.map(swap));
const O=Object.assign({},A,{fn:[206,226],fa:-26,t:-97,hip:[156,142]}),seqB=[O,B,C,D].map(norm),fullB=seqB.concat(seqB.map(swap));
X('run',{props:[{t:'road'}],do:{f:full,m:full.map(()=>130),h:full.map(()=>0)},
dont:{f:fullB,m:fullB.map(()=>150),h:fullB.map(()=>0),fault:'an'}});}
/* posture */
{const good=ST(150,{hn:[152,152],hf:[148,152]}),slump=ST(150,{hip:[157,149],t:-83,c:10,ho:26,hn:[162,152],hf:[158,152]});
X('posture',{guide:['plumb'],guideBoth:1,do:{f:[slump,good],m:[1100,1400],h:[300,2200]},
dont:{f:[slump,Object.assign({},slump,{ho:30,c:11})],m:[1500,1500],h:[300,300],fault:'head'}});
X('chintuck',{guide:['plumb'],guideBoth:1,do:{f:[ST(150,{ho:34,fq:0}),ST(150,{ho:-8,fq:0})],m:[700,900],h:[300,1500]},
dont:{f:[ST(150,{ho:34,fq:0}),ST(150,{ho:34,fq:42})],m:[700,700],h:[300,600],fault:'head'}});
X('wallangel',{props:[{t:'wall',x:120}],do:{f:[ST(130,{hip:[131,149],fn:[142,226],ff:[138,226],hn:[127,74],hf:[124,76],eb:-1,ebf:-1}),ST(130,{hip:[131,149],fn:[142,226],ff:[138,226],hn:[129,44],hf:[126,46],eb:-1,ebf:-1})],m:[1300,1300],h:[300,300]},
dont:{f:[ST(130,{hip:[137,149],c:-9,ho:20,fn:[142,226],ff:[138,226],hn:[146,80],hf:[143,82],eb:-1,ebf:-1}),ST(130,{hip:[138,149],c:-10,ho:22,fn:[142,226],ff:[138,226],hn:[154,52],hf:[151,54],eb:-1,ebf:-1})],m:[1200,1200],fault:'sp:.25'}});}
/* front-view moves */
{const F=(o)=>Object.assign({view:'front',cx:160,hy:149,fl:[150,226],fr:[170,226]},o);
const lat0={hl:[134,152],hr:[186,152],btL:{o:[0,6]},btR:{o:[0,6]}};
X('lateral',{view:'front',do:{f:[F(lat0),F({hl:[88,108],hr:[232,108],btL:{o:[0,6]},btR:{o:[0,6]},el:1,er:-1})],m:[900,1300],h:[200,500]},
dont:{f:[F(lat0),F({hy:145,shrug:9,hl:[104,66],hr:[216,66],btL:{o:[0,6]},btR:{o:[0,6]},el:1,er:-1})],m:[450,650],h:[0,100],fault:'sl'}});
const walk=(o)=>[F(Object.assign({hy:147,fl:[150,226],fr:[171,218]},o)),F(Object.assign({hy:149},o)),F(Object.assign({hy:147,fl:[149,218],fr:[170,226]},o)),F(Object.assign({hy:149},o))];
const suit={hl:[134,153],hr:[187,155],blR:{o:[0,13]}};
X('suitcase',{view:'front',do:{f:walk(suit),m:[330,330,330,330],h:[0,0,0,0]},
dont:{f:walk(Object.assign({},suit,{lean:9,cx:156,hr:[184,168]})),m:[330,330,330,330],h:[0,0,0,0],fault:'side'}});
const farm={hl:[133,155],hr:[187,155],blL:{o:[0,13]},blR:{o:[0,13]}};
X('farmers',{view:'front',do:{f:walk(farm),m:[330,330,330,330],h:[0,0,0,0]},
dont:{f:walk(Object.assign({},farm,{shrug:9,hy:153})),m:[330,330,330,330],h:[0,0,0,0],fault:'sl'}});}


/* ---------- moves added for the pull-up bar, the combos and the mat plan ---------- */
const MAT=[{t:'mat',x:26,w:226}];
/* pull-up, seen from behind */
{const Fv=o=>Object.assign({view:'front',back:1,cx:160,hl:[118,34],hr:[202,34],el:-1,er:1},o),leg=hy=>({hy,fl:[155,hy+75],fr:[166,hy+75]});
X('pullup',{view:'front',pad:34,props:[{t:'bar',x:88,y:34,w:144}],do:{f:[Fv(leg(127)),Fv(leg(91))],m:[900,1900],h:[350,350]},
dont:{f:[Fv(Object.assign(leg(127),{lean:-7,fl:[176,200],fr:[188,198]})),Fv(Object.assign(leg(112),{lean:7,shrug:7,fl:[136,186],fr:[148,188]}))],m:[480,480],h:[40,40],fault:'sl'}});}
{const A=[70,218],T=plk(A,-20,{hn:[178,228],hf:[176,228]}),Bt=plk(A,-5,{hn:T.hn,hf:T.hf});
X('diamond',{guide:[['an','sh']],do:{f:[T,Bt],m:[1300,700],h:[300,150]},dont:{f:[sag(A,-8,[184,176],{hn:T.hn,hf:T.hf,ho:30}),sag(A,-3,[190,200],{hn:T.hn,hf:T.hf,ho:36})],m:[900,600],fault:'el'}});
const std=ST(150),sqh={hip:[126,196],t:-26,fn:[150,226],ff:[146,226],hn:[186,228],hf:[182,228],ho:-10},pl=plk(A,-20,{hn:[186,228],hf:[182,228]}),
air={hip:[152,128],t:-90,fn:[152,206],ff:[148,206],fa:48,hn:[160,34],hf:[156,36]};
X('burpee',{do:{f:[std,sqh,pl,sqh,air],m:[520,420,420,420,420],h:[120,80,260,60,60]},dont:{f:[std,sqh,sag(A,-6,[186,180],{hn:[186,228],hf:[182,228],ho:30}),sqh],m:[480,380,380,420],h:[80,60,500,60],fault:'hip',bad:[2]}});
const q={hip:[140,176],t:-62,fn:[153,226],ff:[149,226],hn:[128,150],hf:[124,152]};
X('jumpsq',{do:{f:[std,q,air,q],m:[600,260,300,500],h:[150,80,60,150]},dont:{f:[q,air,ST(150,{hip:[150,151],hn:[176,140],hf:[172,142]})],m:[280,280,500],h:[80,60,400],fault:'kn',bad:[2]}});
const s1={hip:[122,176],t:-24,fn:[156,226],ff:[152,226],hn:[137,198],hf:[134,199],bl:{o:[-9,9]}},s2={hip:[152,149],t:-92,fn:[156,226],ff:[152,226],hn:[205,105],hf:[201,107],bl:{o:[12,2]}},
g1=ST(150,{hn:[168,110],hf:[165,112],bl:{o:[3,11]}}),g2={hip:[136,204],t:-74,fn:[154,226],ff:[150,226],hn:[166,170],hf:[163,172],bl:{o:[3,11]}},pt1=plk(A,-20),pt2=plk(A,-4,{hn:pt1.hn,hf:pt1.hf});
X('humane',{do:{f:[s1,s2,s1,s2,g1,g2,g1,pt1,pt2,pt1],m:[430,480,430,600,900,700,800,900,600,800],h:[60,90,60,120,100,150,150,150,120,200]},
dont:{f:[{hip:[134,201],t:-52,fn:[156,226],ff:[152,226],hn:[161,206],hf:[158,207],bl:{o:[0,11]}},{hip:[160,151],t:-106,c:-10,fn:[156,226],ff:[152,226],hn:[166,52],hf:[162,54],bl:{o:[2,-12]}}],m:[480,560],h:[80,150],fault:'sp:.25'}});}

/* the mat plan */
{const a={hip:[150,148],t:-90,fn:[166,186],ff:[147,226],fa:8,ffa:0,hn:{s:[-14,40]},hf:{s:[24,22]}},b=norm(a),m0=norm(ST(150)),
c={hip:[153,150],t:-76,c:9,ho:22,fn:[157,216],ff:[148,226],fa:20,ffa:0,hn:{s:[4,50]},hf:{s:[8,48]}};
X('march',{do:{f:[b,m0,swap(b),m0],m:[330,330,330,330],h:[120,0,120,0]},dont:{f:[norm(c),swap(norm(c))],m:[420,420],h:[60,60],fault:'sp:.6',bad:[0,1]}});}
X('gbridge',{props:MAT,guide:[['neck','kn']],do:{f:[{hip:[142,220],t:180,fn:[192,226],ff:[188,226],hn:[124,227],hf:[120,227],eb:-1},{hip:[144,184],t:150,fn:[192,226],ff:[188,226],hn:[124,227],hf:[120,227],eb:-1}],m:[800,1200],h:[300,1400]},
dont:{f:[{hip:[142,220],t:180,fn:[192,226],ff:[188,226],hn:[124,227],hf:[120,227],eb:-1},{hip:[147,170],t:145,c:-9,fn:[192,226],ff:[188,226],hn:[124,227],hf:[120,227],eb:-1}],m:[500,600],fault:'sp:.3'}});
{const w=(o)=>Object.assign({hip:[131,188],t:-90,fn:[171,226],ff:[168,226],hn:[160,180],hf:[157,181]},o);
X('wallsit',{props:[{t:'wall',x:120}],do:{f:[w({hip:[131,161],hn:[148,160],hf:[145,161]}),w(),w({hip:[131,189]}),w()],m:[1000,900,900,1000],h:[200,300,300,1200]},
dont:{f:[w({hip:[131,196],t:-84,fn:[146,218],ff:[143,218],fa:46,hn:[164,190],hf:[161,191]}),w({hip:[131,198],t:-84,fn:[146,218],ff:[143,218],fa:46,hn:[164,192],hf:[161,193]})],m:[900,900],fault:'kn',bad:[0,1]}});}
X('boxsq',{props:[{t:'box',x:62,y:202,w:66}],do:{f:[ST(158),{hip:[117,190],t:-58,fn:[161,226],ff:[157,226],hn:[196,150],hf:[192,152]}],m:[1400,900],h:[250,250]},
dont:{f:[ST(158),{hip:[108,193],t:-116,c:8,fn:[161,222],ff:[157,222],fa:-18,hn:[130,190],hf:[126,192]}],m:[380,900],h:[250,700],fault:'hip'}});
{const u={hip:[130,158],t:-90,fn:[166,226],ff:[94,219],ffa:72,hn:[183,114],hf:{s:[2,50]}},d={hip:[130,189],t:-90,fn:[166,226],ff:[94,219],ffa:72,hn:[183,136],hf:{s:[2,50]}};
X('statlunge',{props:[{t:'wall',x:200}],do:{f:[u,d],m:[1300,900],h:[250,250]},
dont:{f:[u,{hip:[146,190],t:-72,c:8,fn:[166,219],fa:32,ff:[94,219],ffa:72,hn:[183,140],hf:{s:[10,48]}}],m:[700,700],fault:'an'}});}
{const c={hip:[122,215],t:-3,c:0,nf:1,fn:[72,219],ff:[70,224],fa:170,ffa:170,kp:[97,207],kpf:[96,223],hn:[160,226],hf:[188,226],eb:-1,ebf:1,ho:-6},o=Object.assign({},c,{kp:[102,180]});
X('clam',{props:MAT,do:{f:[c,o],m:[900,1200],h:[250,500]},dont:{f:[c,Object.assign({},c,{hip:[130,212],t:-12,kp:[108,172],fn:[78,212],hn:[170,214]})],m:[420,520],fault:'hip'}});}
{const A=[88,222],s=th=>({hip:ad(A,dv(th),77),t:th,fn:A,ff:ad(A,[-4,0]),fa:66,hn:[188,184],hf:[184,184]});
X('inclpu',{props:[{t:'box',x:176,y:187,w:74}],guide:[['an','sh']],do:{f:[s(-44),s(-32)],m:[1300,800],h:[250,150]},
dont:{f:[Object.assign(s(-44),{}),{hip:[146,184],t:-38,c:-6,ho:26,fn:A,ff:ad(A,[-4,0]),fa:66,hn:[188,184],hf:[184,184]}],m:[800,700],fault:'hip'}});}
{const K=[104,221],kn=(th,o={})=>{const S=ad(K,dv(th),84);return Object.assign({hip:ad(K,dv(th),40),t:th,kp:K,kpf:ad(K,[-3,1]),fn:[69,214],ff:[66,216],fa:200,hn:[184,228],hf:[180,228]},o)};
X('kneepu',{props:MAT,guide:[['kn','sh']],do:{f:[kn(-32),kn(-13)],m:[1300,800],h:[250,150]},
dont:{f:[kn(-32,{hip:[112,182],t:-2}),kn(-32,{hip:[116,186],t:16})],m:[800,700],fault:'hip',bad:[0,1]}});
const fa_={hn:[214,226],hf:[210,226]};
X('kneeplank',{props:MAT,guide:[['kn','sh']],do:{f:[kn(-16.6,fa_),kn(-17.4,fa_)],m:[1400,1400],h:[300,300]},
dont:{f:[kn(-16.6,Object.assign({hip:[142,218],t:-26,c:-6,ho:24},fa_)),kn(-16.6,Object.assign({hip:[142,220],t:-28,c:-7,ho:26},fa_))],m:[1300,1300],fault:'hip',bad:[0,1]}});
const sp=(hip,o)=>Object.assign({hip,t:ang(hip,[188,201]),kp:K,kpf:ad(K,[-3,2]),fn:[74,222],ff:[70,225],fa:190,hn:[214,226],hf:[hip[0]+14,hip[1]-8],nf:1},o);
X('kneesideplank',{props:MAT,guide:[['kn','sh']],do:{f:[sp([146,219]),sp(ad(K,dv(-14),42)),sp(ad(K,dv(-15),42)),sp(ad(K,dv(-14),42))],m:[900,900,900,900],h:[250,500,500,700]},
dont:{f:[sp([146,212]),sp([146,220])],m:[900,900],fault:'hip',bad:[0,1]}});}
X('superman',{props:MAT,do:{f:[{hip:[118,221],t:0,fn:[42,222],fa:170,hn:[214,226],hf:[210,226]},{hip:[118,221],t:-7,c:-4,fn:[43,205],ff:[43,208],fa:170,hn:[216,197],hf:[212,199]}],m:[800,900],h:[300,2000]},
dont:{f:[{hip:[118,221],t:0,fn:[42,222],fa:170,hn:[214,226],hf:[210,226]},{hip:[118,221],t:-20,c:-9,ho:-40,fn:[46,190],ff:[46,194],fa:170,hn:[206,178],hf:[202,180]}],m:[400,500],fault:'head'}});
{const Fv=o=>Object.assign({view:'front',cx:160,hy:149,fl:[150,226],fr:[170,226],hl:[134,152],hr:[186,152]},o),up={hl:[126,58],hr:[194,58]},out={hl:[86,98],hr:[234,98]};
X('stepjack',{view:'front',do:{f:[Fv(),Fv({...out,fl:[138,226],hy:150,cx:158}),Fv({...up,fl:[126,226],hy:151,cx:154}),Fv({...out,fl:[138,226],hy:150,cx:158}),Fv(),Fv({...out,fr:[182,226],hy:150,cx:162}),Fv({...up,fr:[194,226],hy:151,cx:166}),Fv({...out,fr:[182,226],hy:150,cx:162})],m:Array(8).fill(240),h:[80,0,80,0,80,0,80,0]},
dont:{f:[Fv({hy:153,shrug:6}),Fv({hy:153,shrug:6,hl:[112,136],hr:[208,136],fl:[140,226]}),Fv({hy:153,shrug:6}),Fv({hy:153,shrug:6,hl:[112,136],hr:[208,136],fr:[180,226]})],m:Array(4).fill(260),h:[0,0,0,0],fault:'sl',bad:[0,1,2,3]}});}
{const A=[70,218],b=norm(plk(A,-20)),k=norm(Object.assign(plk(A,-18),{fn:[140,212],fa:60})),hi=norm({hip:[140,160],t:36,fn:[84,219],ff:[80,219],fa:78,hn:[200,228],hf:[196,228]});
X('slowclimb',{props:MAT,do:{f:[b,k,b,swap(k)],m:[650,650,650,650],h:[150,450,150,450]},dont:{f:[hi,Object.assign({},hi,{fn:[136,214],fa:50})],m:[350,350],h:[60,60],fault:'hip',bad:[0,1]}});}
{const lo=ST(150,{hn:[188,122],hf:[147,152]}),hi={hip:[153,139],t:-90,fn:[155,216],ff:[149,216],fa:52,hn:[188,116],hf:[150,142]};
X('floorcalf',{props:[{t:'wall',x:202}],do:{f:[lo,hi],m:[900,1200],h:[300,1000]},dont:{f:[ST(150,{hip:[146,156],t:-84,hn:[188,126],hf:[147,156]}),{hip:[148,150],t:-84,fn:[153,221],ff:[147,221],fa:30,hn:[188,122],hf:[148,152]}],m:[240,240],h:[0,0],fault:'kn',bad:[0,1]}});}
{const ch={hip:[108,200],t:14,ho:16,kp:[142,221],kpf:[139,222],fn:[104,224],ff:[101,225],fa:180,hn:[206,226],hf:[202,227],eb:-1},
cow={hip:[118,182],t:0,c:-9,ho:-34,kp:[118,220],kpf:[115,221],fn:[82,222],ff:[79,223],fa:180,hn:[163,227],hf:[159,227]},cat=Object.assign({},cow,{c:15,ho:44}),
hs1={hip:[104,219],t:-72,kp:[144,216],kpf:[143,218],fn:[182,222],ff:[179,224],fa:-80,hn:[150,196],hf:[146,198]},hs2=Object.assign({},hs1,{t:-34,c:4,hn:[180,208],hf:[176,210]});
X('stretch',{props:MAT,do:{f:[ch,cow,cat,cow,cat,hs1,hs2],m:[900,900,900,900,1000,900,1000],h:[2200,500,500,500,500,300,2200]},
dont:{f:[hs1,hs2],m:[260,260],h:[0,0],fault:'sp:.5',bad:[0,1]}});}

/* dumbbell versions: the same paths with a dumbbell in the hand */
{const D={o:[0,3]},dv_=(v,fn)=>Object.assign({},v,{f:v.f.map(p=>{const q=JSON.parse(JSON.stringify(p));['bl','bt'].forEach(b=>{if(q[b]){delete q[b];q.db=D}});if(q.btf){delete q.btf;q.dbf=D}if(q.btL){delete q.btL;delete q.btR;q.dbL=D;q.dbR=D}return fn?fn(q):q})});
const alias=(k,from,tweak)=>{const e=EX[from];X(k,Object.assign({},e,{do:dv_(e.do,tweak),dont:dv_(e.dont)}))};
alias('dbfly','rdfly');alias('dblat','lateral');alias('dbcurl','curl');
{const e=EX.row,up=dv_(e.do);up.f[1].hn=[171,163];X('dbrdr',Object.assign({},e,{do:up,dont:dv_(e.dont)}))}}

window.GymForm={has:k=>!!EX[k],keys:()=>Object.keys(EX),vb:k=>EX[k].vb,frame:(k,which,ms,mu,fem)=>render(EX[k],which,ms,mu,fem),
  // the most telling still: the second pose of the loop
  still:k=>{const v=EX[k].do;return(v.h[0]||0)+(v.m[0]||0)+1}};
})();
