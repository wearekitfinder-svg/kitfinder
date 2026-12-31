/* Holy Grails en 3D (prueba): la foto de la tienda se pone sobre una malla con relieve (images/hg3d, scripts/hg_relief.py)
   y se ilumina, asi se notan pliegues y arrugas. Si algo falla se queda la foto normal. */
(function(){
var stage=document.getElementById("hgStage"),sec=document.getElementById("holyGrails");if(!stage||!sec)return;
var GLC=document.createElement("canvas"),MAX=1300;GLC.width=GLC.height=MAX;
var gl=GLC.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:true});if(!gl)return;
var NOCORS=/magliecalciovintage\.it|footballandvintageamsterdam\.com|footballlegendskits\.com/;
var VS=`#version 300 es
in vec2 p;uniform sampler2D R;uniform vec2 rot;uniform float asp,t,wav,sh;out vec2 uv;out vec3 wn;out float dz;
mat3 M(vec2 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c);}
void main(){uv=p*.5+.5;uv.y=1.-uv.y;
 float v=texture(R,uv*.496+vec2(.502)).r;
 float hang=smoothstep(1.,-1.,p.y);
 float a=p.x*3.2+t*1.15+p.y*1.3,b=p.y*4.-t*.9+p.x*1.7;
 float w=wav*hang*(sin(a)*.062+sin(b)*.03);
 vec3 q=vec3(p.x*asp,p.y,v*.2+w);
 wn=vec3(-wav*hang*(cos(a)*.2+cos(b)*.05)/asp,-wav*hang*(cos(a)*.08+cos(b)*.12),0.);
 q=M(rot)*q;if(sh>.5){q=M(rot*.92)*vec3(p.x*asp*.97,p.y*.97,0.)+vec3(.035,-.05,-.08);}
 float P=4.2/(4.2-q.z);gl_Position=vec4(q.x/asp/1.2*P,q.y/1.2*P,0.,1.);dz=q.z;}`;
var FS=`#version 300 es
precision highp float;in vec2 uv;in vec3 wn;in float dz;uniform sampler2D C,R;uniform vec2 rot;uniform vec3 L;uniform float sh,amt;out vec4 o;
mat3 M(vec2 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c);}
vec2 q(vec2 u,vec2 k){return clamp(u,.003,.997)*.5+k;}
void main(){
 if(sh>.5){float s=texture(R,q(uv,vec2(.5))).r;float m=smoothstep(.02,.75,s);o=vec4(.13*m*.2,.1*m*.2,.05*m*.2,m*.24);return;}
 float a=smoothstep(.42,.8,texture(R,q(uv,vec2(0.,.5))).r);if(a<.004)discard;
 vec2 e=vec2(texture(R,q(uv,vec2(0.))).r,texture(R,q(uv,vec2(.5,0.))).r)*2.-1.;
 e=atanh(clamp(e,-.96,.96))*1.6;
 vec3 n=normalize(vec3(vec2(e.x,-e.y)*amt*(1.-.5*dot(texture(C,uv,4.).rgb,vec3(.3333)))+wn.xy*1.5,1.));n=M(rot)*n;
 vec3 l=normalize(L);float d=max(dot(n,l),0.)/max(l.z,.2);
 vec3 h=normalize(l+vec3(0.,0.,1.));float s=pow(max(dot(n,h),0.),34.);
 vec3 c=texture(C,uv).rgb;float lum=dot(c,vec3(.3,.59,.11));
 c=pow(c,vec3(1.06));
 float k=mix(1.,d,.72);k=k<1.?pow(k,1.25):1.+(k-1.)*.55;
 c=c*(k*.95)+vec3(1.,.97,.92)*s*(.09+.13*(1.-lum));
 float rim=pow(1.-clamp(n.z,0.,1.),2.);c*=1.-.35*rim;
 o=vec4(clamp(c,0.,1.)*a,a);}`;
function mk(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(x));return x}
var pr=gl.createProgram();gl.attachShader(pr,mk(gl.VERTEX_SHADER,VS));gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));return}
gl.useProgram(pr);
var G=56,v=[],ix=[];for(var y=0;y<=G;y++)for(var x=0;x<=G;x++){v.push(x/G*2-1,1-y/G*2);if(x<G&&y<G){var i=y*(G+1)+x;ix.push(i,i+G+1,i+1,i+1,i+G+1,i+G+2)}}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
var lp=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
var U={};["R","C","rot","asp","t","wav","sh","L","amt"].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
gl.uniform1i(U.C,0);gl.uniform1i(U.R,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
function tex(im){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function load(u){return new Promise(function(ok,no){var i=new Image();i.crossOrigin="anonymous";i.onload=function(){ok(i)};i.onerror=no;i.src=u})}
var S=new Map(),still=matchMedia("(prefers-reduced-motion: reduce)").matches,mx=null,my=0,vis=true,live=0,off=false;
function pos(c){var p=c.getAttribute("data-pos");return p===null||p==="x"?9:+p}
function drop(c,s){if(s.c)gl.deleteTexture(s.c);if(s.r)gl.deleteTexture(s.r);if(s.cv)s.cv.remove();c.classList.remove("hg-3d");S.delete(c)}
function want(c){
 var im=c.querySelector("img"),id=c.dataset.hg,s=S.get(c);if(!im||!im.getAttribute("src"))return;
 if(s&&s.id===id)return;if(s)drop(c,s);
 s={id:id,y:pos(c)*.6,x:0};S.set(c,s);
 var src=NOCORS.test(im.src)?"images/hg3d/t_"+id+".webp":im.src;
 Promise.all([load(src),load("images/hg3d/"+id+".webp")]).then(function(a){
  if(S.get(c)!==s)return;s.a=a[0].naturalWidth/a[0].naturalHeight;s.c=tex(a[0]);s.r=tex(a[1]);
  var k=s.cv=document.createElement("canvas");k.className="hg-cv";k.style.cssText=im.style.cssText;k.style.aspectRatio=s.a;im.parentNode.appendChild(k);s.g=k.getContext("2d");
  live=performance.now()+400;draw(c,s,performance.now());c.classList.add("hg-3d")
 }).catch(function(){})}
function draw(c,s,now){
 var p=pos(c),t=now/1000,ch=s.cv.clientHeight,H=Math.min(MAX,Math.round(ch*Math.min(devicePixelRatio||1,2))),W=Math.round(H*s.a);if(!ch)return;
 if(W>MAX){H=Math.round(H*MAX/W);W=MAX}
 if(s.cv.width!==W||s.cv.height!==H){s.cv.width=W;s.cv.height=H}
 var ty=p?Math.max(-1,Math.min(1,p))*-.5:mx===null?Math.sin(t*.8)*.3:mx*.62,tx=p?0:mx===null?Math.sin(t*.55)*.07:my*.3;
 if(still){ty=p?ty:-.12;tx=0}
 var f=still?1:p?.09:.075;s.y+=(ty-s.y)*f;s.x+=(tx-s.x)*f;
 var lx=still?-.7:p?-.7:mx===null?Math.sin(t*.7+2.)*.95:mx*1.5,ly=mx===null||p?.75:.55-my*.9;
 gl.viewport(0,MAX-H,W,H);gl.scissor(0,MAX-H,W,H);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.c);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,s.r);
 gl.uniform2f(U.rot,s.y,s.x);gl.uniform1f(U.asp,s.a);gl.uniform1f(U.t,still?1:t);gl.uniform1f(U.wav,1);gl.uniform3f(U.L,lx,ly,1.);gl.uniform1f(U.amt,1.45);
 gl.uniform1f(U.sh,1);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);
 gl.uniform1f(U.sh,0);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);
 s.g.clearRect(0,0,W,H);s.g.drawImage(GLC,0,0,W,H,0,0,W,H)}
var last="";
function tick(now){
 requestAnimationFrame(tick);if(!vis||off||document.hidden)return;
 var cs=(typeof _hgCards!=="undefined"?_hgCards:[]),key=(typeof _hgIdx!=="undefined"?_hgIdx:0)+"|"+cs.length+"|"+innerWidth;
 if(key!==last){last=key;live=now+1600}
 S.forEach(function(s,c){if(pos(c)===9||!c.isConnected)drop(c,s)});
 cs.forEach(function(c){var p=Math.abs(pos(c));if(p>2)return;want(c);var s=S.get(c);if(s&&s.g&&(p===0&&!still||now<live))draw(c,s,now)})}
requestAnimationFrame(tick);
if("IntersectionObserver" in window)new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting},{rootMargin:"200px"}).observe(sec);
sec.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var b=stage.getBoundingClientRect();mx=Math.max(-1,Math.min(1,((e.clientX-b.left)/b.width-.5)*2.6));my=Math.max(-1,Math.min(1,((e.clientY-b.top)/b.height-.4)*2))});
sec.addEventListener("pointerleave",function(){mx=null});
window.hg3dToggle=function(){off=!off;sec.classList.toggle("hg-flat",off);live=performance.now()+1600;return !off};
})();
