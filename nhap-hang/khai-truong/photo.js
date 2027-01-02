export const fullQuad=()=>[[0,0],[1,0],[1,1],[0,1]];
export const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
export function cv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='white';x.fillRect(0,0,c.width,c.height);return c}
export const ctx=c=>c.getContext('2d',{willReadFrequently:true});
export function crop(c,l,t,r,b){const x=clamp(Math.floor(l),0,c.width-1),y=clamp(Math.floor(t),0,c.height-1),w=Math.max(1,Math.min(c.width,Math.ceil(r))-x),h=Math.max(1,Math.min(c.height,Math.ceil(b))-y),o=cv(w,h);ctx(o).drawImage(c,x,y,w,h,0,0,w,h);return o}
export function scale(c,w,h){const o=cv(w,h);ctx(o).drawImage(c,0,0,o.width,o.height);return o}
export function rotate(c,deg){deg=((deg%360)+360)%360;if(!deg)return c;let o=cv(deg===90||deg===270?c.height:c.width,deg===90||deg===270?c.width:c.height);let x=ctx(o);x.translate(o.width/2,o.height/2);x.rotate(deg*Math.PI/180);x.drawImage(c,-c.width/2,-c.height/2);return o}
export const blob=(c,type='image/jpeg',q=.91)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Không tạo được ảnh')),type,q));
export function gray(c){const d=ctx(c).getImageData(0,0,c.width,c.height).data,a=new Uint8Array(c.width*c.height);for(let j=0,k=0;j<a.length;j++,k+=4)a[j]=(d[k]*77+d[k+1]*150+d[k+2]*29)>>8;return a}
export async function decodePhoto(f){let image,source=f;async function decode(b){try{return await createImageBitmap(b,{imageOrientation:'from-image'})}catch{let u=URL.createObjectURL(b);try{return await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=u})}finally{URL.revokeObjectURL(u)}}}try{image=await decode(source)}catch{if(!/heic|heif/i.test(f.name||f.type))throw new Error('Không đọc được ảnh '+(f.name||''));const converted=await window.heic2any({blob:f,toType:'image/jpeg',quality:.95});source=Array.isArray(converted)?converted[0]:converted;image=await decode(source)}let w=image.width,h=image.height,fac=Math.min(1,4200/Math.max(w,h),Math.sqrt(12500000/(w*h)));const c=cv(w*fac,h*fac);ctx(c).drawImage(image,0,0,c.width,c.height);image.close?.();return c}
function polyarea(q){return Math.abs(q.reduce((z,p,i)=>z+p[0]*q[(i+1)%q.length][1]-q[(i+1)%q.length][0]*p[1],0))/2}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function hull(p){p=p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let lo=[],hi=[];for(const v of p){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v)}for(const v of [...p].reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v)}return lo.slice(0,-1).concat(hi.slice(0,-1))}
export function sortQuad(q){if(q.length!==4)throw Error('Cần chọn đủ 4 góc');const mid=[q.reduce((a,p)=>a+p[0],0)/4,q.reduce((a,p)=>a+p[1],0)/4];q=[...q].sort((a,b)=>Math.atan2(a[1]-mid[1],a[0]-mid[0])-Math.atan2(b[1]-mid[1],b[0]-mid[0]));let i=q.reduce((m,p,i)=>p[0]+p[1]<q[m][0]+q[m][1]?i:m,0);q=q.slice(i).concat(q.slice(0,i));if(polyarea(q)<.15||hull(q.map(x=>[...x])).length!==4)throw Error('Bốn góc không hợp lệ hoặc vùng giấy quá nhỏ');return q}
function detectQuadSeed(c){let f=Math.min(1,480/Math.max(c.width,c.height)),sm=scale(c,c.width*f,c.height*f),w=sm.width,h=sm.height,a=gray(sm);let edge=[],center=[];for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){let v=a[y*w+x];if(x<8||y<8||x>w-9||y>h-9)edge.push(v);if(x>w*.2&&x<w*.8&&y>h*.2&&y<h*.8)center.push(v)}const pct=(x,p)=>x.sort((a,b)=>a-b)[Math.floor((x.length-1)*p)];let bg=pct(edge,.55),paper=pct(center,.83);if(paper-bg<24&&edge.filter(x=>x>paper-45).length/edge.length>.78&&paper>150)return {quad:fullQuad(),confirmed:true,note:'Giữ nguyên ảnh phẳng'};
let best=null;for(let th of [Math.max(110,Math.min(228,(bg+paper)/2)),Math.max(120,paper-42),180,200]){const m=new Uint8Array(a.length);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if((a[i]+a[i-1]+a[i+1]+a[i-w]+a[i+w])/5>=th)m[i]=1}const seen=new Uint8Array(m.length),q=new Int32Array(m.length);let points=[],largest=0;for(let i=0;i<m.length;i++){if(!m[i]||seen[i])continue;let head=0,tail=1;q[0]=i;seen[i]=1;let boundary=[];while(head<tail){let j=q[head++],x=j%w,y=(j/w)|0;let b=false;for(const k of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1]){if(k<0||!m[k]){b=true;continue}if(!seen[k]){seen[k]=1;q[tail++]=k}}if(b)boundary.push([x/(w-1),y/(h-1)])}if(tail>largest){largest=tail;points=boundary}}if(largest<m.length*.17)continue;let p=hull(points),ha=polyarea(p);while(p.length>4){let i=p.reduce((mi,v,i)=>Math.abs(cross(p[(i+p.length-1)%p.length],v,p[(i+1)%p.length]))<Math.abs(cross(p[(mi+p.length-1)%p.length],p[mi],p[(mi+1)%p.length]))?i:mi,0);p.splice(i,1)}if(p.length!==4)continue;let area=polyarea(p);if(area<.2||area/ha<.86||area>.99)continue;let border=p.some(v=>v.some(x=>x<.009||x>.991));let score=area/ha+area*.16-(border?.3:0);if(!best||score>best.score)best={quad:sortQuad(p),score,border}}
if(best){let p=best.quad,m=[p.reduce((z,v)=>z+v[0],0)/4,p.reduce((z,v)=>z+v[1],0)/4];p=p.map(v=>v.map((x,i)=>clamp(m[i]+(x-m[i])*1.026,0,1)));for(let k=0;k<2;k++){let b=p[3-k],t=p[k];p[k]=t.map((x,i)=>clamp(x+(x-b[i])*.040,0,1))}return {quad:p,confirmed:false,note:best.border?'Mép giấy sát khung; xác nhận vùng cắt':'Đã tìm mép giấy; xem lại trước khi đọc'}}return {quad:fullQuad(),confirmed:false,note:'Chưa chắc mép giấy; chọn hoặc giữ toàn ảnh'}}

// Classical document scanner: robust long border lines + region candidate.
function sideIntersection(v,h){let d=1-v.a*h.a;if(Math.abs(d)<1e-6)return null;let x=(v.a*h.b+v.b)/d;return [x,h.a*x+h.b]}
function sideLine(p,q,vertical){let u=vertical?p[1]:p[0],v=vertical?p[0]:p[1],u2=vertical?q[1]:q[0],v2=vertical?q[0]:q[1];let a=(v2-v)/(u2-u||.0001);return {a,b:v-a*u}}
function edgeQuad(c,seed){
  let f=Math.min(1,720/Math.max(c.width,c.height)),sm=scale(c,c.width*f,c.height*f),w=sm.width,h=sm.height,g=gray(sm);sm.width=sm.height=1;
  function sample(x,y){if(x<0||x>1||y<0||y>1)return null;return g[Math.min(h-1,Math.round(y*(h-1)))*w+Math.min(w-1,Math.round(x*(w-1)))]}
  function score(line,side,t0=.12,t1=.88,N=40){
    let vertical=side===1||side===3,sign=side===0||side===3?1:-1,n=0,pos=0,neg=0,good=0,nearSum=0,span=0;const dd=(vertical?1/w:1/h);
    for(let j=0;j<N;j++){
      let t=t0+(t1-t0)*(j+.5)/N,u=line.a*t+line.b;
      let s1=vertical?sample(u+sign*3*dd,t):sample(t,u+sign*3*dd);
      let s2=vertical?sample(u-sign*3*dd,t):sample(t,u-sign*3*dd);
      let f1=vertical?sample(u+sign*8*dd,t):sample(t,u+sign*8*dd);
      let f2=vertical?sample(u-sign*8*dd,t):sample(t,u-sign*8*dd);
      if(s1==null||s2==null||f1==null||f2==null)continue;
      n++;let d=.55*(s1-s2)+.45*(f1-f2),near=s1-s2;
      // Long contrast across the edge (thin printed rules alone score poorly).
      let mag=Math.min(55,Math.abs(d),Math.abs(near)*1.8+2);
      if(d>=0)pos+=mag;else neg+=mag;
      if(mag>=5)good++;
      if(Math.abs(near)>=3)nearSum++;
      if(j<N*.22||j>N*.78)span+=mag;
    }
    if(n<N*.65)return 0;
    let dominant=Math.max(pos,neg),total=pos+neg,continuity=good/n;
    return (dominant*.82+total*.18)/N*(.38+.62*continuity)*(.65+.35*nearSum/n)+span/N*.10;
  }
  let candidates=[], sides=seed?.quad&&seed.quad.length===4?seed.quad:null;
  for(let side=0;side<4;side++){
    let vertical=side===1||side===3,outer=side===0||side===3,all=[];
    for(let a=-.52;a<=.521;a+=.026){
      // y at x=0.5 or x at y=0.5 is the boundary location.
      let lo=outer?.012:.58,hi=outer?.42:.988;
      for(let mid=lo;mid<=hi;mid+=.0065){let b=mid-a*.5,line={a,b},s=score(line,side);if(s>1)all.push({a,b,s,mid})}
    }
    all.sort((a,b)=>b.s-a.s);let top=[];
    for(let z of all){if(top.every(x=>Math.abs(z.mid-x.mid)>.018||Math.abs(z.a-x.a)>.055)){top.push(z);if(top.length>=7)break}}
    // Include sustained outer-perimeter candidates even when a printed block has higher contrast.
    const outward=z=>outer?(.42-z.mid):(z.mid-.58);
    let expanded=all.filter(z=>z.s>=Math.max(2.0,all[0]?.s*.09)).sort((a,b)=>(b.s/(all[0]?.s||1)+outward(b)*4)-(a.s/(all[0]?.s||1)+outward(a)*4));
    for(let z of expanded){if(top.every(x=>Math.abs(z.mid-x.mid)>.014||Math.abs(z.a-x.a)>.05)){top.push(z);if(top.length>=12)break}}
    // Optimize sub-pixel line position around each coarse candidate.
    for(let z of top){let best=z;for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++){let a=z.a+i*.0065,mid=z.mid+j*.0016,b=mid-a*.5,s=score({a,b},side);if(s>best.s)best={a,b,s,mid}}Object.assign(z,best)}
    if(sides){let line=sideLine(sides[side],sides[(side+1)%4],vertical);top.push({...line,s:score(line,side),mid:line.a*.5+line.b})}
    if(!top.length)return null;candidates.push(top);
  }
  let max=candidates.map(x=>Math.max(2,...x.map(y=>y.s))),best=null;
  for(let t of candidates[0])for(let r of candidates[1])for(let b of candidates[2])for(let l of candidates[3]){
    let q=[sideIntersection(l,t),sideIntersection(r,t),sideIntersection(r,b),sideIntersection(l,b)];
    if(q.some(x=>!x||x.some(y=>y<-.025||y>1.025)))continue;
    let a=polyarea(q);if(a<.29||a>.99)continue;
    if(q.some((v,i)=>cross(v,q[(i+1)%4],q[(i+2)%4])<.025))continue;
    let len=(a,b)=>Math.hypot((a[0]-b[0])*w,(a[1]-b[1])*h),ww=(len(q[0],q[1])+len(q[2],q[3]))/2,hh=(len(q[0],q[3])+len(q[1],q[2]))/2;
    if(ww/hh<.4||ww/hh>1.95)continue;
    let raw=[t,r,b,l],rawS=raw.map((z,i)=>z.s/max[i]),v=rawS.reduce((s,x)=>s+x,0)+a*4.2;
    // favor genuine sheet-size perimeter over inner table/text edges.
    if(sides&&!seed.confirmed){let as=polyarea(sides);if(a<as*.75)v-=.6;}
    if(!best||v>best.v){best={q,v,rawS,raw}}
  }
  if(!best)return null;
  // Validate edge completeness: a printed title may look like a paper edge,
  // but the two adjoining paper edges continue beyond it. Extend only when
  // both adjoining edges have real contrast along the newly included strip.
  let raw=best.raw.slice(),quad=best.q;
  for(let i=0;i<4;i++){
    let vertical=i===1||i===3,sign=i===0||i===3?-1:1,base=raw[i],chosen=null;
    for(let d=.012;d<=.09;d+=.003)for(let da=-.045;da<=.046;da+=.009){
      let a=base.a+da,mid=base.a*.5+base.b+sign*d,b=mid-a*.5,line={a,b};
      let rr=raw.slice();rr[i]=line;let [t,r,bo,l]=rr,qq=[sideIntersection(l,t),sideIntersection(r,t),sideIntersection(r,bo),sideIntersection(l,bo)];
      if(qq.some(x=>!x||x.some(y=>y<-.007||y>1.007))||polyarea(qq)>.985||qq.some((v,j)=>cross(v,qq[(j+1)%4],qq[(j+2)%4])<.025))continue;
      let adjacent=[(i+3)%4,(i+1)%4],ends=[i,(i+1)%4],ss=[];
      for(let j=0;j<2;j++){let k=adjacent[j],axis=k===1||k===3?1:0,e=ends[j],lo=Math.min(quad[e][axis],qq[e][axis]),hi=Math.max(quad[e][axis],qq[e][axis]);if(hi-lo<.009){ss.push(0);continue}ss.push(score(raw[k],k,lo+(hi-lo)*.18,hi-(hi-lo)*.20,19))}
      // Compare to neighbouring edges' normal contrast, so a contact shadow
      // on the desktop cannot justify extending a dark-background crop.
      if(ss.some((v,j)=>v<Math.max(5,raw[adjacent[j]].s*.29)))continue;
      let u=qq[i],v=qq[(i+1)%4],axis=vertical?1:0,lo=Math.min(u[axis],v[axis])+.02,hi=Math.max(u[axis],v[axis])-.02,es=score(line,i,lo,hi,60);
      if(es<3.5)continue;
      let score2=es*.7+Math.min(...ss)*.36+d*180;
      if(!chosen||score2>chosen.score2)chosen={line,qq,score2};
    }
    if(chosen){raw[i]=chosen.line;quad=chosen.qq}
  }
  best.raw=raw;best.q=quad;
  // check contrast along the actual selected border segments, not just central scan lines
  let edge=best.raw.map((line,i)=>{let p=best.q[i],q=best.q[(i+1)%4],vertical=i===1||i===3,lo=Math.min(p[vertical?1:0],q[vertical?1:0])+.025,hi=Math.max(p[vertical?1:0],q[vertical?1:0])-.025;return score(line,i,lo,hi,55)});
  return {...best,edge};
}
export function detectQuad(c){
  let seed;try{seed=detectQuadSeed(c)}catch{seed={quad:fullQuad(),confirmed:false,note:'Chưa chắc mép giấy'}}
  const ed=edgeQuad(c,seed);let q=seed.quad,used='region',certainty='low';
  if(ed){
    let med=[...ed.edge].sort((a,b)=>a-b)[1];
    let ar=polyarea(ed.q),as=polyarea(q);
    // Four sustained edges are especially useful when paper and table have similar colors.
    if(med>=3.0&&Math.min(...ed.edge)>=1.4&&ar>.42&&(!seed.confirmed||ar>.60)){
      if(seed.confirmed||as<.4||ar>=as*.84||med>=10){q=ed.q;used='edges';certainty=med>=8?'high':'medium'}
    }
  }
  let a=polyarea(q);
  if(used==='region'&&seed.confirmed){certainty='medium';q=fullQuad()}
  if(used==='edges'){
    let m=[q.reduce((z,v)=>z+v[0],0)/4,q.reduce((z,v)=>z+v[1],0)/4];
    // small safety margin; never trim pixels just inside detected border
    q=q.map(v=>v.map((x,i)=>clamp(m[i]+(x-m[i])*1.012,0,1)));
  }
  let ww=(Math.hypot((q[0][0]-q[1][0])*c.width,(q[0][1]-q[1][1])*c.height)+Math.hypot((q[3][0]-q[2][0])*c.width,(q[3][1]-q[2][1])*c.height))/2;
  let hh=(Math.hypot((q[0][0]-q[3][0])*c.width,(q[0][1]-q[3][1])*c.height)+Math.hypot((q[1][0]-q[2][0])*c.width,(q[1][1]-q[2][1])*c.height))/2;
  let rotation=ww>hh*1.12?90:0;
  let note=certainty==='high'?'Đã tìm 4 mép giấy; xem bản scan trước khi lưu':certainty==='medium'?'Đã đề xuất vùng giấy; kiểm tra đủ 4 góc':'Mép giấy chưa rõ — chỉnh 4 góc trước khi lưu';
  if(Math.min(ww,hh)<1200)note+=' · Vùng giấy nhỏ, nên chụp gần hơn';
  return {quad:q,confirmed:false,note,rotation,certainty,method:used,edge:ed?.edge?.map(x=>Math.round(x*10)/10)};
}
function solve(A,b){A=A.map((r,i)=>r.concat(b[i]));for(let i=0;i<8;i++){let k=i;for(let j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[k][i]))k=j;[A[i],A[k]]=[A[k],A[i]];if(Math.abs(A[i][i])<1e-11)throw Error('Góc cắt không hợp lệ');let d=A[i][i];for(let j=i;j<=8;j++)A[i][j]/=d;for(let k=0;k<8;k++)if(k!==i){let m=A[k][i];for(let j=i;j<=8;j++)A[k][j]-=m*A[i][j]}}return A.map(r=>r[8])}

function normalizeScan(o,mode){
  let W=o.width,H=o.height,im=ctx(o).getImageData(0,0,W,H),a=new Uint8Array(W*H);
  for(let j=0,k=0;j<a.length;j++,k+=4)a[j]=(im.data[k]*77+im.data[k+1]*150+im.data[k+2]*29)>>8;
  if(mode==='gray'){for(let j=0,k=0;j<a.length;j++,k+=4)im.data[k]=im.data[k+1]=im.data[k+2]=a[j];ctx(o).putImageData(im,0,0);return o}
  // Estimate paper illumination using overlapping robust bright percentiles.
  // Tiles are large enough to retain printed number/barcode strokes.
  const tile=Math.max(52,Math.round(Math.max(W,H)/56)),cols=Math.ceil(W/tile),rows=Math.ceil(H/tile),g=new Float32Array(cols*rows),smooth=new Float32Array(g.length);
  const bins=new Uint32Array(256);
  for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
    bins.fill(0);let n=0;
    const x0=Math.max(0,Math.floor((tx-.2)*tile)),x1=Math.min(W,Math.ceil((tx+1.2)*tile)),y0=Math.max(0,Math.floor((ty-.2)*tile)),y1=Math.min(H,Math.ceil((ty+1.2)*tile));
    for(let y=y0;y<y1;y+=3)for(let x=x0;x<x1;x+=3){bins[a[y*W+x]]++;n++}
    let k=0,q=255;for(let v=0;v<256;v++){k+=bins[v];if(k>=n*.87){q=v;break}}
    g[ty*cols+tx]=Math.max(50,q);
  }
  // Suppress dark printed header/line contamination in the background model;
  // keep abrupt lighting changes instead of smoothing large shadows into text.
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    let vals=[];for(let yy=Math.max(0,y-1);yy<=Math.min(rows-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(cols-1,x+1);xx++)vals.push(g[yy*cols+xx]);
    vals.sort((a,b)=>a-b);let q=g[y*cols+x],med=vals[vals.length>>1],upper=vals[Math.floor(vals.length*.75)];
    smooth[y*cols+x]=q<med*.62?med:q<med*.87?.35*q+.65*med:.80*q+.20*upper;
  }
  let v=new Uint8Array(a.length);
  for(let y=0;y<H;y++){let gy=clamp(y/tile-.5,0,rows-1),iy=gy|0,fy=gy-iy,by=Math.min(iy+1,rows-1);
    for(let x=0;x<W;x++){
      let gx=clamp(x/tile-.5,0,cols-1),ix=gx|0,fx=gx-ix,bx=Math.min(ix+1,cols-1),bg=(smooth[iy*cols+ix]*(1-fx)+smooth[iy*cols+bx]*fx)*(1-fy)+(smooth[by*cols+ix]*(1-fx)+smooth[by*cols+bx]*fx)*fy;
      let t=clamp((a[y*W+x]/Math.max(50,bg)-.075)/.865,0,1);
      // Near-white paper is white; faint printed ink retains grayscale detail.
      v[y*W+x]=Math.round(255*Math.pow(t,1.18));
    }
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let n=y*W+x,z=v[n];
    if(x>0&&x<W-1&&y>0&&y<H-1){let avg=(v[n-1]+v[n+1]+v[n-W]+v[n+W]+z*4)/8;z=clamp(z+.68*(z-avg),0,255)}
    if(mode==='bw')z=z<166?0:255;
    else if(z>246)z=255;
    let k=n*4;im.data[k]=im.data[k+1]=im.data[k+2]=z;im.data[k+3]=255
  }
  ctx(o).putImageData(im,0,0);return o
}
function straighten(c){
  let f=Math.min(1,700/Math.max(c.width,c.height)),sm=scale(c,c.width*f,c.height*f),w=sm.width,h=sm.height,a=gray(sm),ix=[];
  sm.width=sm.height=1;
  // Horizontal rule/text projection. Only act on a strong independent signal.
  for(let y=Math.floor(h*.035);y<h*.94;y+=1)for(let x=Math.floor(w*.12);x<w*.91;x+=2)if(a[y*w+x]<130)ix.push([x,y]);
  if(ix.length<200)return c;
  function score(deg){let k=Math.tan(deg*Math.PI/180),p=new Uint32Array(h+40);for(let [x,y] of ix){let j=Math.round(y+k*(x-w*.5))+20;if(j>=0&&j<p.length)p[j]++}let s=0;for(let z of p)s+=z*z;return s}
  let base=score(0),best=base,angle=0;for(let d=-2;d<=2.01;d+=.25){let s=score(d);if(s>best){best=s;angle=d}}
  if(Math.abs(angle)<.45||best<base*1.18)return c;
  let rad=angle*Math.PI/180,W=Math.ceil(c.width*Math.cos(rad)+c.height*Math.abs(Math.sin(rad))),H=Math.ceil(c.height*Math.cos(rad)+c.width*Math.abs(Math.sin(rad))),o=cv(W,H),x=ctx(o);x.translate(W/2,H/2);x.rotate(rad);x.drawImage(c,-c.width/2,-c.height/2);c.width=c.height=1;return o;
}
export function rectify(c,q,rotation=0,mode='scan'){
  q=sortQuad(q).map(([x,y])=>[x*(c.width-1),y*(c.height-1)]);
  let dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),w=Math.max(dist(q[0],q[1]),dist(q[2],q[3])),h=Math.max(dist(q[0],q[3]),dist(q[1],q[2]));
  // Packing List is a portrait document. Restore a near-A4 physical aspect for
  // strongly perspective-skewed shots, keeping full crop and native sampling.
  let ratio=w/h;
  if(mode!=='color'&&ratio>.54&&ratio<.86){w=h*(Math.SQRT1_2)}
  else if(mode!=='color'&&ratio>1.16&&ratio<1.85){h=w*Math.SQRT1_2}
  let f=Math.min(1,3508/Math.max(w,h),Math.sqrt(10500000/(w*h))),o=cv(w*f,h*f),W=o.width,H=o.height,A=[],B=[];
  if(Math.min(W,H)<300)throw Error('Vùng giấy quá nhỏ. Hãy chụp lại gần hơn.');
  [[0,0],[W-1,0],[W-1,H-1],[0,H-1]].forEach(([x,y],i)=>{let [u,v]=q[i];A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);B.push(u,v)});
  let [a,b,k,d,e,l,g,j]=solve(A,B),src=ctx(c).getImageData(0,0,c.width,c.height),dst=ctx(o).createImageData(W,H),s=src.data,t=dst.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let z=g*x+j*y+1,px=clamp((a*x+b*y+k)/z,0,c.width-1),py=clamp((d*x+e*y+l)/z,0,c.height-1),ix=px|0,iy=py|0,fx=px-ix,fy=py-iy,x2=Math.min(ix+1,c.width-1),y2=Math.min(iy+1,c.height-1),n=(y*W+x)*4;
    let A=(iy*c.width+ix)*4,B=(iy*c.width+x2)*4,C=(y2*c.width+ix)*4,D=(y2*c.width+x2)*4;
    if(mode==='color'){for(let k=0;k<3;k++)t[n+k]=(s[A+k]*(1-fx)+s[B+k]*fx)*(1-fy)+(s[C+k]*(1-fx)+s[D+k]*fx)*fy;}
    else{let g0=(s[A]*77+s[A+1]*150+s[A+2]*29)>>8,g1=(s[B]*77+s[B+1]*150+s[B+2]*29)>>8,g2=(s[C]*77+s[C+1]*150+s[C+2]*29)>>8,g3=(s[D]*77+s[D+1]*150+s[D+2]*29)>>8;
      let v=(g0*(1-fx)+g1*fx)*(1-fy)+(g2*(1-fx)+g3*fx)*fy;t[n]=t[n+1]=t[n+2]=v;}
    t[n+3]=255;
  }
  ctx(o).putImageData(dst,0,0);
  let r=rotate(o,rotation);if(r!==o)o.width=o.height=1;o=r;
  if(mode==='color')return o;
  o=normalizeScan(o,mode);
  if(mode==='scan'||mode==='bw')o=straighten(o);
  return o;
}
export function scanQuality(c){
  let f=Math.min(1,900/Math.max(c.width,c.height)),sm=scale(c,c.width*f,c.height*f),w=sm.width,h=sm.height,a=gray(sm);sm.width=sm.height=1;
  let edge=0,sharp=0,ink=0,white=0,n=0;
  for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){let i=y*w+x,v=a[i];n++;if(v<140)ink++;if(v>=245)white++;let grad=Math.max(Math.abs(a[i+1]-a[i-1]),Math.abs(a[i+w]-a[i-w]));if(grad>18){edge++;sharp+=grad}}
  let notes=[];
  if(Math.min(c.width,c.height)<1350)notes.push('Ảnh có độ phân giải thấp, chữ nhỏ có thể khó đọc');
  if(edge&&sharp/edge<35)notes.push('Nét chữ có vẻ mềm; nên lấy nét/chụp lại');
  if(ink/n<.002)notes.push('Rất ít chữ tối, kiểm tra ảnh bị lóa/mờ');
  if(white/n<.36)notes.push('Nền còn tối; thử chế độ scan rõ chữ hoặc chụp lại');
  return {width:c.width,height:c.height,whitePct:Math.round(white/n*100),note:notes.join(' · ')||'Không có cảnh báo chất lượng cơ bản.'}
}
