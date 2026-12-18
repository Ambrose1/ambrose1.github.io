(() => {
'use strict';
const $ = id=>document.getElementById(id);
const stage=$('scene'), canvas=$('world'), ctx=canvas.getContext('2d',{alpha:true});
const TAU=Math.PI*2,{sin,cos,pow,abs,max,min,PI,exp,sqrt}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>max(a,min(v,b));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const lerp=(a,b,u)=>a+(b-a)*u;
let seed=371, rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const rand=(a,b)=>a+(b-a)*rnd();
const make=(w,h=w)=>{let a=document.createElement('canvas');a.width=Math.ceil(w);a.height=Math.ceil(h);return a};
function grad(c,x,y,r,colors){
 const a=c.createRadialGradient(x,y,0,x,y,r);
 for(const [at,col] of colors)a.addColorStop(at,col);
 return a;
}
function point(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function line(c,x,y,u,v,color,w){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function sprite(color,star=false,halo=false){
 const a=make(128),p=a.getContext('2d');
 const stops=halo?[[0,1],[.22,.67],[.54,.24],[1,0]]:[[0,1],[.045,1],[.095,.83],[.17,.49],[.32,.19],[.6,.07],[1,0]];
 point(p,64,64,64,grad(p,64,64,64,stops.map(([k,m])=>[k,'rgba('+color+','+m+')'])));
 if(star){
  p.translate(64,64);p.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){
   p.rotate(PI/4);let r=i%2===1?63:27,l=i%2?3.2:1.7;
   let g=p.createLinearGradient(0,0,r,0);g.addColorStop(0,'#fffce9');g.addColorStop(1,'rgba('+color+',0)');
   p.fillStyle=g;p.beginPath();p.moveTo(0,l);p.quadraticCurveTo(6,.5,r,0);p.quadraticCurveTo(6,-.5,0,-l);p.fill()
  }
 }
 return a
}
const gold=sprite('255,157,44'),cream=sprite('255,235,172'),sky=sprite('172,206,255'),flake=sprite('241,248,255',false,true),flare=sprite('255,208,100',true),blueStar=sprite('188,217,255',true),haze=sprite('255,147,38',false,true);
function shine(c,img,x,y,size,alpha=1,scaleY=1){
 if(alpha<.005||size<.02)return;
 c.globalAlpha=min(alpha,1);c.drawImage(img,x-size,y-size*scaleY,size*2,size*2*scaleY);c.globalAlpha=1;
}
let W,H,D,Y,S,X,F,tree,mirror,bobs=[],sparks=[],garlands=[],stars=[],snow=[],lights=[],wisps=[],sceneTime=0,boom=-40;
let immersive=false,drag=0,last;
const lamp=['#ff9b37','#fda344','#ffd58a','#ffe9ae','#fff2c0','#fffada'];
function bauble(c,x,y,r,t){
 const palette=[
 ['#ffaca0','#ff4c43','#a5081e','#500a1d','#ef6444'],
 ['#fff2bc','#ffcc6a','#bb6612','#632c0a','#ffc14c'],
 ['#ffffff','#fff6d4','#e5b479','#815236','#ffe8aa']
 ][t];
 c.save();c.translate(x,y);
 line(c,0,-r*1.99,0,-r,'#c38944',1.12);
 c.fillStyle='#f8c978';c.fillRect(-r*.23,-r*1.23,.46*r,r*.32);
 point(c,0,0,r+1.6,'#5d281b');
 const ball=c.createRadialGradient(-r*.34,-r*.46,0,0,0,r);
 [0,.26,.6,.89,1].forEach((v,i)=>ball.addColorStop(v,palette[i]));
 point(c,0,0,r,ball);
 c.strokeStyle=t===0?'#ffb87888':'#fff4cbbb';c.lineWidth=.95;c.beginPath();c.arc(0,0,r*.85,.66,2.45);c.stroke();
 c.fillStyle='#ffffe8ed';c.beginPath();c.ellipse(-r*.32,-r*.52,r*.27,r*.12,-.6,0,TAU);c.fill();
 if(r>13){point(c,.36*r,-.54*r,1.3,'#fffac3');point(c,.5*r,-.35*r,.85,'#ffe79e')}
 c.restore()
}
function topper(c){
 c.save(); c.globalCompositeOperation='lighter';
 shine(c,haze,0,0,166,.35);shine(c,gold,0,0,135,.69);shine(c,cream,0,0,148,.42,.033);
 c.globalCompositeOperation='source-over';const star=[];
 for(let i=0;i<10;i++){
  let a=i*PI/5-PI/2,r=i%2?25:58;
  star.push([r*cos(a),r*sin(a)]);
 }
 const faces=['#ffcf64','#fffde4','#fff5ad','#d88526','#ffe39c','#fffad0','#ffe98a','#df8922','#fff4ba','#fff6d0'];
 for(let i=0;i<10;i++){
  let a=star[i],b=star[(i+1)%10],f=c.createLinearGradient(0,0,a[0]+b[0],a[1]+b[1]);
  f.addColorStop(0,'#fff8cf');f.addColorStop(.4,faces[i]);f.addColorStop(1,i%2?'#ffedaa':'#ffad38');
  c.fillStyle=f;c.strokeStyle=faces[i];c.lineWidth=.72;c.beginPath();c.moveTo(0,0);c.lineTo(...a);c.lineTo(...b);c.closePath();c.fill();c.stroke()
 }
 c.strokeStyle='#fff6ba';c.lineWidth=2.5;c.beginPath();star.forEach(v=>c.lineTo(...v));c.closePath();c.stroke();
 c.globalCompositeOperation='lighter';shine(c,flare,0,0,92,.74);c.restore()
}
// Fine branchlets are cached once. Only their lights, the orbit and the water are redrawn.
function grow(){
 const res=1.2;
 tree=make(res*1200,res*1300);const c=tree.getContext('2d');
 c.scale(res,res);c.translate(600,170);c.lineCap='round';
 const pine=['#14211f','#142c27','#12312b','#273422','#46402b','#214034','#61522d','#8c602d'];
 bobs=[];sparks=[];lights=[];garlands=[];
 shine(c,haze,0,728,554,.13,1.25);shine(c,haze,0,333,237,.117,1.6);
 c.fillStyle='#3a241c';c.fillRect(-23,461,46,517);
 const tiers=[.095,.145,.20,.258,.323,.388,.455,.523,.59,.66,.735,.812,.883,.956];
 for(let i=tiers.length-1;i>=0;i--){
  let level=tiers[i],radius=366*pow(level,1.12)+11;
  const rows=10+Math.floor(22*level),branches=[];
  for(let n=0;n<rows;n++){
   let a=(n+rnd()*.77)*TAU/rows,z=sin(a),amp=radius*rand(.87,1.08);
   branches.push({z,x:amp*cos(a),y:level*971+z*amp*.163+rand(-15,12),a,amp})
  }
  branches.sort((a,b)=>a.z-b.z);
  for(let b of branches){
   let yy=b.y-(64+103*level)*rand(.8,1.15),pX=0,pY=yy;
   const count=~~(b.amp*.16+10);
   for(let n=1;n<=count;n++){
    let u=n/count,x=b.x*u+rand(-4,4),y=lerp(yy,b.y,u)+sin(u*PI)*(18+20*level)+rand(-5,5);
    line(c,pX,pY,x,y,'#14251a',12*(1-u)+1.6);
    pX=x;pY=y;
    const s=rand(18,42)*(1-.59*u)*(.72+.28*level);
    for(let side of [-1,1]){
     let ax=x+side*s*rand(.55,1.4),ay=y+rand(-18,22),tone=rnd();
     line(c,x,y,ax,ay,pine[~~(tone*6)],rand(2.4,6.2));
     for(let m=0;m<5;m++){
      let d=rnd(),dx=lerp(x,ax,d),dy=lerp(y,ay,d),ex=dx+side*rand(2,17),ey=dy+rand(-13,8);
      line(c,dx,dy,ex,ey,pine[~~(rnd()*8)],rand(.64,2.2));
      if(m===0&&rnd()>.46){
       let hot=rnd();point(c,ex,ey,rand(.46,1.81),hot>.54?'#ffc064':'#b27737')
      }
     }
    }
    if(n%2===0||rnd()<.28){
     let light=rnd(),Y=y+rand(-13,12),X=x+rand(-12,12);
     lights.push([X,Y,light,rnd(),rnd()])
    }
   }
  }
 }
 c.globalCompositeOperation='lighter';
 for(const [x,y,a,b,s] of lights){
  let size=.52+b*b*2.65;
  const falloff=.44+.46*clamp(abs(x)/(.24*y+1));
  if(a>.55)shine(c,gold,x,y,7+size*4.55,a*.58*falloff);
  if(s>.91)shine(c,haze,x,y,16+b*17,.134*falloff);
  c.globalAlpha=.23+a*.70;point(c,x,y,size*(.83+.2*falloff),lamp[~~(a*5.99)]);c.globalAlpha=1;
  if(s>.916)sparks.push({x,y,size,phase:rand(0,TAU),speed:rand(1,4),big:rnd()>.9});
 }
 for(let i=0;i<4400;i++){
  let u=sqrt(rnd()),x=(rnd()-.5)*730*pow(u,1.08),y=35+u*895+rand(-19,16);
  c.globalAlpha=rand(.16,.98);point(c,x,y,.25+pow(rnd(),3)*1.85,lamp[~~(rnd()*5.96)]);
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 // Hanging vintage candy-red glass, champagne gold and pearl ornaments.
 for(let i=0;i<1700&&bobs.length<64;i++){
  let y=rand(146,938),x=rand(-1,1)*(y-35)*.338,r=rand(7.2,17)*(.62+y/2110);
  if(bobs.some(b=>Math.hypot(b.x-x,b.y-y)<(b.r+r)*1.56+9))continue;
  let t=bobs.length%5;t=t===1||t===3?1:t===4?2:0;
  bobs.push({x,y,r,t});bauble(c,x,y,r,t);
 }
 // A continuous strand crosses the silhouette, alternately in front of and behind the boughs.
 function orbit(u){
  const angle=TAU*(4.52*u+.115),depth=cos(angle),r=420*pow(u,1.045)+12;
  return {x:r*sin(angle),y:41+u*893+depth*(.073*r+8),depth};
 }
 c.globalCompositeOperation='lighter';
 let last;
 for(let j=0;j<=1300;j++){
  const u=j/1300,p=orbit(u);garlands.push(p);
  if(p.depth<-.31){last=null;continue}
  const glow=smooth((p.depth+.33)/.57)*.85;
  if(last){
   c.globalAlpha=.64*glow;
   line(c,last.x,last.y,p.x,p.y,'#ffe992',1.05);
   c.globalAlpha=.54*glow;
   line(c,last.x,last.y+5+sin((j-1)*.054)*7,p.x,p.y+5+sin(j*.054)*7,'#ffd184',.79);
   c.globalAlpha=1;
  }
  if(j%2===0)shine(c,gold,p.x,p.y,26,.24*glow);
  if(j%6===0)shine(c,cream,p.x,p.y,10,.69*glow);
  c.globalAlpha=glow;
  for(let s=0;s<6;s++){
   let r=rand(.44,1.9);
   point(c,p.x+rand(-6,6),p.y+rand(-1,1)*pow(rnd(),2)*24,r,s%3?'#ffd36a':'#fffada');
  }
  c.globalAlpha=1;last=p;
 }
 for(let i=0;i<925;i++){
  let u=rand(.06,1),a=rnd()>.5?1:-1,x=a*u*(365+pow(rnd(),2)*110),y=u*924+rand(-35,36);
  c.globalAlpha=rand(.14,.78);
  point(c,x,y,rand(.41,1.81),'#ffd069');
  if(i%11===0)sparks.push({x,y,size:rand(.4,1.9),phase:rand(0,TAU),speed:rand(1.1,3.7),big:false})
 }
 c.globalAlpha=1;
 for(let i=0;i<245;i++){
  let a=rnd()*TAU,r=sqrt(rnd()),x=412*r*cos(a),y=965+r*35*sin(a);
  shine(c,gold,x,y,rand(5,22),rand(.19,.78),.51);
  point(c,x,y,rand(.5,2.15),'#ffcb7c');
 }
 shine(c,haze,0,976,444,.33,.072);
 shine(c,gold,0,984,435,.53,.024);shine(c,cream,0,984,230,.82,.02);
 topper(c);
 mirror=make(500,260);const m=mirror.getContext('2d');
 m.filter='blur(1.1px)';m.translate(250,0);m.scale(1,-1);
 m.drawImage(tree,0,0,tree.width,tree.height*.88,-250,-280,500,280);
 m.filter='none';m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='destination-in';
 let fade=m.createLinearGradient(0,0,0,191);fade.addColorStop(0,'#000c');fade.addColorStop(.44,'#0005');fade.addColorStop(1,'#0000');
 m.fillStyle=fade;m.fillRect(0,0,500,260)
}
function resize(){
 let h=window.innerHeight;
 if(window.visualViewport&&Math.abs(window.visualViewport.scale-1)<.035)h=Math.round(window.visualViewport.height);
 document.documentElement.style.setProperty('--h',h+'px');
 W=stage.clientWidth;H=stage.clientHeight;X=W/2;D=min(2.35,Math.sqrt(2780000/(W*H)),window.devicePixelRatio||1);
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 const top=$('greeting').getBoundingClientRect().bottom;
 const bottom=$('open').getBoundingClientRect().top;
 F=min(H*.786,bottom-max(22,H*.041));
 let desired=max(H*.253,top+H*.072);
 S=min((F-desired)/1000,W/951);S=max(.075,S);Y=F-1000*S;
 $('spark').style.cssText='top:'+(Y-S*90)+'px;height:'+1080*S+'px;width:'+min(W,936*S)+'px';
 if(!tree){seed=417;grow()}
 seed=163;stars=Array.from({length:min(200,~~(W*H/4000))},()=>[rnd()*W,rnd()*H*.67,rand(3.5,12),rnd()*TAU,rand(.6,1.8)]);
 snow=Array.from({length:min(332,105+~~(W*H/6000))},()=>({x:rand(-60,W+60),y:rand(-60,H+60),v:rand(.15,1.04),a:rand(0,TAU),drift:rand(.28,.73)}));
}
function water(t){
 const h=min(520,(H-F)/S);
 ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha=.55;
 for(let y=0;y<h;){
  const dy=2.6+2.9*pow(sin(y*.393+3.21),2);
  const amp=(6+41*y/h),ox=amp*(sin(y*.27-t*2.52)*.58+cos(y*.124-t*1.37)*.75+.48*sin(y*.63+t*3.78));
  const sy=(y+3.5*abs(sin(y*.37-t*2.16)))*.407;
  ctx.drawImage(mirror,0,sy,500,1.65,ox-600,985+y,1200,dy+.33);
  y+=dy
 }
 ctx.globalAlpha=1;
 for(let i=0;i<172;i++){
  let a=sin(i*751.81),x=cos(i*4.364)*a*393,y=8+pow(abs(sin(892*i)),3)*h;
  let amt=pow(.5+.5*sin(i*32+t*(1.51+.85*a)),3)*(.66*(1-y/h));
  shine(ctx,i%5===0?cream:gold,x,984+y,12+11*(a+1)+6*sin(y+t),amt,.1);
 }
 ctx.globalCompositeOperation='source-over'
}
function twinkle(t,age){
 ctx.globalCompositeOperation='lighter';
 let wave=age>0&&age<2.3;
 for(const l of sparks){
  let level=pow(.5+.5*sin(l.phase+l.speed*t),4);
  if(wave)level+=.9*exp(-pow((l.y-1070+age*805)/92,2));
  if(level<.055)continue;
  if(l.big)shine(ctx,flare,l.x,l.y,(18+12*l.size)*(.4+.8*level),.93*level);
  else shine(ctx,cream,l.x,l.y,5+l.size*6,level*.73);
 }
 for(let j=0;j<5;j++){
  let p=(t*.145+j/5)%1;
  for(let k=0;k<37;k++){
   let l=garlands[~~(((p-k*.00079+1)%1)*1300)];
   if(l.depth<-.32)continue;
   let a=smooth((l.depth+.33)/.69)*(1-k/37);
   shine(ctx,k===0?flare:cream,l.x,l.y,k===0?36:13,a*(k===0?.94:.33))
  }
 }
 shine(ctx,flare,0,0,108+sin(t*2.3)*19,.58+.22*sin(t*2.3));
 shine(ctx,cream,0,0,168+cos(t*1.5)*58,.53,.021);
 for(let j=0;j<163;j++){
  let u=(t*.088*(1+.5*cos(j*18))+j*.018345)%1;
  let x=sin(j*13.8+t*.26)*(1-u*.71)*(334+128*cos(j*.54));
  shine(ctx,j%4?gold:cream,x,942-u*835,8+6*sin(j*33),pow(sin(u*PI),1.4)*.78)
 }
 ctx.globalCompositeOperation='source-over'
}
// A pair of light-painted fish spiral up around the tree after a touch.
function heart(u,r){return [16*pow(sin(u),3)*r,(-13*cos(u)+5*cos(2*u)+2*cos(3*u)+cos(4*u))*r]}
function miracle(age){
 if(age<0||age>7)return;
 ctx.globalCompositeOperation='lighter';
 for(let j=0;j<2;j++){
  const cold=j===0;
  function path(u){
   let angle=TAU*(u*1.25-.25)+PI*j,amp=(1-pow(u,4))*425;
   let x=amp*sin(angle),y=961-961*u+(amp*.21+7)*cos(angle);
   return [x,y]
  }
  let u=clamp(age/3.75);
  for(let d=0;d<125;d++){
   let v=u-.0033*d;if(v<0)break;
   let [x,y]=path(v),k=1-d/125;
   let a=smooth(age*3)*smooth((4.36-age)/.63);
   shine(ctx,cold?sky:gold,x+sin(d*54.67)*23*(1-k),y+cos(d*24.3)*36*(1-k),5+11*k,a*k*.77)
  }
  const visible=smooth(age*3)*smooth((3.94-age)*3);
  if(visible>0)swim(u,path,cold,visible,age)
 }
 let k=age-3.56;
 if(k>0){
  let s=1-exp(-2.6*k);
  shine(ctx,flare,0,0,210+86*s,smooth(k*4)*smooth(1.61-k));
  for(let i=0;i<180;i++){
   let [x,y]=heart(i/180*TAU,12.8);
   x=x*s+23*sin(i*2.1)*k;y=(y+127)*s+k*k*32+22*cos(i*2.72)*k;
   shine(ctx,i%7===0?flare:cream,x,y,i%7?10:29,smooth(k*7)*smooth(2.79-k)*(.7+.23*cos(6*age+i)))
  }
 }
 ctx.globalCompositeOperation='source-over'
}
function swim(u,path,cold,a,t){
 let [x,y]=path(u),[x1,y1]=path(u-.002);
 const color=cold?'#aee4ff':'#ffc579';
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-y1,x-x1));ctx.scale(.92,.92);
 shine(ctx,cold?sky:gold,-32,0,80,.73*a);
 ctx.globalAlpha=a;
 let fish=ctx.createLinearGradient(2,0,-121,0);
 fish.addColorStop(0,'#fffff1');fish.addColorStop(.37,color);fish.addColorStop(1,cold?'rgba(124,206,255,.15)':'rgba(255,180,72,.15)');
 ctx.fillStyle=fish;ctx.beginPath();ctx.moveTo(1,0);let bend=sin(t*7)*12;
 ctx.bezierCurveTo(-23,-23,-46,-11,-72,bend);ctx.bezierCurveTo(-45,5,-25,24,1,0);ctx.fill();
 for(let j of [-1,1]){
  ctx.beginPath();ctx.moveTo(-54,bend*.51);
  ctx.bezierCurveTo(-82,bend-j*20,-90,-bend-25*j,-139,-bend-17*j);
  ctx.bezierCurveTo(-100,-bend-24*j,-89,bend+j*18,-54,bend*.51);
  ctx.fill();
  ctx.beginPath();ctx.moveTo(-18,6*j);ctx.quadraticCurveTo(-32,25*j,-58,(20+sin(t*8)*6)*j);ctx.lineTo(-31,j*6);ctx.fill()
 }
 ctx.globalCompositeOperation='source-over';point(ctx,-12,-2,1.75,cold?'#3974a3':'#a65719');
 ctx.restore()
}
function winter(t,dt){
 let speed=clamp(H/780,.72,1.48);
 const soft=reduce ? .17 : 1;
 for(let i=0;i<snow.length;i++){
  let s=snow[i];
  let z=s.v,front=i%9===0;
  s.y+=dt*speed*soft*(12+z*z*52)*(front?1.54:1);
  if(s.y>H+35){s.y=-30;s.x=rnd()*(W+55)-30}
  let x=s.x+sin(t*s.drift+s.a)*34*soft+drag*z*34;
  let r=(front?2.1:1)*speed*(.44+1.27*z*z);
  let strength=clamp(.27+z*.57+.16*sin(t*1.47+s.a))*(s.y<H*.208?.54:1);
  if(front)shine(ctx,flake,x,s.y,3.8*r,strength*.67);
  else {ctx.globalAlpha=strength;point(ctx,x,s.y,r,'#f1f7ff')}
 }
 ctx.globalAlpha=1
}
function cosmos(t){
 ctx.globalCompositeOperation='lighter';
 for(let [x,y,r,a,f] of stars)shine(ctx,blueStar,x,y,r,pow(.5+.5*cos(t*f+a),4)*.81);
 if(!reduce)for(let i=0;i<2;i++){
  let s=(t+4.87*i+2.8)%11.3/1.5;
  if(s>1)continue;
  let x=W*(i?.63:.95)-s*min(W*.48,H*.5),y=H*(.033+.245*s),d=clamp(H*.147,52,170),a=sin(PI*s);
  let tail=ctx.createLinearGradient(x,y,x+d,y-d*.48);
  tail.addColorStop(0,'#fff4c3');tail.addColorStop(.29,'#dbedff88');tail.addColorStop(1,'#d8f2ff00');
  ctx.globalAlpha=a;line(ctx,x,y,x+d,y-.48*d,tail,1.21);
  shine(ctx,flare,x,y,12,a)
 }
 ctx.globalCompositeOperation='source-over'
}
function frame(now){
 if(document.hidden)return;
 const elapsed=last===undefined?0:(now-last)*.001;
 const minFrame=reduce?1/12:(W*H>2200000?1/30:1/48);
 if(last!==undefined&&elapsed<minFrame-.002){requestAnimationFrame(frame);return}
 last=now;
 let dt=min(.066,elapsed);sceneTime+=dt;
 let t=sceneTime,age=t-boom;
 ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
 cosmos(reduce?t*.14:t);
 ctx.save();ctx.translate(X,Y);ctx.scale(S,S);
 water(t*(reduce?.12:1));
 ctx.drawImage(tree,-600,-170,1200,1300);
 twinkle(t*(reduce?.21:1),age);
 miracle(age);ctx.restore();
 winter(t,dt);drag*=exp(-dt*3.2);
 ctx.globalCompositeOperation='lighter';
 for(let i=wisps.length-1;i>=0;i--){
  let w=wisps[i],life=(t-w.t)/w.life;
  if(life>1){wisps.splice(i,1);continue}
  w.x+=w.dx*dt;w.y+=w.dy*dt;w.dy+=37*dt;
  shine(ctx,w.sprite,w.x,w.y,w.s*(1-life*.6),1-life)
 }
 ctx.globalCompositeOperation='source-over';
 requestAnimationFrame(frame)
}
const audio=$('song'),music=$('music'),paper=$('paper'),btn=$('open'),expand=$('expand');
let explicit=false,wasPlaying=false,returnFocus,toastTimeout;
function toast(text){
 $('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimeout);
 toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),1900)
}
function soundLabel(value){
 music.setAttribute('aria-pressed',value?'true':'false');
 music.title=value?'暂停音乐':'播放音乐';music.setAttribute('aria-label',music.title)
}
function play(){
 audio.volume=.75;
 const p=audio.play();
 if(p&&p.catch)p.catch(e=>{soundLabel(false);if(explicit&&e.name!=='AbortError')toast('轻触音符，重新播放音乐')})
}
function musicForGesture(){
 if(!explicit&&audio.paused)play()
}
audio.addEventListener('playing',()=>soundLabel(true));
audio.addEventListener('pause',()=>soundLabel(false));
music.onclick=()=>{explicit=true;if(audio.paused)play();else audio.pause()};
function immerse(value){
 immersive=value;stage.classList.toggle('immersive',value);
 for(const el of [btn,music,$('spark')])el.tabIndex=value?-1:0;
 expand.title=value?'退出全屏':'全屏欣赏';
 expand.setAttribute('aria-label',expand.title);
 expand.setAttribute('aria-pressed',value?'true':'false');
 if(value){expand.blur();toast('轻触画面，退出全屏')}
 else {$('toast').classList.remove('show');clearTimeout(toastTimeout)}
 setTimeout(queueResize,160)
}
function exit(){
 if(!immersive)return;
 const stop=document.exitFullscreen||document.webkitExitFullscreen;
 if(stop&&(document.fullscreenElement||document.webkitFullscreenElement)){
  try{let p=stop.call(document);if(p&&p.catch)p.catch(()=>{})}catch(e){}
 }
 immerse(false)
}
function sync(){
 const physical=!!(document.fullscreenElement||document.webkitFullscreenElement);
 if(immersive&&!physical)immerse(false);
 queueResize()
}
expand.onclick=()=>{
 if(immersive){exit();return}
 const root=document.documentElement;
 const go=root.requestFullscreen||root.webkitRequestFullscreen;
 immerse(true);
 if(go){
  try{let p=go.call(root);if(p&&p.catch)p.catch(()=>{queueResize()})}catch(e){queueResize()}
 }
 musicForGesture()
};
document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
function burst(x,y,n){
 if(reduce)n=min(n,4);
 for(let i=0;i<n;i++){
  let a=rnd()*TAU,v=rand(6,120);
  wisps.push({x,y,dx:cos(a)*v,dy:sin(a)*v-33,life:rand(.54,1.75),s:rand(4,16),t:sceneTime,sprite:i%5===0?flare:i%3===0?sky:cream})
 }
 if(wisps.length>144)wisps.splice(0,wisps.length-144)
}
function wish(){
 if(sceneTime-boom>1.35)boom=sceneTime;
 musicForGesture()
}
function letter(value,celebrate=false){
 if(value){
  returnFocus=document.activeElement;
  musicForGesture();paper.hidden=false;paper.querySelector('article').scrollTop=0;
  $('close').focus({preventScroll:true})
 }else{
  paper.hidden=true;
  if(returnFocus&&returnFocus.focus)returnFocus.focus({preventScroll:true});
  if(celebrate){boom=sceneTime;burst(W*.5,F,48)}
 }
}
btn.onclick=()=>letter(true);
$('close').onclick=()=>letter(false);
$('together').onclick=()=>letter(false,true);
paper.onclick=e=>{if(e.target===paper)letter(false)};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!paper.hidden)letter(false);else if(immersive)exit()
 }
 if(!paper.hidden&&e.key==='Tab'){
  e.preventDefault();(document.activeElement===$('close')?$('together'):$('close')).focus()
 }
});
let x0,y0,moved=false,pressed=false;
function touch(e){
 if(!paper.hidden||e.target.closest('.round,footer'))return;
 let p=e.touches?e.touches[0]:e;
 if(!p)return;
 if(e.type==='pointerdown'||e.type==='touchstart'){
  x0=p.clientX;y0=p.clientY;moved=false;pressed=true;
  if(!immersive)burst(x0,y0,14)
 }else if(pressed){
  let dx=p.clientX-x0,dy=p.clientY-y0;
  if(dx*dx+dy*dy>10){
   moved=true;drag=clamp(dx*.064,-1,1);x0=p.clientX;y0=p.clientY;
   burst(x0,y0,5)
  }
 }
}
if(window.PointerEvent){
 stage.addEventListener('pointerdown',touch);stage.addEventListener('pointermove',touch);
 window.addEventListener('pointerup',()=>pressed=false);window.addEventListener('pointercancel',()=>pressed=false)
}else{
 stage.addEventListener('touchstart',touch,{passive:true});stage.addEventListener('touchmove',touch,{passive:true});
 stage.addEventListener('touchend',()=>pressed=false)
}
stage.addEventListener('click',e=>{
 if(e.target.closest('.controls,footer,#paper')||!paper.hidden)return;
 if(moved&&e.detail!==0){moved=false;return}
 if(immersive){exit();return}
 if(e.target.closest('#spark'))wish();
 else burst(e.clientX,e.clientY,23)
});
let resizeId;
function queueResize(){clearTimeout(resizeId);resizeId=setTimeout(()=>{
 const h=window.visualViewport&&Math.abs(visualViewport.scale-1)<.035?Math.round(visualViewport.height):window.innerHeight;
 if(H!==h||W!==stage.clientWidth)resize()
},115)}
window.addEventListener('orientationchange',()=>setTimeout(resize,340));
window.addEventListener('resize',queueResize);
if(window.visualViewport)window.visualViewport.addEventListener('resize',queueResize);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){wasPlaying=!audio.paused;audio.pause()}
 else{last=undefined;requestAnimationFrame(frame);queueResize();if(wasPlaying)play();wasPlaying=false}
});
resize();requestAnimationFrame(frame);
if(document.fonts)document.fonts.ready.then(()=>{if(abs($('greeting').getBoundingClientRect().bottom+H*.072-Y)>6)resize()})
})();
