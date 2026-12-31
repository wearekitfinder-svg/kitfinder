/* Holy Grails, profundidad suave: la foto de la tienda tal cual, recortada, con sombra debajo, un giro minimo y una luz que pasa
   por encima. Nada de volumen ni deformacion. La luz solo realza lo que ya esta en la foto: pliegues, trama, escudo y marca de agua.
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
var FS=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D C,M;uniform float sh,lp,asp,det,sat;uniform vec2 px;out vec4 o;
float mk(vec2 u,float l){return textureLod(M,u,l).r;}
vec3 bl(vec2 u,float l){vec2 e=px*exp2(l)*.75;return .25*(textureLod(C,u+vec2(e.x,e.y),l).rgb+textureLod(C,u+vec2(-e.x,e.y),l).rgb+textureLod(C,u+vec2(e.x,-e.y),l).rgb+textureLod(C,u-e,l).rgb);}
const vec3 Y=vec3(.299,.587,.114);
void main(){
 vec2 g=abs(uv-.5);
 if(sh>.5){vec2 v=(uv-.5)*1.12+.5;float s=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=.006+.022*sqrt(float(i)/12.);vec2 z=v+vec2(cos(a),sin(a))*r;vec2 n=smoothstep(vec2(0.),vec2(.012),z)*smoothstep(vec2(0.),vec2(.012),1.-z);s+=mk(z,4.)*n.x*n.y;}s/=12.;
  s=smoothstep(.05,1.,s);o=vec4(vec3(.16,.12,.06)*s*.3,s*.3);return;}
 float m=mk(uv,0.);if(m<.02||g.x>.5||g.y>.5)discard;
 vec3 c=texture(C,uv).rgb;
 // borde: el recorte manda y lo que es claramente tela del borde de la foto se conserva nitido
 float a=max(smoothstep(.35,.75,m),smoothstep(.08,.2,m)*clamp((.93-min(c.r,min(c.g,c.b)))*3.,0.,1.));
 float l=dot(c,Y),f=l-dot(bl(uv,1.),Y),w=l-dot(bl(uv,3.6),Y);
 float in_=smoothstep(.6,1.,mk(uv,3.));
 // detalle fino (puntadas, trama) y medio (pliegues, marca de agua). Lo medio se limita para no tocar los dibujos fuertes
 f=clamp(f,-.09,.09);float wc=sign(w)*max(abs(w)-.004,0.)*exp(-pow(abs(w)/.05,2.));
 float hi=clamp((1.-l)*5.,0.,1.);
 float band=exp(-pow((uv.x*asp+uv.y*.35-lp)/.3,2.));
 float k=1.+det*in_*(f*2.1+wc*(1.+2.6*band))/(.25+l);
 if(k>1.)k=1.+(k-1.)*hi; // en lo blanco no se aclara: evita cercos alrededor de los logos
 vec3 r=c*clamp(k,.72,1.35);
 r+=band*in_*det*(.035*(1.-l)+max(wc,0.)*.55*hi)*vec3(1.,.985,.95);
 r*=1.-.07*(1.-smoothstep(.45,1.,mk(uv,4.6)));
 r=mix(vec3(dot(r,Y)),r,sat);
 o=vec4(clamp(r,0.,1.)*a,a);}`;
function sd(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();gl.attachShader(pr,sd(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sd(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));return}
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,1,-1,-1,1,1,1,-1]),gl.STATIC_DRAW);
var loc=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
var U={};["C","M","rot","asp","off","sh","lp","det","sat","px"].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
gl.uniform1i(U.C,0);gl.uniform1i(U.M,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
var AF=gl.getExtension("EXT_texture_filter_anisotropic");
function tex(im){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,4);return t}
function load(u){return new Promise(function(ok,no){var i=new Image();i.crossOrigin="anonymous";i.onload=function(){ok(i)};i.onerror=no;i.src=u})}
var S=new Map(),still=matchMedia("(prefers-reduced-motion: reduce)").matches,mx=null,my=0,vis=true,live=0,off=false;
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
function draw(c,s,now){
 var p=pos(c),t=now/1000,ch=s.cv.clientHeight,H=Math.round(ch*Math.min(devicePixelRatio||1,2)),W=Math.round(H*s.a),z=Math.max(H,W)/MAX;if(!ch)return;
 if(z>1){H=Math.floor(H/z);W=Math.floor(W/z)}
 if(s.cv.width!==W||s.cv.height!==H){s.cv.width=W;s.cv.height=H}
 var ty=p?side(p)*-.2:still?0:mx===null?Math.sin(t*.8)*.05:mx*.13,tx=p||still?0:mx===null?0:my*.07,f=still?1:.09;
 s.y+=(ty-s.y)*f;s.x+=(tx-s.x)*f;s.d+=((p?0:1)-s.d)*f;
 // la luz cruza despacio la camiseta; con raton, va donde va el raton
 var lp=still?.45*s.a:mx===null||p?s.a*.5+.17+Math.sin(t*.6)*s.a*.55:s.a*(.5+mx*.5)+.17;
 gl.viewport(0,MAX-H,W,H);gl.scissor(0,MAX-H,W,H);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.c);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,s.r);
 gl.uniform2f(U.rot,s.y,s.x);gl.uniform1f(U.asp,s.a);gl.uniform2f(U.px,s.p[0],s.p[1]);gl.uniform1f(U.lp,lp);gl.uniform1f(U.det,.35+.65*s.d);gl.uniform1f(U.sat,.62+.38*s.d);
 gl.uniform1f(U.sh,1);gl.uniform3f(U.off,.018-s.y*.12,-.035,1.11);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.uniform1f(U.sh,0);gl.uniform3f(U.off,0,0,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 s.g.clearRect(0,0,W,H);s.g.drawImage(GLC,0,0,W,H,0,0,W,H)}
var last="";
function tick(now){
 requestAnimationFrame(tick);if(!vis||off||document.hidden)return;
 var cs=typeof _hgCards!=="undefined"?_hgCards:[],key=(typeof _hgIdx!=="undefined"?_hgIdx:0)+"|"+cs.length+"|"+innerWidth;
 if(key!==last){last=key;live=now+1600}
 S.forEach(function(s,c){if(pos(c)===9||!c.isConnected)drop(c,s)});
 cs.forEach(function(c){var p=Math.abs(pos(c));if(p>2)return;want(c);var s=S.get(c);if(s&&s.g&&(p===0&&!still||now<live))draw(c,s,now)})}
requestAnimationFrame(tick);
if("IntersectionObserver" in window)new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting},{rootMargin:"200px"}).observe(sec);
sec.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var b=stage.getBoundingClientRect(),h=stage.querySelector(".hg-center .hg-card-img");if(!h)return;var r=h.offsetWidth;mx=Math.max(-1,Math.min(1,(e.clientX-b.left-b.width/2)/r*2));my=Math.max(-1,Math.min(1,((e.clientY-b.top)/b.height-.4)*2))});
sec.addEventListener("pointerleave",function(){mx=null});
// boton 3D de la prueba
var d=document.createElement("button");d.type="button";d.className="hg-3d-btn";d.textContent="3D on";d.setAttribute("aria-pressed","true");
d.onclick=function(){off=!off;sec.classList.toggle("hg-flat",off);live=performance.now()+1600;d.textContent=off?"3D off":"3D on";d.setAttribute("aria-pressed",String(!off))};sec.appendChild(d);
if(/text=/.test(location.search))addEventListener("load",function(){setTimeout(function(){sec.scrollIntoView({block:"center"})},700)})
})();
