/* Holy Grails, tela: la foto de la tienda recortada, con sombra debajo. Al pasar el raton la tela cede donde esta el cursor: se hunde,
   se arrastra, hace pliegues y vuelve sola. El estampado se dobla con ella y la luz cambia con los pliegues.
   Usa images/hg3d (scripts/hg_masks.py). Si algo falla se queda la foto normal. */
(function(){
var stage=document.getElementById("hgStage"),sec=document.getElementById("holyGrails");if(!stage||!sec)return;
var GLC=document.createElement("canvas"),MAX=1700;GLC.width=GLC.height=MAX;
var gl=GLC.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:true});if(!gl)return;
var NOCORS=/magliecalciovintage\.it|footballandvintageamsterdam\.com|footballlegendskits\.com/;
var VS=`#version 300 es
in vec2 p;uniform vec2 rot;uniform float asp;uniform vec3 off;out vec2 uv;
void main(){uv=vec2(p.x,-p.y)*.5+.5;float a=cos(rot.x),b=sin(rot.x),c=cos(rot.y),d=sin(rot.y);
 vec3 q=vec3(p.x*asp,p.y,0.)*off.z;q=vec3(q.x,c*q.y,d*q.y);q=vec3(a*q.x+b*q.z,q.y,-b*q.x+a*q.z);
 float w=1.-q.z/5.;gl_Position=vec4((q.x+off.x)/asp/1.15,(q.y+off.y)/1.15,0.,w);}`;
var N=64;
var FS=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D C,M,D;uniform float sh,lp,asp,det,sat,R;uniform vec2 px;out vec4 o;
float mk(vec2 u,float l){return textureLod(M,u,l).r;}
vec3 bl(vec2 u,float l){vec2 e=px*exp2(l)*.75;return .25*(textureLod(C,u+vec2(e.x,e.y),l).rgb+textureLod(C,u+vec2(-e.x,e.y),l).rgb+textureLod(C,u+vec2(e.x,-e.y),l).rgb+textureLod(C,u-e,l).rgb);}
const vec3 Y=vec3(.299,.587,.114);
// la malla de la tela, leida con curva suave (sin escalones)
vec3 cl(vec2 u){vec2 n=vec2(NN.),p=u*n-.5,f=fract(p);p-=f;vec2 a=f*f*f/6.,b=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=(1.-f)*(1.-f)*(1.-f)/6.,c=1.-a-b-d;
 vec2 g0=d+c,g1=b+a,h0=(p-.5+c/g0)/n,h1=(p+1.5+a/g1)/n;
 return (texture(D,h0).rgb*g0.x+texture(D,vec2(h1.x,h0.y)).rgb*g1.x)*g0.y+(texture(D,vec2(h0.x,h1.y)).rgb*g0.x+texture(D,h1).rgb*g1.x)*g1.y;}
void main(){
 if(sh>.5){vec2 v=(uv-.5)*1.12+.5;float s=0.;for(int i=0;i<7;i++){float a=float(i)*2.4,r=.006+.022*sqrt(float(i)/7.);vec2 z=v+vec2(cos(a),sin(a))*r;vec2 n=smoothstep(vec2(0.),vec2(.012),z)*smoothstep(vec2(0.),vec2(.012),1.-z);s+=mk(z,4.)*n.x*n.y;}s/=7.;
  s=smoothstep(.05,1.,s);o=vec4(vec3(.16,.12,.06)*s*.3,s*.3);return;}
 // --- tela: desplazamiento (xy) y altura (z) en radios de dedo; de ahi salen las arrugas y la pendiente
 if(mk(uv,5.)<.004)discard;
 vec2 k2=vec2(asp,1.)/R,uu=uv,sl=vec2(0.);float act=0.;
 if(R>0.){
  float e=.07;vec2 ex=vec2(e/k2.x,0.),ey=vec2(0.,e/k2.y);
  vec3 q0=cl(uv),qx=(cl(uv+ex)-q0)/e,qy=(cl(uv+ey)-q0)/e;
  vec2 P=uv*k2;sl=vec2(qx.z,qy.z);
  // donde la tela se junta salen pliegues, cruzados a la direccion en que se junta
  for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a)),t=vec2(-d.y,d.x);
   float cmp=-(d.x*d.x*qx.x+d.x*d.y*(qx.y+qy.x)+d.y*d.y*qy.y);cmp=max(cmp-.02,0.);if(cmp<=0.)continue;cmp=cmp/(1.+1.6*cmp);
   float x=dot(P,d),y=dot(P,t),ph=x*17.+1.5*sin(y*1.7+float(i)*2.1)+.9*sin(y*3.9+x*1.3+float(i));
   float am=.72+.38*sin(y*2.3+x*.9+float(i)*3.);
   sl+=d*cos(ph+.75*sin(ph))*cmp*am*2.7;}
  act=clamp(length(sl)*1.6,0.,1.);
  // cerca del contorno la tela cede menos: la silueta respira, pero no pierde la forma
  vec2 z=.05/vec2(asp,1.);float in2=.25*(mk(uv+z,5.4)+mk(uv-z,5.4)+mk(uv+vec2(z.x,-z.y),5.4)+mk(uv+vec2(-z.x,z.y),5.4));
  uu=uv-(q0.xy*mix(.42,1.,smoothstep(.2,1.,in2))+sl*.042)/k2;}
 float m=mk(uu,0.);if(m<.02||min(uu.x,uu.y)<0.||max(uu.x,uu.y)>1.)discard;
 vec3 c=texture(C,uu).rgb;
 float a=max(smoothstep(.35,.75,m),smoothstep(.08,.2,m)*clamp((.93-min(c.r,min(c.g,c.b)))*3.,0.,1.));
 float l=dot(c,Y),f=l-dot(textureLod(C,uu,1.6).rgb,Y),w=l-dot(bl(uu,3.6),Y);
 float in_=smoothstep(.6,1.,mk(uu,3.));
 f=clamp(f,-.09,.09);float wc=sign(w)*max(abs(w)-.004,0.)*exp(-pow(abs(w)/.05,2.));
 float hi=clamp((1.-l)*5.,0.,1.);
 float band=exp(-pow((uu.x*asp+uu.y*.35-lp)/.3,2.));
 // luz desde arriba a la izquierda: cada pliegue tiene su lado claro y su lado oscuro
 vec3 n=normalize(vec3(-sl*1.3,1.)),L=normalize(vec3(-.55,-.62,1.));
 float df=dot(n,L)/L.z-1.,sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),26.),s0=pow(normalize(L+vec3(0.,0.,1.)).z,26.);
 // la marca de agua cambia de brillo con la inclinacion de la tela
 float tilt=clamp(df*2.2,-1.6,1.6);
 float k=1.+det*in_*(f*2.1+wc*(1.+2.6*band+act*3.+tilt*3.5))/(.25+l);
 if(k>1.)k=1.+(k-1.)*hi;
 vec3 r=c*clamp(k,.66,1.4);
 r*=1.+clamp(df,-.75,.6)*mix(1.1,.58,l);
 r+=(sp-s0)*(.1+.16*(1.-l)+max(wc,0.)*3.)*vec3(1.,.985,.95)*step(s0,sp);
 r+=band*in_*det*(.035*(1.-l)+max(wc,0.)*.55*hi)*vec3(1.,.985,.95);
 r*=1.-.07*(1.-smoothstep(.45,1.,mk(uu,4.6)));
 r=mix(vec3(dot(r,Y)),r,sat);
 o=vec4(clamp(r,0.,1.)*a,a);}`.replace("NN.",N+".");
function sd(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();gl.attachShader(pr,sd(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sd(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));return}
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,1,-1,-1,1,1,1,-1]),gl.STATIC_DRAW);
var loc=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
var U={};["C","M","rot","asp","off","sh","lp","det","sat","px","D","R"].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
gl.uniform1i(U.C,0);gl.uniform1i(U.M,1);gl.uniform1i(U.D,2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
var AF=gl.getExtension("EXT_texture_filter_anisotropic");
function tex(im){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,4);return t}
/* --- La tela: malla de N x N puntos con muelle, freno y tiron de los vecinos. Todo se mide en "radios de dedo" (unos 150 px).
   El raton arrastra y hunde los puntos que tiene cerca; al parar o salir, cada punto vuelve solo a su sitio. */
var F=new Float32Array(N*N*4),V=new Float32Array(N*N*3),DT=gl.createTexture(),cur={on:0,x:0,y:0,sx:0,sy:0,vx:0,vy:0,f:0},quiet=true,tm=0;
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,DT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,N,N);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
function calm(){F.fill(0);V.fill(0);cur.f=0;quiet=true}
function cloth(dt,gx,gy){
 // gx, gy: separacion entre puntos en radios
 var g=1-Math.exp(-dt*13),ox=cur.sx,oy=cur.sy;
 cur.sx+=(cur.x-cur.sx)*g;cur.sy+=(cur.y-cur.sy)*g;cur.f+=(cur.on-cur.f)*(1-Math.exp(-dt*7));
 var a=1-Math.exp(-dt*22);cur.vx+=((cur.sx-ox)/dt-cur.vx)*a;cur.vy+=((cur.sy-oy)/dt-cur.vy)*a;
 var sp=Math.hypot(cur.vx,cur.vy),q=cur.f/(1+sp/9),vx=cur.vx*q,vy=cur.vy*q,mx2=0;
 if(quiet&&cur.f<.004)return;
 var K=52,C=6.2,W=Math.min(2.3,.45*Math.min(gx,gy)/dt),wx=W*W/(gx*gx),wy=W*W/(gy*gy),x,y,i,j;
 for(y=0;y<N;y++){var dy=(y+.5)*gy-cur.sy;for(x=0;x<N;x++){
  i=(y*N+x)*4;j=(y*N+x)*3;var l=x?i-4:i,r=x<N-1?i+4:i,u=y?i-N*4:i,d=y<N-1?i+N*4:i;
  var dx=(x+.5)*gx-cur.sx,e=dx*dx+dy*dy,G=e<7?Math.exp(-e*1.9):0,b=G?(dx*vx+dy*vy)*G:0;
  V[j]+=dt*(-K*F[i]+wx*(F[l]+F[r]-2*F[i])+wy*(F[u]+F[d]-2*F[i])-C*V[j]+vx*G*6.6);
  V[j+1]+=dt*(-K*F[i+1]+wx*(F[l+1]+F[r+1]-2*F[i+1])+wy*(F[u+1]+F[d+1]-2*F[i+1])-C*V[j+1]+vy*G*6.6);
  V[j+2]+=dt*(-K*F[i+2]+wx*(F[l+2]+F[r+2]-2*F[i+2])+wy*(F[u+2]+F[d+2]-2*F[i+2])-C*V[j+2]+b*10-cur.f*G*11);
 }}
 for(i=0,j=0;i<F.length;i+=4,j+=3){F[i]+=dt*V[j];F[i+1]+=dt*V[j+1];F[i+2]+=dt*V[j+2];var h=Math.abs(F[i])+Math.abs(F[i+1])+Math.abs(F[i+2]);if(h>mx2)mx2=h}
 quiet=mx2<.0015&&cur.f<.004;if(quiet)calm()}
function load(u){return new Promise(function(ok,no){var i=new Image();i.crossOrigin="anonymous";i.onload=function(){ok(i)};i.onerror=no;i.src=u})}
var S=new Map(),still=matchMedia("(prefers-reduced-motion: reduce)").matches,mx=null,my=0,qual=1,vis=true,live=0,off=false;
function pos(c){var p=c.getAttribute("data-pos");return p===null||p==="x"?9:+p}
function side(p){return Math.max(-1,Math.min(1,p))}
function drop(c,s){if(s.c)gl.deleteTexture(s.c);if(s.r)gl.deleteTexture(s.r);if(s.cv)s.cv.remove();c.classList.remove("hg-3d");S.delete(c)}
function want(c){
 var im=c.querySelector("img"),id=c.dataset.hg,s=S.get(c);if(!im||!im.getAttribute("src"))return;
 if(s&&s.id===id)return;if(s)drop(c,s);
 var p=pos(c);s={id:id,y:side(p)*-.2,x:0,d:p?0:1};S.set(c,s);
 var src=NOCORS.test(im.src)?"images/hg3d/t_"+id+".webp":innerWidth>700?im.src.replace(/([?&]width=)1200\b/,"$11800"):im.src;
 Promise.all([load(src),load("images/hg3d/"+id+".webp")]).then(function(a){
  if(S.get(c)!==s)return;s.a=a[0].naturalWidth/a[0].naturalHeight;s.p=[1/a[0].naturalWidth,1/a[0].naturalHeight];s.c=tex(a[0]);s.r=tex(a[1]);
  var k=s.cv=document.createElement("canvas");k.className="hg-cv";k.style.cssText=im.style.cssText;k.style.aspectRatio=s.a;im.parentNode.appendChild(k);s.g=k.getContext("2d");
  live=performance.now()+400;draw(c,s,performance.now());c.classList.add("hg-3d")
 }).catch(function(){})}
function draw(c,s,now,R){
 var p=pos(c),t=now/1000,ch=s.cv.clientHeight,H=Math.round(ch*Math.min(devicePixelRatio||1,2)*(p?1:qual)),W=Math.round(H*s.a),z=Math.max(H,W)/MAX;if(!ch)return;
 if(z>1){H=Math.floor(H/z);W=Math.floor(W/z)}
 if(s.cv.width!==W||s.cv.height!==H){s.cv.width=W;s.cv.height=H}
 var ty=p?side(p)*-.2:still?0:mx===null?Math.sin(t*.8)*.035:mx*.035,tx=p||still?0:mx===null?0:my*.02,f=still?1:.09;
 s.y+=(ty-s.y)*f;s.x+=(tx-s.x)*f;s.d+=((p?0:1)-s.d)*f;
 // la luz cruza despacio la camiseta; con raton, va donde va el raton
 var lp=still?.45*s.a:mx===null||p?s.a*.5+.17+Math.sin(t*.6)*s.a*.55:s.a*(.5+mx*.5)+.17;
 gl.viewport(0,MAX-H,W,H);gl.scissor(0,MAX-H,W,H);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.c);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,s.r);
 gl.uniform2f(U.rot,s.y,s.x);gl.uniform1f(U.asp,s.a);gl.uniform2f(U.px,s.p[0],s.p[1]);gl.uniform1f(U.lp,lp);gl.uniform1f(U.det,.35+.65*s.d);gl.uniform1f(U.sat,.62+.38*s.d);
 gl.uniform1f(U.R,R||0);gl.uniform1f(U.sh,1);gl.uniform3f(U.off,.018-s.y*.12,-.035,1.11);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.uniform1f(U.sh,0);gl.uniform3f(U.off,0,0,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 s.g.clearRect(0,0,W,H);s.g.drawImage(GLC,0,0,W,H,0,0,W,H)}
// donde esta el raton sobre la foto, en radios de dedo
function geo(s){var h=s.cv.clientHeight/1.15,b=s.cv.getBoundingClientRect(),R=Math.min(150,h*.24);return{h:h,w:h*s.a,cx:b.left+b.width/2,cy:b.top+b.height/2,R:R}}
// si el ordenador va justo, la del centro se dibuja un poco mas pequena para no perder fluidez
var slow=0,qseen=0;
function pace(ms){if(ms>40)return;slow+=(ms-slow)*.05;if(++qseen>90&&slow>23&&qual>.75){qual=Math.max(.75,qual-.125);qseen=0}}
var last="",prev=0,idx=-1,touch=matchMedia("(hover: none)").matches,ptr=null;
function center(now){
 // un paso de la tela para la camiseta del centro; devuelve el radio (0 = sin deformar)
 var c=_hgCards[_hgIdx],s=c&&S.get(c),dt=Math.min(.05,Math.max(.001,(now-prev)/1000));if(prev)pace(now-prev);prev=now;
 if(!s||!s.g||still)return 0;
 if(idx!==s){idx=s;calm();s.gm=null}
 var g=geo(s);tm+=dt;
 if(ptr){var x=(ptr.x-g.cx+g.w/2)/g.R,y=(ptr.y-g.cy+g.h/2)/g.R,m=.7,ins=x>-m&&y>-m&&x<g.w/g.R+m&&y<g.h/g.R+m;
  if(ins&&cur.on<=.3){if(cur.f<.05||cur.auto){cur.sx=x;cur.sy=y;cur.vx=cur.vy=0}}
  cur.auto=0;cur.on=ins?1:0;cur.x=x;cur.y=y}
 else if(touch){cur.auto=1;cur.on=.3;cur.x=g.w/g.R*(.5+.24*Math.sin(tm*.62));cur.y=g.h/g.R*(.55+.2*Math.sin(tm*.93+1.))}
 else cur.on=0;
 var n=Math.max(1,Math.ceil(dt*120));for(var i=0;i<n;i++)cloth(dt/n,g.w/g.R/N,g.h/g.R/N);
 if(quiet)return 0;
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,DT);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RGBA,gl.FLOAT,F);
 return g.R/g.h}
function tick(now){
 requestAnimationFrame(tick);if(!vis||off||document.hidden)return;
 var cs=typeof _hgCards!=="undefined"?_hgCards:[],key=(typeof _hgIdx!=="undefined"?_hgIdx:0)+"|"+cs.length+"|"+innerWidth;
 if(key!==last){last=key;live=now+1600}
 S.forEach(function(s,c){if(pos(c)===9||!c.isConnected)drop(c,s)});
 var R=_hgTotal?center(now):0;
 cs.forEach(function(c){var p=Math.abs(pos(c));if(p>2)return;want(c);var s=S.get(c);if(s&&s.g&&(p===0&&!still||now<live))draw(c,s,now,p?0:R)})}
requestAnimationFrame(tick);
if("IntersectionObserver" in window)new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting},{rootMargin:"200px"}).observe(sec);
sec.addEventListener("pointermove",function(e){
 ptr={x:e.clientX,y:e.clientY};if(e.pointerType!=="mouse")return;
 var b=stage.getBoundingClientRect(),h=stage.querySelector(".hg-center .hg-card-img");if(!h)return;
 mx=Math.max(-1,Math.min(1,(e.clientX-b.left-b.width/2)/h.offsetWidth*2));my=Math.max(-1,Math.min(1,((e.clientY-b.top)/b.height-.4)*2))},{passive:true});
["pointerleave","pointercancel","pointerup"].forEach(function(k){sec.addEventListener(k,function(e){if(k==="pointerup"&&e.pointerType==="mouse")return;ptr=null;mx=null},{passive:true})});
// boton 3D de la prueba
var d=document.createElement("button");d.type="button";d.className="hg-3d-btn";d.textContent="3D on";d.setAttribute("aria-pressed","true");
d.onclick=function(){off=!off;sec.classList.toggle("hg-flat",off);live=performance.now()+1600;d.textContent=off?"3D off":"3D on";d.setAttribute("aria-pressed",String(!off))};sec.appendChild(d);
if(/text=/.test(location.search))addEventListener("load",function(){setTimeout(function(){sec.scrollIntoView({block:"center"})},700)})
})();
