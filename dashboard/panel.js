/* Panel KitFinder — gráficos y animaciones del prototipo (kitfinder-panel.html),
   sin cifras de ejemplo: solo se pinta lo que llega en directo desde /analytics
   (ver auth.js). Lo que todavía no existe se queda en "—" o "Sin datos todavía". */
(function(){
var NS='http://www.w3.org/2000/svg';
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function money(n){return '€ '+n.toFixed(2).replace('.',',')}

var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

/* ---------- datos en directo (los rellena kfRender) ---------- */
var DATA={loaded:false,last30:null,year:[],days:null,daysErr:false,monthsU:{}};

/* ---------- count-up ---------- */
function countUp(node){
  var to=parseFloat(node.dataset.count),money_=node.dataset.money,t0=null,dur=1100;
  function f(ts){if(!t0)t0=ts;var p=Math.min((ts-t0)/dur,1),e=1-Math.pow(1-p,4),v=to*e;
    node.textContent=money_?money(v):fmt(v);if(p<1)requestAnimationFrame(f)}
  requestAnimationFrame(f);
}
var started=false;
window.kfStart=function(){
started=true;
document.querySelectorAll('[data-count]').forEach(function(n,i){setTimeout(function(){countUp(n)},300+i*60)});
document.querySelectorAll('.meter i').forEach(function(i){i.style.width=0;setTimeout(function(){i.style.width=i.dataset.w+'%'},500)});
if(window.__kfInit)window.__kfInit();
};

/* ---------- tarjeta Usuarios ----------
   Dos fuentes de GA4 que NO dan la misma cifra:
   - /analytics (instantáneas que guarda kitfinder-automation): usuarios
     ÚNICOS (personas distintas) de los últimos 30 días ('rolling30d') y de
     cada mes cerrado ('month').
   - /admin/ga4/daily (tabla ga4_daily): usuarios activos de CADA DÍA. Sumar
     días da la «suma diaria» (quien entra 3 días cuenta 3), que nunca se
     presenta como «usuarios» a secas ni se mezcla con los únicos.
   Los datos de un día llegan cuando corre el proceso diario, así que «Hoy»
   enseña el último día con datos y dice de qué fecha es. */
var sv=document.getElementById('sv'),ch=document.getElementById('ch'),tip=document.getElementById('tip');
var W=560,H=220,L=36,R=14,T=16,B=28,cur='30',TU=16;
function emptyText(svg,x,y,txt){var t=el('text',{x:x,y:y,'text-anchor':'middle',style:'font:500 15px "DM Sans",sans-serif;fill:#5b7468'},svg);t.textContent=txt}
function ymdUTC(t){var d=new Date(t);return d.getUTCFullYear()+'-'+pad2(d.getUTCMonth()+1)+'-'+pad2(d.getUTCDate())}
function dayRange(from,to){
  var DAY=864e5,out=[],by={};
  (DATA.days||[]).forEach(function(r){by[r.day]=r});
  for(var t=utcDay(from);t<=utcDay(to);t+=DAY){var k=ymdUTC(t),r=by[k];out.push({k:k,d:new Date(t),v:r?Number(r.active_users)||0:null})}
  return out;
}
function headline(big,small){
  document.getElementById('uHeadNum').textContent=big||'';
  document.getElementById('uHeadTxt').textContent=small||'';
}
/* Barras de usuarios activos por día debajo del titular. */
function drawDays(days){
  var top=TU,bot=H-B,n=days.length;
  if(DATA.days===null){emptyText(sv,W/2,(top+bot)/2,DATA.daysErr?'Usuarios por día: no se pudieron cargar':'Cargando…');return}
  var have=days.filter(function(x){return x.v!==null});
  if(!have.length){emptyText(sv,W/2,(top+bot)/2,'Usuarios por día: sin datos en estas fechas');return}
  var mx=Math.max(1,Math.max.apply(null,have.map(function(x){return x.v})));
  var slot=(W-L-R)/n,X=function(i){return L+slot*(i+.5)},Y=function(v){return bot-(bot-top)*v/mx};
  [[1,top],[.5,(top+bot)/2]].forEach(function(a){var t=el('text',{x:L-8,y:a[1]+3.5,'text-anchor':'end',class:'ax'},sv);t.textContent=fmt(mx*a[0])});
  var step=Math.max(1,Math.ceil(n/7));
  days.forEach(function(x,i){if(i%step===0){var t=el('text',{x:X(i),y:bot+16,'text-anchor':'middle',class:'ax'},sv);t.textContent=x.d.getUTCDate()+' '+MES[x.d.getUTCMonth()]}});
  var df=el('defs',{},sv),lg=el('linearGradient',{id:'gbarU',x1:0,y1:0,x2:0,y2:1},df);
  el('stop',{offset:'0%','stop-color':'#46f0ad'},lg);el('stop',{offset:'100%','stop-color':'#17b985'},lg);
  var bw=Math.max(2,Math.min(slot*.66,14));
  days.forEach(function(x,i){
    if(x.v!==null){var y=Y(x.v);el('rect',{x:X(i)-bw/2,y:y,width:bw,height:Math.max(bot-y,1),rx:Math.min(4,bw/3),fill:'url(#gbarU)',class:'bar',style:'animation-delay:'+Math.min(i*15,450)+'ms'},sv)}
    var hit=el('rect',{x:X(i)-slot/2,y:top,width:slot,height:bot-top,fill:'transparent'},sv);
    function show(){
      var sr=sv.getBoundingClientRect(),cr=ch.getBoundingClientRect(),k=sr.width/W;
      tip.innerHTML='<b>'+(x.v===null?'sin dato':fmt(x.v))+'</b><span>usuarios activos ese día · '+x.d.getUTCDate()+' '+MES[x.d.getUTCMonth()]+'</span>';
      tip.style.left=(sr.left-cr.left+X(i)*k)+'px';tip.style.top=(sr.top-cr.top+(x.v===null?bot:Y(x.v))*k)+'px';tip.classList.add('show');
    }
    hit.addEventListener('mouseenter',show);hit.addEventListener('touchstart',show,{passive:true});
    hit.addEventListener('mouseleave',function(){tip.classList.remove('show')});
  });
}
function draw(key){
  cur=key;
  document.getElementById('uToTraffic').hidden=true;
  sv.innerHTML='';tip.classList.remove('show');
  [0,.5,1].forEach(function(f){var y=(key==='anio'?T:TU)+(H-(key==='anio'?T:TU)-B)*f;el('line',{x1:L,x2:W-R,y1:y,y2:y,class:'gl','stroke-dasharray':'3 5'},sv)});
  if(key==='anio'){
    headline('','usuarios únicos de cada mes cerrado');
    if(!DATA.loaded)emptyText(sv,W/2,H/2+4,'Cargando…');
    else if(DATA.year.length)drawYear();
    else emptyText(sv,W/2,H/2+4,'Sin datos todavía');
    return;
  }
  var t=todayYmd();
  if(key==='30'){
    var r=DATA.last30,ok=r&&r.users_active!=null;
    headline(ok?fmt(r.users_active):'—',ok?'usuarios únicos · '+(r.users_new!=null?fmt(r.users_new):'—')+' nuevos (30 días'+(r.range_end?' hasta '+dayTxt(r.range_end):'')+')':(DATA.loaded?'Sin datos de los últimos 30 días':'Cargando…'));
    var to=ok&&r.range_end?r.range_end.slice(0,10):t,from=ok&&r.range_start?r.range_start.slice(0,10):ymdUTC(utcDay(t)-29*864e5);
    drawDays(dayRange(from,to));
  }else{
    drawMonth(UM);
  }
}
/* Mes elegido en el desplegable de la tarjeta. Cada cifra dice de dónde sale:
   «suma diaria» (ga4_daily, desde el 5 ago 2026) o «usuarios únicos» (informe
   mensual de analytics_history, solo meses cerrados). No se mezclan en una
   misma cifra, y antes del 5 ago no hay barras por día (no se inventan). */
var GA_DAILY_FROM='2026-08-05',UM=todayYmd().slice(0,7);
function monthName(m){return ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][+m.slice(5,7)-1]}
function monthRows(m){return (DATA.days||[]).filter(function(r){return r.day.slice(0,7)===m})}
function drawMonth(m){
  var last=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate();
  var days=dayRange(m+'-01',m+'-'+pad2(last)),have=days.filter(function(x){return x.v!==null});
  var sum=have.reduce(function(s,x){return s+x.v},0),u=DATA.monthsU[m],name=monthName(m),big='—',parts=[];
  if(have.length){
    big=fmt(sum);
    parts.push('usuarios activos (suma diaria) · '+name+' ('+have[0].d.getUTCDate()+'–'+have[have.length-1].d.getUTCDate()+')');
    if(u)parts.push(fmt(u.active)+' usuarios únicos en el mes entero (informe mensual)');
  }else if(u){
    big=fmt(u.active);
    parts.push('usuarios únicos en '+name+' (informe mensual) · '+(u.new!=null?fmt(u.new):'—')+' nuevos');
  }else parts.push(DATA.days===null?(DATA.daysErr?'No se pudieron cargar los datos por día':'Cargando…'):'Sin datos de '+name);
  var gm=GA_DAILY_FROM.slice(0,7);
  if(m<gm)parts.push('sin datos por día: empiezan el 5 ago 2026');
  else if(m===gm)parts.push('datos por día desde el 5 ago (antes también hubo visitas)');
  headline(big,parts.join(' · '));
  if(m<gm)emptyText(sv,W/2,(TU+H-B)/2,'Sin datos por día antes del 5 ago 2026');
  else drawDays(days);
  var go=document.getElementById('uToTraffic');
  go.hidden=!have.length;go.textContent='Ver sesiones, países y páginas de '+name+' ↓';
}
function userMonths(){
  var set={};set[todayYmd().slice(0,7)]=1;
  Object.keys(DATA.monthsU).forEach(function(k){set[k]=1});
  (DATA.days||[]).forEach(function(r){set[r.day.slice(0,7)]=1});
  return Object.keys(set).sort().reverse();
}
function fillUserMonths(){
  var sel=document.getElementById('uMonthSel'),list=userMonths();
  if(list.indexOf(UM)===-1)UM=list[0];
  sel.innerHTML='';
  list.forEach(function(k){var o=document.createElement('option');o.value=k;var n=monthName(k);o.textContent=n.charAt(0).toUpperCase()+n.slice(1)+' '+k.slice(0,4);if(k===UM)o.selected=true;sel.appendChild(o)});
}
/* Este año: usuarios únicos de cada mes cerrado (instantáneas 'month'). El
   mes en curso no tiene instantánea todavía, así que no lleva barra. */
function drawYear(){
  var rows=DATA.year,last=rows[rows.length-1].m,n=last+1;
  var mx=Math.max.apply(null,rows.map(function(r){return r.v}))||1;
  var slot=(W-L-R)/n,bw=Math.min(slot*.56,34);
  var df=el('defs',{},sv),lg=el('linearGradient',{id:'gbar',x1:0,y1:0,x2:0,y2:1},df);
  el('stop',{offset:'0%','stop-color':'#46f0ad'},lg);el('stop',{offset:'100%','stop-color':'#17b985'},lg);
  [[1,T],[.5,T+(H-T-B)/2],[0,H-B]].forEach(function(a){var t=el('text',{x:L-8,y:a[1]+3.5,'text-anchor':'end',class:'ax'},sv);t.textContent=fmt(mx*a[0])});
  for(var m=0;m<n;m++){var t=el('text',{x:L+slot*(m+.5),y:H-B+16,'text-anchor':'middle',class:'ax'},sv);t.textContent=MES[m]}
  rows.forEach(function(r,i){
    var h=(H-T-B)*r.v/mx,x=L+slot*(r.m+.5)-bw/2,y=H-B-h;
    var b=el('rect',{x:x,y:y,width:bw,height:Math.max(h,1),rx:6,fill:'url(#gbar)',class:'bar',style:'animation-delay:'+(i*60)+'ms'},sv);
    function show(){
      var sr=sv.getBoundingClientRect(),cr=ch.getBoundingClientRect(),k=sr.width/W;
      tip.innerHTML='<b>'+fmt(r.v)+'</b><span>usuarios únicos en el mes · '+MES[r.m]+' '+r.y+'</span>';
      tip.style.left=(sr.left-cr.left+(x+bw/2)*k)+'px';tip.style.top=(sr.top-cr.top+y*k)+'px';
      tip.classList.add('show');
    }
    b.addEventListener('mouseenter',show);b.addEventListener('touchstart',show,{passive:true});
    b.addEventListener('mouseleave',function(){tip.classList.remove('show')});
  });
}
/* Cajas Hoy / Este mes / Este año (de /admin/ga4/daily, año en curso). */
function setBox(id,num,sub,lab){
  var n=document.getElementById(id);n.textContent=num;n.classList.toggle('empty',num==='—');
  document.getElementById(id+'Sub').textContent=sub||'';
  if(lab!==undefined)document.getElementById(id+'Lab').textContent=lab;
}
function paintUserBoxes(){
  if(DATA.days===null){
    var why=DATA.daysErr?'no se pudo cargar':'';
    setBox('uDay','—',why,'Hoy');paintMonthBox();setBox('uYear','—',why);return;
  }
  var rows=DATA.days,t=todayYmd(),m=t.slice(0,7);
  if(!rows.length){setBox('uDay','—','sin datos todavía','Hoy');paintMonthBox();setBox('uYear','—','');return}
  var last=rows[rows.length-1],yest=ymdUTC(utcDay(t)-864e5);
  var lab=last.day===t?'Hoy':last.day===yest?'Ayer · '+dayTxt(last.day):dayTxt(last.day);
  setBox('uDay',fmt(Number(last.active_users)||0),'usuarios activos ese día'+(last.day===t?'':' (último día con datos)'),lab);
  paintMonthBox();
  var yr=rows.filter(function(r){return r.day.slice(0,4)===t.slice(0,4)});
  var ys=yr.reduce(function(s,r){return s+(Number(r.active_users)||0)},0);
  setBox('uYear',yr.length?fmt(ys):'—',yr.length?'suma diaria · '+dayTxt(yr[0].day)+'–'+dayTxt(yr[yr.length-1].day):'sin datos este año');
}
/* Caja del mes elegido: suma diaria si hay días; si no, usuarios únicos del
   informe mensual (p. ej. julio), siempre con su etiqueta. */
function paintMonthBox(){
  var m=UM,name=monthName(m),cap=name.charAt(0).toUpperCase()+name.slice(1);
  document.getElementById('uMonthLab').textContent=m===todayYmd().slice(0,7)?'Este mes':cap+(m.slice(0,4)!==todayYmd().slice(0,4)?' '+m.slice(0,4):'');
  var mr=monthRows(m),u=DATA.monthsU[m],extra=document.getElementById('uMonthSub2');
  var ms=mr.reduce(function(s,r){return s+(Number(r.active_users)||0)},0);
  if(mr.length){
    setBox('uMonth',fmt(ms),'suma diaria · '+dayTxt(mr[0].day)+'–'+dayTxt(mr[mr.length-1].day)+(m===GA_DAILY_FROM.slice(0,7)?' (datos desde el 5 ago)':''));
    extra.textContent=u?'usuarios únicos del mes: '+fmt(u.active):'';
  }else if(u){
    setBox('uMonth',fmt(u.active),'usuarios únicos (informe mensual)');
    extra.textContent=m<GA_DAILY_FROM.slice(0,7)?'sin suma diaria: los datos por día empiezan el 5 ago 2026':'';
  }else{
    setBox('uMonth','—',DATA.days===null?(DATA.daysErr?'no se pudo cargar':''):'sin datos de '+name);extra.textContent='';
  }
}
window.kfRenderUsersDaily=function(d,err){
  DATA.days=d&&Array.isArray(d.rows)?d.rows.slice().sort(function(a,b){return a.day<b.day?-1:1}):null;
  DATA.daysErr=!!err||!DATA.days;
  fillUserMonths();
  paintUserBoxes();
  draw(cur);
};
/* segmented con indicador deslizante */
var seg=document.getElementById('seg'),pill=document.getElementById('pill'),btns=seg.querySelectorAll('button');
function movePill(b){pill.style.width=b.offsetWidth+'px';pill.style.transform='translateX('+(b.offsetLeft-4)+'px)'}
pill.style.left='4px';
function setPeriod(p){
  var b=seg.querySelector('[data-p="'+p+'"]');
  if(!b||b.classList.contains('on'))return;
  btns.forEach(function(x){x.classList.remove('on')});b.classList.add('on');movePill(b);
  document.querySelectorAll('.k').forEach(function(k){k.classList.toggle('sel',k.dataset.p===p)});
  tip.classList.remove('show');sv.classList.add('swap');
  setTimeout(function(){draw(p);sv.classList.remove('swap')},200);
}
btns.forEach(function(b){b.addEventListener('click',function(){setPeriod(b.dataset.p)})});
document.querySelectorAll('.k').forEach(function(k){
  k.addEventListener('click',function(){setPeriod(k.dataset.p)});
  k.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();setPeriod(k.dataset.p)}});
});
document.getElementById('uMonthSel').addEventListener('change',function(e){
  UM=e.target.value;paintMonthBox();
  if(cur==='mes')draw('mes');else setPeriod('mes');
});
/* Enlace opcional: lleva el mes elegido al selector compartido de abajo
   (Tráfico web y afiliados), solo si se pulsa. */
document.getElementById('uToTraffic').addEventListener('click',function(){
  if(monthOptions().indexOf(UM)!==-1){AFP.mode='month';AFP.month=UM;periodChanged()}
  document.getElementById('gaCard').scrollIntoView({behavior:'smooth',block:'start'});
});
function init(){movePill(seg.querySelector('.on'));movePills()}
draw('30');
if(document.fonts&&document.fonts.ready){document.fonts.ready.then(init)}
init();window.__kfInit=init;window.addEventListener('resize',init);

/* ---------- gráfico afiliados (periodo elegido) ----------
   Barras = clics de Kit Finder a tiendas (store_clicks_daily, suma de todas las
   tiendas). Puntos = conversiones (orders de affiliate_daily, sin las filas de
   «pico atípico»). Cada serie tiene su propia escala: no se mezclan ni se
   calcula ninguna tasa entre ellas. Un día o semana sin ninguna fila es «sin
   dato» y no se pinta (no es un cero). En modo Mes va por día; si no, por
   semana (lunes a domingo). */
var sv2=document.getElementById('sv2'),ch2=document.getElementById('ch2'),tip2=document.getElementById('tip2');
var W2=720,H2=230,L2=40,R2=40,T2=18,B2=30;
function chartText(txt,y,cls){var t=el('text',{x:W2/2,y:y,'text-anchor':'middle',style:'font:500 15px "DM Sans",sans-serif;fill:#5b7468'},sv2);if(cls)t.setAttribute('class',cls);t.textContent=txt;return t}
function drawAfChart(o){
  sv2.innerHTML='';tip2.classList.remove('show');
  [0,.5,1].forEach(function(f){var y=T2+(H2-T2-B2)*f;el('line',{x1:L2,x2:W2-R2,y1:y,y2:y,class:'gl','stroke-dasharray':'3 5'},sv2)});
  if(!o){chartText('Cargando…',H2/2);return}
  var bk=o.buckets,n=bk.length;
  var hc=bk.filter(function(b){return b.clicks!==null}),ho=bk.filter(function(b){return b.orders!==null});
  if(!hc.length&&!ho.length){
    chartText(o.message||'Sin datos en este periodo',H2/2);
    if(o.clicksErr)chartText('Clics de Kit Finder: sin datos (no se pudieron cargar)',H2/2+22,'ax');
    return;
  }
  var slot=(W2-L2-R2)/n,X=function(i){return L2+slot*(i+.5)};
  var mc=Math.max(1,Math.max.apply(null,hc.map(function(b){return b.clicks}).concat([0])));
  var mo=Math.max(1,Math.max.apply(null,ho.map(function(b){return b.orders}).concat([0])));
  var Yc=function(v){return H2-B2-(H2-T2-B2)*v/mc},Yo=function(v){return H2-B2-(H2-T2-B2)*v/mo};
  [[1,T2],[.5,T2+(H2-T2-B2)/2],[0,H2-B2]].forEach(function(a){
    if(hc.length){var t=el('text',{x:L2-8,y:a[1]+3.5,'text-anchor':'end',class:'ax'},sv2);t.textContent=fmt(mc*a[0])}
    if(ho.length){var u=el('text',{x:W2-R2+8,y:a[1]+3.5,'text-anchor':'start',class:'ax',style:'fill:#b8913f'},sv2);u.textContent=String(Math.round(mo*a[0]*10)/10).replace('.',',')}
  });
  var step=Math.max(1,Math.ceil(n/10));
  bk.forEach(function(b,i){if(i%step===0){var t=el('text',{x:X(i),y:H2-B2+16,'text-anchor':'middle',class:'ax'},sv2);t.textContent=b.label}});
  if(o.clicksErr){var e=el('text',{x:W2-R2,y:T2-6,'text-anchor':'end',class:'ax'},sv2);e.textContent='Clics de Kit Finder: sin datos'}
  var df=el('defs',{},sv2),lg=el('linearGradient',{id:'gbar2',x1:0,y1:0,x2:0,y2:1},df);
  el('stop',{offset:'0%','stop-color':'#46f0ad'},lg);el('stop',{offset:'100%','stop-color':'#17b985'},lg);
  var bw=Math.max(2,Math.min(slot*.6,18));
  bk.forEach(function(b,i){
    if(b.clicks===null)return;
    var y=Yc(b.clicks);
    el('rect',{x:X(i)-bw/2,y:y,width:bw,height:Math.max(H2-B2-y,1),rx:Math.min(4,bw/3),fill:'url(#gbar2)',opacity:.8,class:'bar',style:'animation-delay:'+Math.min(i*25,600)+'ms'},sv2);
  });
  // línea de conversiones solo entre puntos seguidos con dato
  for(var i=1;i<n;i++){
    if(bk[i].orders!==null&&bk[i-1].orders!==null)
      el('line',{x1:X(i-1),y1:Yo(bk[i-1].orders),x2:X(i),y2:Yo(bk[i].orders),stroke:'#f4bb4c','stroke-width':2,'stroke-linecap':'round',opacity:.7},sv2);
  }
  bk.forEach(function(b,i){
    if(b.orders===null)return;
    el('circle',{cx:X(i),cy:Yo(b.orders),r:n>40?3.5:5,fill:'#f4bb4c',class:'dot',style:'animation-delay:'+Math.min(i*25,600)+'ms'},sv2);
  });
  // zona de ratón / dedo por cada día o semana
  bk.forEach(function(b,i){
    var hit=el('rect',{x:X(i)-slot/2,y:T2,width:slot,height:H2-T2-B2,fill:'transparent'},sv2);
    function show(){
      var sr=sv2.getBoundingClientRect(),cr=ch2.getBoundingClientRect(),k=sr.width/W2;
      var c=b.clicks===null?(o.clicksErr||b.beforeGa4?'—':'sin dato'):fmt(b.clicks);
      var v=b.orders===null?'sin dato':fmt(b.orders);
      tip2.innerHTML='<b>'+c+'</b><span>clics Kit Finder · <i>'+v+'</i> '+(b.orders===1?'conversión':'conversiones')+'<br>'+b.long+'</span>';
      var y=Math.min(b.clicks!==null?Yc(b.clicks):H2-B2,b.orders!==null?Yo(b.orders):H2-B2);
      tip2.style.left=(sr.left-cr.left+X(i)*k)+'px';tip2.style.top=(sr.top-cr.top+y*k)+'px';tip2.classList.add('show');
    }
    hit.addEventListener('mouseenter',show);hit.addEventListener('touchstart',show,{passive:true});
    hit.addEventListener('mouseleave',function(){tip2.classList.remove('show')});
  });
}
drawAfChart(null);

/* ---------- afiliados: tiendas ----------
   Cada fila de «Por tienda» es una tienda con acuerdo (data-store = nombre
   EXACTO en store_clicks_daily y affiliate_daily). Clics Kit Finder (GA4) y
   clics del programa son dos cifras distintas: nunca se suman ni se dividen
   entre sí. Si la ruta de clics por día falla, la columna GA4 vuelve a los
   clics de los últimos 30 días del informe de GA4 (como antes), avisándolo. */
var AF_MATCH={
  ebay:['ebay'],
  kitplug:['kitplug'],
  cfs:['classicfootballshirts'],
  ffinery:['footballfinery'],
  thosedays:['thosedays'],
  massilia:['massiliashirtclub'],
  thekitman:['thekitman'],
  retrotrojer:['retrotrojer','retrotrjer','retrofootballstore']
};
var SNAP=null; // clics de 30 días por tienda (snapshot rolling30d), por clave de AF_MATCH
function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function renderAffiliates(r){
  if(!r||!r.store_clicks)return;
  var counts={};
  Object.keys(AF_MATCH).forEach(function(k){counts[k]=0});
  r.store_clicks.forEach(function(sc){
    var key=norm(sc[0]);
    for(var k in AF_MATCH){
      if(AF_MATCH[k].some(function(m){return key.indexOf(m)!==-1})){counts[k]+=Number(sc[1])||0;break}
    }
  });
  SNAP=counts;
  if(!AF.clicksOk)paintGa4();
}

function plural(n,one,many){return fmt(n)+' '+(n===1?one:many)}

/* ---------- affiliate_daily + store_clicks_daily, por periodo ----------
   Todo en euros: cada importe se pasa a céntimos de euro con el tipo del BCE
   de SU día (fx.js, ruta /admin/fx/daily) y solo entonces se suma, así que
   cada celda lleva un único importe. Una cifra que incluye algo convertido
   lleva «*»; el tipo usado va en el title y en la nota bajo la tabla.
   Comisión = pendiente + aprobada (la revertida no se suma). Las filas cuya
   nota dice «pico atípico» (posible tráfico no humano) no entran en el
   gráfico. */
var CUR_SYM={EUR:'€ ',GBP:'£ ',USD:'$ '};
var MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
var AF_FIRST_MONTH='2026-06',GA4_FROM='2026-08-05',AF_KEY='kf_panel_af_period';
function c2(v){var n=Number(v);return isFinite(n)?Math.round(n*100):0}
function curAmt(cents,cur){var v=fmt(Math.trunc(cents/100))+','+('0'+Math.abs(cents%100)).slice(-2);return CUR_SYM[cur]?CUR_SYM[cur]+v:v+' '+cur}
/* conv = {clave: {cur, rate, day, fallback}}: los tipos usados en una cifra. */
function hasConv(conv){return !!conv&&Object.keys(conv).length>0}
function eurTxt(cents,conv){return curAmt(cents,'EUR')+(cents&&hasConv(conv)?'*':'')}
function rateTxt(v){return v.toFixed(4).replace('.',',')}
function convNote(conv){
  var by={};
  Object.keys(conv||{}).forEach(function(k){var c=conv[k];(by[c.cur]=by[c.cur]||[]).push(c)});
  return Object.keys(by).sort().map(function(cur){
    var l=by[cur],rates=l.map(function(c){return c.rate}),lo=Math.min.apply(null,rates),hi=Math.max.apply(null,rates);
    var sym=(CUR_SYM[cur]||cur+' ').trim(),days=l.filter(function(c){return c.day}).map(function(c){return c.day}).sort();
    var t='convertido de '+cur+' al tipo 1 '+sym+' = '+(lo===hi?rateTxt(lo):rateTxt(lo)+'–'+rateTxt(hi))+' €';
    if(days.length)t+=' (BCE, '+(days[0]===days[days.length-1]?dayTxt(days[0]):dayTxt(days[0])+' – '+dayTxt(days[days.length-1]))+')';
    if(l.some(function(c){return c.fallback}))t+=(days.length?'; en parte':'')+' con el tipo fijo de reserva (no había tipo del BCE)';
    return t;
  }).join('; ');
}
function isAtypical(r){
  return String(r&&r.note||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().indexOf('pico atipico')!==-1;
}
function utcDay(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN}
function pad2(n){return ('0'+n).slice(-2)}
function todayYmd(){var d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())}
function dayTxt(s){var t=new Date(utcDay(s));return t.getUTCDate()+' '+MES[t.getUTCMonth()]}

/* ----- periodo elegido ----- */
function monthOptions(){
  var out=[],t=todayYmd().slice(0,7),y=+t.slice(0,4),m=+t.slice(5,7);
  while(true){var k=y+'-'+pad2(m);if(k<AF_FIRST_MONTH)break;out.push(k);if(--m<1){m=12;y--}}
  return out; // el más reciente primero
}
function yearOptions(){var out=[],y=+todayYmd().slice(0,4);for(var a=y;a>=+AF_FIRST_MONTH.slice(0,4);a--)out.push(a);return out}
/* mode 'range' = «Fechas»: de from a to, ambos incluidos (como mucho
   MAX_RANGE_DAYS, el límite de las rutas del Worker). */
var MAX_RANGE_DAYS=400;
function shiftDay(s,n){var t=new Date(utcDay(s)+n*864e5);return t.getUTCFullYear()+'-'+pad2(t.getUTCMonth()+1)+'-'+pad2(t.getUTCDate())}
function realDay(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(utcDay(s))&&shiftDay(s,0)===s}
function rangeError(from,to){
  if(!realDay(from)||!realDay(to))return 'Elige las dos fechas.';
  if(from>to)return 'La fecha de inicio es posterior a la de fin.';
  if((utcDay(to)-utcDay(from))/864e5+1>MAX_RANGE_DAYS)return 'Como mucho '+MAX_RANGE_DAYS+' días.';
  return '';
}
var AFP={mode:'month',month:todayYmd().slice(0,7),year:+todayYmd().slice(0,4),from:todayYmd().slice(0,8)+'01',to:todayYmd()};
(function(){
  var s=null;
  try{s=JSON.parse(localStorage.getItem(AF_KEY)||'null')}catch(e){s=null}
  if(!s||typeof s!=='object')return;
  if(['month','ytd','year','range'].indexOf(s.mode)!==-1)AFP.mode=s.mode;
  if(monthOptions().indexOf(s.month)!==-1)AFP.month=s.month;
  if(yearOptions().indexOf(+s.year)!==-1)AFP.year=+s.year;
  if(!rangeError(s.from,s.to)){AFP.from=s.from;AFP.to=s.to}
})();
function curPeriod(){return {mode:AFP.mode,month:AFP.month,year:AFP.year,from:AFP.from,to:AFP.to}}
function savePeriod(){try{localStorage.setItem(AF_KEY,JSON.stringify(AFP))}catch(e){}}
function periodRange(p){
  var t=todayYmd();
  if(p.mode==='ytd')return {from:t.slice(0,4)+'-01-01',to:t};
  if(p.mode==='year')return {from:p.year+'-01-01',to:p.year+'-12-31'};
  if(p.mode==='range')return {from:p.from,to:p.to};
  var y=+p.month.slice(0,4),m=+p.month.slice(5,7),last=new Date(Date.UTC(y,m,0)).getUTCDate();
  return {from:p.month+'-01',to:p.month+'-'+pad2(last)};
}
function periodLabel(p){
  if(p.mode==='ytd'){var t=todayYmd();return 'lo que va de '+t.slice(0,4)+' (1 ene – '+dayTxt(t)+')'}
  if(p.mode==='year')return 'año '+p.year;
  if(p.mode==='range'){
    if(p.from===p.to)return dayTxt(p.from)+' '+p.from.slice(0,4);
    return dayTxt(p.from)+(p.from.slice(0,4)!==p.to.slice(0,4)?' '+p.from.slice(0,4):'')+' – '+dayTxt(p.to)+' '+p.to.slice(0,4);
  }
  return MESL[+p.month.slice(5,7)-1]+' '+p.month.slice(0,4);
}

/* ----- selector de periodo ----- 
   Hay uno en cada sección que lo usa (afiliados «af», tráfico web «ga»),
   pero todos comparten el mismo periodo: cambiar uno cambia los demás y
   recarga todas las secciones. */
function fillSelect(sel,vals,txt,cur){
  sel.innerHTML='';
  vals.forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=txt(v);if(String(v)===String(cur))o.selected=true;sel.appendChild(o)});
}
var PERIOD_UI=[];
function periodChanged(){
  savePeriod();syncSelector();
  window.kfAfLoad();if(window.kfGaLoad)window.kfGaLoad();
}
function bindPeriod(prefix){
  var seg=document.getElementById(prefix+'Seg');if(!seg)return;
  var ui={seg:seg,pill:document.getElementById(prefix+'Pill'),ms:document.getElementById(prefix+'MonthSel'),ys:document.getElementById(prefix+'YearSel'),
    rg:document.getElementById(prefix+'Range'),f:document.getElementById(prefix+'From'),t:document.getElementById(prefix+'To')};
  fillSelect(ui.ms,monthOptions(),function(k){var s=MESL[+k.slice(5,7)-1]+' '+k.slice(0,4);return s.charAt(0).toUpperCase()+s.slice(1)},AFP.month);
  fillSelect(ui.ys,yearOptions(),String,AFP.year);
  ui.pill.style.left='4px';
  seg.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){
    if(AFP.mode===b.dataset.m)return;AFP.mode=b.dataset.m;periodChanged();
  })});
  ui.ms.addEventListener('change',function(){AFP.month=ui.ms.value;periodChanged()});
  ui.ys.addEventListener('change',function(){AFP.year=+ui.ys.value;periodChanged()});
  // Fechas: solo se recarga cuando las dos son válidas; si no, se marca el campo.
  function onRange(){
    var err=rangeError(ui.f.value,ui.t.value);
    [ui.f,ui.t].forEach(function(i){i.classList.toggle('bad',!!err);i.title=err});
    if(err||(ui.f.value===AFP.from&&ui.t.value===AFP.to))return;
    AFP.from=ui.f.value;AFP.to=ui.t.value;periodChanged();
  }
  ui.f.addEventListener('change',onRange);ui.t.addEventListener('change',onRange);
  PERIOD_UI.push(ui);
}
function movePills(){
  (PERIOD_UI||[]).forEach(function(ui){var b=ui.seg.querySelector('.on');if(!b||!b.offsetWidth)return;ui.pill.style.width=b.offsetWidth+'px';ui.pill.style.transform='translateX('+(b.offsetLeft-4)+'px)'});
}
function syncSelector(){
  PERIOD_UI.forEach(function(ui){
    ui.seg.querySelectorAll('button').forEach(function(b){var on=b.dataset.m===AFP.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    ui.ms.value=AFP.month;ui.ys.value=String(AFP.year);
    ui.ms.hidden=AFP.mode!=='month';ui.ys.hidden=AFP.mode!=='year';
    ui.rg.hidden=AFP.mode!=='range';ui.f.value=AFP.from;ui.t.value=AFP.to;
    [ui.f,ui.t].forEach(function(i){i.classList.remove('bad');i.title=''});
  });
  movePills();
}
bindPeriod('af');bindPeriod('ga');
syncSelector();
window.addEventListener('resize',movePills);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(movePills);

/* ----- carga: una petición a cada ruta con el rango del periodo. Si se
   cambia de periodo mientras carga, la respuesta vieja se descarta. ----- */
var AF={seq:0,ready:false,clicksOk:false,byStore:null};
window.kfAfLoad=function(){
  if(!window.kfAffiliates||!AF.ready)return;
  var seq=++AF.seq,p=curPeriod(),r=periodRange(p);
  setAfLoading(true);
  var ok=function(d){return {d:d}},ko=function(e){console.warn('[panel] afiliados:',e.message);return {err:e.status||0}};
  var pd=window.kfAffiliates.daily(r.from,r.to).then(ok,ko);
  var pc=r.to<GA4_FROM?Promise.resolve({before:true}):window.kfAffiliates.storeClicks(r.from,r.to).then(ok,ko);
  // tipos del BCE desde 14 días antes: si el periodo empieza en fin de semana
  // o festivo, vale el último tipo publicado antes
  var pf=window.kfAffiliates.fx(shiftDay(r.from,-14),r.to).then(ok,ko);
  Promise.all([pd,pc,pf]).then(function(res){
    if(seq!==AF.seq)return;
    setAfLoading(false);
    FXI=window.kfFx.index(res[2].d&&res[2].d.rows);AF.fxErr=res[2].err;
    renderPeriod(p,r,res[0],res[1]);
  });
};
function setAfLoading(on){
  document.getElementById('afBody').classList.toggle('loading',on);
  document.getElementById('afLoading').hidden=!on;
}

/* ----- celdas de la tabla «Por tienda» ----- */
function cellSet(td,text,small,title,empty){
  td.textContent=text;td.classList.toggle('e',!!empty);td.title=title||'';
  if(small){var n=document.createElement('span');n.className='note afcell';n.textContent=small;td.appendChild(n)}
}
function storeRows(){return Array.prototype.slice.call(document.querySelectorAll('#afStoreBody tr[data-store]'))}
function ga4Cell(tr){return tr.querySelector('td.afg')}
/* GA4 por tienda: del periodo (ruta por día) o, si falla, de los 30 días. */
function paintGa4(){
  var rows=storeRows(),vals=[],max=0;
  rows.forEach(function(tr){
    var v=null,note='',title='';
    if(AF.clicksOk){var n=AF.byStore[tr.dataset.store];v=typeof n==='number'?n:null;if(v===null)title='Sin filas de clics para esta tienda en el periodo (no es un 0)'}
    else if(AF.clicksBefore){title='No hay clics de GA4 antes del 5 ago 2026'}
    else if(SNAP&&tr.dataset.af){v=SNAP[tr.dataset.af];note='30 días';title='La ruta de clics por día no respondió: se muestran los clics de los últimos 30 días del informe de GA4'}
    vals.push([tr,v,note,title]);if(v!==null&&v>max)max=v;
  });
  var tot=0,known=0;
  vals.forEach(function(a){
    var td=ga4Cell(a[0]);
    if(a[1]===null){td.innerHTML='';cellSet(td,'—','',a[3],true);return}
    tot+=a[1];known++;
    var w=max?Math.round(a[1]/max*100):0;
    td.classList.remove('e');td.title=a[3];
    td.innerHTML='<span class="cl"><i><s style="--w:'+w+'%"></s></i>'+fmt(a[1])+'</span>'+(a[2]?'<span class="note afcell">'+a[2]+'</span>':'');
  });
  var tc=document.getElementById('afTotGa4');cellSet(tc,known?fmt(tot):'—','',known&&!AF.clicksOk?'Últimos 30 días':'',!known);
}
/* Agrupa filas de affiliate_daily por tienda, con los importes ya en
   céntimos de euro. Una moneda sin tipo posible va a «missing» y no se suma. */
var FXI={};
function groupRows(rows){
  var g={};
  rows.forEach(function(r){
    var x=g[r.store];
    if(!x)x=g[r.store]=emptyAgg();
    if(r.orders!==null&&r.orders!==undefined){x.orders+=Number(r.orders)||0;x.ordersKnown++}
    if(r.sales_amount!=null||r.commission_pending!=null||r.commission_approved!=null)x.amtKnown++;
    [['sales','sales_amount'],['pend','commission_pending'],['appr','commission_approved']].forEach(function(f){
      var e=window.kfFx.toEurCents(r[f[1]],r.currency,r.day,FXI);
      if(e.cents===null){x.missing[r.currency]=1;return}
      x[f[0]]+=e.cents;
      if(e.conv)x.conv[e.conv.cur+'|'+e.conv.rate+'|'+e.conv.day+'|'+e.conv.fallback]=e.conv;
    });
  });
  return g;
}
function addTo(t,x){
  if(!x)return;
  t.n++;t.orders+=x.orders;t.ordersKnown+=x.ordersKnown;t.amtKnown+=x.amtKnown;
  t.sales+=x.sales;t.pend+=x.pend;t.appr+=x.appr;
  Object.keys(x.conv).forEach(function(k){t.conv[k]=x.conv[k]});
  Object.keys(x.missing).forEach(function(k){t.missing[k]=1});
}
function emptyAgg(){return {n:0,orders:0,ordersKnown:0,amtKnown:0,sales:0,pend:0,appr:0,conv:{},missing:{}}}
/* Pinta las 3 columnas de afiliado de una fila (o del total). x = null: sin filas. */
function paintAff(cells,x,why){
  var none=why||'Sin filas de afiliado en este periodo';
  if(!x){cells.forEach(function(td){td.innerHTML='';cellSet(td,'—','',none,true)});return}
  cellSet(cells[0],x.ordersKnown?fmt(x.orders):'—','',x.ordersKnown?'':'Sin dato de pedidos',!x.ordersKnown);
  if(x.amtKnown){
    var fx=hasConv(x.conv)?'\n* '+convNote(x.conv):'';
    var split='pendiente '+eurTxt(x.pend,x.conv)+' / aprobada '+eurTxt(x.appr,x.conv);
    cellSet(cells[1],eurTxt(x.sales,x.conv),'','Importe vendido'+fx);
    cellSet(cells[2],eurTxt(x.pend+x.appr,x.conv),split,split+'\n(la revertida no se suma)'+fx);
  }else{cellSet(cells[1],'—','','Sin importes',true);cellSet(cells[2],'—','','Sin importes',true)}
}
function affCells(tr){return Array.prototype.slice.call(tr.querySelectorAll('td.afa'))}
/* Una tienda con filas en affiliate_daily que no está en la lista fija
   también sale (fila nueva antes del total), para no esconder datos. */
function extraRow(name){
  var tr=document.createElement('tr');tr.dataset.store=name;tr.className='afextra';
  var a=document.createElement('td');a.textContent=name;tr.appendChild(a);
  var g=document.createElement('td');g.className='afg';tr.appendChild(g);
  for(var i=0;i<3;i++){var c=document.createElement('td');c.className='m afa';tr.appendChild(c)}
  var tot=document.getElementById('afStoreBody').querySelector('tr.tot');tot.parentNode.insertBefore(tr,tot);
  return tr;
}

/* ----- tarjetas, tabla, gráfico y notas del periodo ----- */
function setNum(id,txt,empty,multi){var n=document.getElementById(id);n.textContent=txt;n.classList.toggle('empty',!!empty);n.classList.toggle('multi',!!multi)}
function setSmall(id,txt){var n=document.getElementById(id);n.textContent=txt||'';n.hidden=!txt}
function afBuckets(p,r){
  var DAY=864e5,from=utcDay(r.from),to=utcDay(r.to),ga=utcDay(GA4_FROM),list=[],first;
  // por día en Mes y en Fechas de hasta 62 días; si no, por semana
  if(p.mode==='month'||(p.mode==='range'&&(to-from)/DAY<62)){
    first=from;
    for(var t=from;t<=to;t+=DAY){var d=new Date(t);list.push({start:t,label:String(d.getUTCDate()),long:d.getUTCDate()+' '+MES[d.getUTCMonth()]+' '+d.getUTCFullYear(),clicks:null,orders:null,beforeGa4:t<ga})}
    return {list:list,first:first,size:DAY};
  }
  first=from-((new Date(from).getUTCDay()+6)%7)*DAY;
  for(var w=first;w<=to;w+=7*DAY){var e=new Date(w);list.push({start:w,label:e.getUTCDate()+' '+MES[e.getUTCMonth()],long:'semana del '+e.getUTCDate()+' '+MES[e.getUTCMonth()]+' '+e.getUTCFullYear(),clicks:null,orders:null,beforeGa4:w+6*DAY<ga})}
  return {list:list,first:first,size:7*DAY};
}
function renderPeriod(p,r,daily,clicks){
  var rows=daily.d&&Array.isArray(daily.d.rows)?daily.d.rows:null;
  var crows=clicks.d&&Array.isArray(clicks.d.rows)?clicks.d.rows:null;
  AF.clicksOk=!!crows;AF.clicksBefore=!!clicks.before;
  AF.byStore=crows?((clicks.d.totals&&clicks.d.totals.by_store)||crows.reduce(function(o,x){o[x.store]=(o[x.store]||0)+(Number(x.clicks)||0);return o},{})):null;
  var label=periodLabel(p);
  document.getElementById('afStoreSub').textContent='Por tienda · '+label;
  // avisos
  var notes=[];
  if(r.from<GA4_FROM)notes.push('Clics de Kit Finder (GA4) disponibles desde el 5 ago 2026.');
  if(!rows)notes.push('No se pudieron cargar los datos de afiliados'+(daily.err?' (error '+daily.err+')':'')+'; el resto sigue al día.');
  if(clicks.err!==undefined)notes.push('No se pudieron cargar los clics de Kit Finder por día'+(clicks.err?' (error '+clicks.err+')':'')+'; en la tabla se ven los de los últimos 30 días.');
  var noData=rows&&!rows.length&&(!crows||!crows.length)&&clicks.err===undefined;
  if(noData)notes.push('No hay datos de afiliados ni clics en '+label+'.');
  setSmall('afPeriodNote',notes.join(' '));
  // tarjetas
  if(crows&&crows.length){var tc=0;Object.keys(AF.byStore).forEach(function(k){tc+=AF.byStore[k]});setNum('afPClicks',fmt(tc))}
  else setNum('afPClicks','—',true);
  var g=rows?groupRows(rows):{},all=emptyAgg();
  Object.keys(g).forEach(function(k){addTo(all,g[k])});
  setNum('afPOrders',all.ordersKnown?fmt(all.orders):'—',!all.ordersKnown);
  var fxt=hasConv(all.conv)?'* '+convNote(all.conv):'';
  if(all.amtKnown){
    setNum('afPSales',eurTxt(all.sales,all.conv));
    setNum('afPComm',eurTxt(all.pend+all.appr,all.conv));
    setSmall('afPCommSplit','pendiente '+eurTxt(all.pend,all.conv)+' / aprobada '+eurTxt(all.appr,all.conv));
  }else{setNum('afPSales','—',true);setNum('afPComm','—',true);setSmall('afPCommSplit','')}
  ['afPSales','afPComm'].forEach(function(id){document.getElementById(id).title=fxt});
  // nota del asterisco: qué se ha convertido y con qué tipo
  var fxn=[];
  if(fxt)fxn.push('* C'+fxt.slice(3)+'.');
  if(AF.fxErr!==undefined&&fxt)fxn.push('No se pudieron cargar los tipos del BCE'+(AF.fxErr?' (error '+AF.fxErr+')':'')+'.');
  var miss=Object.keys(all.missing);
  if(miss.length)fxn.push('Sin tipo de cambio para '+miss.join(', ')+': esos importes no están sumados.');
  setSmall('afFxNote',fxn.join(' '));
  // tabla por tienda
  document.querySelectorAll('#afStoreBody tr.afextra').forEach(function(tr){tr.parentNode.removeChild(tr)});
  Object.keys(g).forEach(function(s){if(!document.querySelector('#afStoreBody tr[data-store="'+s.replace(/["\\]/g,'')+'"]'))extraRow(s)});
  var shown=emptyAgg();
  storeRows().forEach(function(tr){
    var x=g[tr.dataset.store]||null;if(x){x.n=1;addTo(shown,x)}
    paintAff(affCells(tr),rows?x:null,rows?null:'No se pudieron cargar los datos de afiliados');
  });
  paintAff(affCells(document.querySelector('#afStoreBody tr.tot')),rows&&shown.n?shown:null,rows?null:'No se pudieron cargar los datos de afiliados');
  paintGa4();
  // gráfico (sin las filas de «pico atípico»)
  var B=afBuckets(p,r);
  var idx=function(day){var t=utcDay(day);if(isNaN(t))return -1;var i=Math.floor((t-B.first)/B.size);return (i>=0&&i<B.list.length&&t>=utcDay(r.from)&&t<=utcDay(r.to))?i:-1};
  (crows||[]).forEach(function(x){var i=idx(x.day);if(i<0)return;B.list[i].clicks=(B.list[i].clicks||0)+(Number(x.clicks)||0)});
  (rows||[]).forEach(function(x){
    if(isAtypical(x)||x.orders===null||x.orders===undefined)return;
    var i=idx(x.day);if(i<0)return;B.list[i].orders=(B.list[i].orders||0)+(Number(x.orders)||0);
  });
  drawAfChart({buckets:B.list,clicksErr:clicks.err!==undefined,message:noData?'Sin datos en '+label:(!rows&&!crows?'Sin datos (no se pudieron cargar)':null)});
  renderAtypicalNote(rows||[]);
  if(window.kfRenderManual)window.kfRenderManual(rows,label,!rows);
}
/* Nota bajo el gráfico: qué días se han dejado fuera y por qué. */
function renderAtypicalNote(rows){
  var box=document.getElementById('afAtypical'),a=rows.filter(isAtypical);
  if(!a.length){box.hidden=true;return}
  var clicks=a.reduce(function(s,r){return s+(Number(r.program_clicks)||0)},0),days=a.map(function(r){return r.day}).sort();
  var d0=new Date(utcDay(days[0])),d1=new Date(utcDay(days[days.length-1]));
  var span=days.length===1?d0.getUTCDate()+' '+MES[d0.getUTCMonth()]:
    d0.getUTCDate()+(d0.getUTCMonth()===d1.getUTCMonth()?'':' '+MES[d0.getUTCMonth()])+'–'+d1.getUTCDate()+' '+MES[d1.getUTCMonth()];
  box.textContent='Fuera del gráfico y de las tasas de conversión: '+span+' ('+fmt(clicks)+' clics sin ventas, «pico atípico», posible tráfico no humano).';
  box.hidden=false;
}

/* auth.js llama a esto al entrar: a partir de aquí el selector ya pide datos. */
window.kfAfStart=function(){AF.ready=true;window.kfAfLoad();window.kfCfsLoad()};

/* ---------- Classic Football Shirts · Tapfiliate, en libras ----------
   Las filas salen de affiliate_daily como las de eBay (/admin/affiliates/daily).
   Las copia cada lunes kitfinder-automation (cfs_tapfiliate_to_d1.py) desde
   Airtable: una fila por mes, source='api'. Los meses antiguos pueden ser
   filas a mano día a día; aquí se suman igual. Nada se convierte: libras tal
   cual (una fila en otra moneda no se suma y se avisa). No depende del
   selector de periodo: siempre mes en curso, mes anterior y total histórico.
   Un dato que no viene es «no data», nunca 0. El total histórico sale de la
   nota de la fila más reciente (formato fijo, ver LIFETIME_RE). */
var CFS_STORE='Classic Football Shirts',CFS_PROGRAM='tapfiliate';
var MON_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var LIFETIME_RE=/Lifetime \(Tapfiliate, read (\d{4}-\d{2}-\d{2})\): (\d+) conversions, sales (\d+(?:\.\d+)?), approved (\d+(?:\.\d+)?)/;
function gbp(cents){var a=Math.abs(cents),s=String(Math.trunc(a/100)).replace(/\B(?=(\d{3})+(?!\d))/g,',');return (cents<0?'-':'')+'£'+s+'.'+('0'+a%100).slice(-2)}
function dayEn(s){var t=new Date(utcDay(s));return t.getUTCDate()+' '+MON_EN[t.getUTCMonth()]}
function monthEn(ym){return MON_EN[+ym.slice(5,7)-1]+' '+ym.slice(0,4)}
function prevMonth(ym){var y=+ym.slice(0,4),m=+ym.slice(5,7)-1;if(m<1){m=12;y--}return y+'-'+pad2(m)}
/* filas de un mes -> {n, orders, sales, pend, appr (céntimos o null), last, est, other} */
function cfsMonth(rows,ym){
  var x={n:0,orders:null,sales:null,pend:null,appr:null,last:'',est:false,other:0};
  rows.forEach(function(r){
    if(String(r.day).slice(0,7)!==ym)return;
    if(r.currency!=='GBP'){x.other++;return}
    x.n++;if(r.day>x.last)x.last=r.day;
    if(r.orders!=null)x.orders=(x.orders||0)+(Number(r.orders)||0);
    [['sales','sales_amount'],['pend','commission_pending'],['appr','commission_approved']].forEach(function(f){
      if(r[f[1]]!=null)x[f[0]]=(x[f[0]]||0)+c2(r[f[1]]);
    });
    if(r.commission_pending!=null&&/estimate/i.test(r.note||''))x.est=true;
  });
  return x;
}
function cfsCells(tr,vals){
  var tds=tr.querySelectorAll('td');
  vals.forEach(function(v,i){
    var td=tds[i+1],none=v===null;
    td.textContent=none?'no data':v;td.classList.toggle('e',none);
    td.title=none?'Not in the data (this is not a 0)':'';
  });
}
function cfsRow(id,label,x){
  var tr=document.getElementById(id);
  tr.firstElementChild.textContent=label;
  if(!x||!x.n){cfsCells(tr,[null,null,null,null]);return}
  cfsCells(tr,[x.orders===null?null:fmt(x.orders).replace(/\./g,','),
    x.sales===null?null:gbp(x.sales),
    x.pend===null?null:(x.est?'≈ ':'')+gbp(x.pend),
    x.appr===null?null:gbp(x.appr)]);
}
window.kfCfsLoad=function(){
  if(!window.kfAffiliates)return;
  var note=document.getElementById('cfsNote');if(!note)return;
  var cur=todayYmd().slice(0,7),prev=prevMonth(cur);
  // desde el mes anterior: la fila con el total histórico es la del último mes copiado
  window.kfAffiliates.daily(prev+'-01',todayYmd()).then(function(d){
    var rows=((d&&d.rows)||[]).filter(function(r){return r.store===CFS_STORE&&r.program===CFS_PROGRAM});
    var c=cfsMonth(rows,cur),p=cfsMonth(rows,prev);
    cfsRow('cfsCur','This month · '+monthEn(cur)+(c.n&&c.last<todayYmd()?' (to '+dayEn(c.last)+')':''),c);
    cfsRow('cfsPrev','Last month · '+monthEn(prev)+(p.n&&p.last<prev+'-'+pad2(new Date(Date.UTC(+prev.slice(0,4),+prev.slice(5,7),0)).getUTCDate())?' (to '+dayEn(p.last)+')':''),p);
    var life=null;
    rows.slice().sort(function(a,b){return a.day<b.day?1:-1}).some(function(r){var m=LIFETIME_RE.exec(r.note||'');if(m)life=m;return !!m});
    var lt=document.getElementById('cfsLife');
    lt.firstElementChild.textContent=life?'Lifetime (Tapfiliate, read '+dayEn(life[1])+' '+life[1].slice(0,4)+')':'Lifetime';
    cfsCells(lt,life?[fmt(+life[2]).replace(/\./g,','),gbp(c2(life[3])),null,gbp(c2(life[4]))]:[null,null,null,null]);
    var t=['Pending = not yet approved by the store; approved = confirmed commission.'];
    if(c.est||p.est)t.push('≈ pending commission is an estimate from the Tapfiliate report.');
    t.push('Copied from the Tapfiliate dashboard every Monday (via Airtable).');
    if(c.other||p.other)t.push('Some rows are not in GBP and are left out.');
    note.textContent=t.join(' ');
  },function(e){
    console.warn('[panel] Classic Football Shirts (Tapfiliate):',e.message);
    ['cfsCur','cfsPrev','cfsLife'].forEach(function(id){cfsCells(document.getElementById(id),[null,null,null,null])});
    note.textContent=e.status===401||e.status===403?'Your session has expired. Reload the page and sign in again.':'Could not load the Classic Football Shirts figures'+(e.status?' (error '+e.status+')':'')+'.';
  });
};

/* ---------- tráfico web (de /admin/ga4/daily) ----------
   Mismo periodo que afiliados. «Usuarios activos (suma diaria)» es la suma
   de los usuarios activos de cada día (active_user_days): quien entra tres
   días cuenta tres veces, así que NO son personas distintas y nunca se
   llama «usuarios». Lo mismo vale para la cifra de cada país, que además no
   cuadra exactamente con el total (GA4 puede poner a una persona en dos
   países el mismo día). Las páginas no llevan %: el Worker solo guarda las 50
   más vistas de cada día, así que no hay un total completo. Todo el texto que
   viene de GA4 se pinta con textContent. */
var GA={seq:0,ready:false};
var sv3=document.getElementById('sv3'),ch3=document.getElementById('ch3'),tip3=document.getElementById('tip3');
var W3=720,H3=200,L3=40,R3=14,T3=14,B3=28;
var CHANNEL_ES={'Direct':'Directo','Organic Search':'Búsqueda orgánica','Referral':'Otras webs (enlaces)','Organic Social':'Redes sociales','Paid Search':'Búsqueda de pago','Paid Social':'Redes sociales de pago','Email':'Email','AI Assistant':'Asistentes de IA','Unassigned':'Sin asignar','Organic Video':'Vídeo','Display':'Display (anuncios)','Affiliates':'Afiliados','Cross-network':'Varias redes'};
function gaSet(id,txt,empty){var n=document.getElementById(id);if(!n)return;n.textContent=txt;n.classList.toggle('empty',!!empty)}
function gaChartMsg(txt){
  sv3.innerHTML='';tip3.classList.remove('show');
  [0,.5,1].forEach(function(f){var y=T3+(H3-T3-B3)*f;el('line',{x1:L3,x2:W3-R3,y1:y,y2:y,class:'gl','stroke-dasharray':'3 5'},sv3)});
  var t=el('text',{x:W3/2,y:H3/2,'text-anchor':'middle',style:'font:500 15px "DM Sans",sans-serif;fill:#5b7468'},sv3);t.textContent=txt;
}
/* Sesiones por día en todo el periodo; un día sin fila queda en blanco. */
function gaChart(r,rows){
  var DAY=864e5,from=utcDay(r.from),to=utcDay(r.to),n=Math.round((to-from)/DAY)+1,by={};
  rows.forEach(function(x){by[x.day]=Number(x.sessions)||0});
  var days=[];for(var i=0;i<n;i++){var d=new Date(from+i*DAY),k=d.getUTCFullYear()+'-'+pad2(d.getUTCMonth()+1)+'-'+pad2(d.getUTCDate());days.push({k:k,d:d,v:by.hasOwnProperty(k)?by[k]:null})}
  gaChartMsg('');sv3.lastChild.remove();
  var mx=Math.max(1,Math.max.apply(null,days.map(function(x){return x.v||0})));
  var slot=(W3-L3-R3)/n,X=function(i){return L3+slot*(i+.5)},Y=function(v){return H3-B3-(H3-T3-B3)*v/mx};
  [[1,T3],[.5,T3+(H3-T3-B3)/2],[0,H3-B3]].forEach(function(a){var t=el('text',{x:L3-8,y:a[1]+3.5,'text-anchor':'end',class:'ax'},sv3);t.textContent=fmt(mx*a[0])});
  var step=Math.max(1,Math.ceil(n/8));
  days.forEach(function(x,i){if(i%step===0){var t=el('text',{x:X(i),y:H3-B3+16,'text-anchor':'middle',class:'ax'},sv3);t.textContent=x.d.getUTCDate()+' '+MES[x.d.getUTCMonth()]}});
  var df=el('defs',{},sv3),lg=el('linearGradient',{id:'gbar3',x1:0,y1:0,x2:0,y2:1},df);
  el('stop',{offset:'0%','stop-color':'#5fe3f0'},lg);el('stop',{offset:'100%','stop-color':'#1fa9bd'},lg);
  var bw=Math.max(1,Math.min(slot*.7,16));
  days.forEach(function(x,i){
    if(x.v===null)return;
    var y=Y(x.v);
    el('rect',{x:X(i)-bw/2,y:y,width:bw,height:Math.max(H3-B3-y,1),rx:Math.min(3,bw/3),fill:'url(#gbar3)',class:'bar',style:'animation-delay:'+Math.min(i*12,500)+'ms'},sv3);
  });
  days.forEach(function(x,i){
    var hit=el('rect',{x:X(i)-slot/2,y:T3,width:slot,height:H3-T3-B3,fill:'transparent'},sv3);
    function show(){
      var sr=sv3.getBoundingClientRect(),cr=ch3.getBoundingClientRect(),k=sr.width/W3;
      tip3.innerHTML='<b>'+(x.v===null?'sin dato':fmt(x.v))+'</b><span>'+(x.v===1?'sesión':'sesiones')+' · '+x.d.getUTCDate()+' '+MES[x.d.getUTCMonth()]+' '+x.d.getUTCFullYear()+'</span>';
      tip3.style.left=(sr.left-cr.left+X(i)*k)+'px';tip3.style.top=(sr.top-cr.top+(x.v===null?H3-B3:Y(x.v))*k)+'px';tip3.classList.add('show');
    }
    hit.addEventListener('mouseenter',show);hit.addEventListener('touchstart',show,{passive:true});
    hit.addEventListener('mouseleave',function(){tip3.classList.remove('show')});
  });
}
/* Lista con barra: items = [{name, title, value, pct|null}] */
function gaList(id,items,emptyTxt){
  var ul=document.getElementById(id);ul.innerHTML='';
  if(!items.length){var li=document.createElement('li');li.className='gaempty';li.textContent=emptyTxt||'—';ul.appendChild(li);return}
  var max=Math.max.apply(null,items.map(function(x){return x.value}))||1;
  items.forEach(function(x){
    var li=document.createElement('li');
    var nm=document.createElement('span');nm.className='gan';nm.textContent=x.name;if(x.title)nm.title=x.title;
    var v=document.createElement('span');v.className='gav';v.textContent=fmt(x.value)+(x.pct!=null?' · '+String(x.pct).replace('.',',')+' %':'');
    var bar=document.createElement('i');bar.className='gab';var s=document.createElement('s');s.style.width=Math.max(2,Math.round(x.value/max*100))+'%';bar.appendChild(s);
    li.appendChild(nm);li.appendChild(v);li.appendChild(bar);ul.appendChild(li);
  });
}
function gaClear(){
  ['gaSessions','gaEngaged'].forEach(function(i){gaSet(i,'—',true)});
  setSmall('gaEngagedPct','');
  ['gaCountries','gaChannels','gaPages'].forEach(function(i){gaList(i,[])});
}
function gaMessage(txt,retry){
  var box=document.getElementById('gaMsg');box.innerHTML='';box.hidden=!txt;if(!txt)return;
  var s=document.createElement('span');s.textContent=txt;box.appendChild(s);
  if(retry){var b=document.createElement('button');b.type='button';b.className='go retry';b.textContent='Reintentar';b.addEventListener('click',function(){window.kfGaLoad()});box.appendChild(b)}
}
function gaRender(p,r,d){
  var t=d.totals||{},rows=Array.isArray(d.rows)?d.rows:[];
  document.getElementById('gaSub').textContent='Tráfico web (GA4) · '+periodLabel(p);
  setSmall('gaNote',r.from<GA4_FROM?'Datos de GA4 disponibles desde el 5 ago 2026.':'');
  if(!rows.length||!t.days){
    gaClear();gaChartMsg('Sin datos en '+periodLabel(p));
    gaMessage('No hay datos de tráfico web en '+periodLabel(p)+'. Los datos de GA4 empiezan el 5 ago 2026 y se cargan cada día con un día de retraso.');
    return;
  }
  gaMessage('');
  gaSet('gaSessions',fmt(t.sessions||0));
  gaSet('gaEngaged',fmt(t.engaged_sessions||0));
  setSmall('gaEngagedPct',t.sessions?pctTxt((t.engaged_sessions||0)/t.sessions*100)+' de las sesiones':'');
  gaChart(r,rows);
  gaList('gaCountries',(d.countries||[]).map(function(c){return {name:c.country,value:Number(c.active_user_days)||0,pct:c.pct}}),'Sin datos de países');
  gaList('gaChannels',(d.channels||[]).map(function(c){return {name:CHANNEL_ES[c.channel]||c.channel,title:c.channel,value:Number(c.sessions)||0,pct:c.pct}}),'Sin datos de canales');
  gaList('gaPages',(d.pages||[]).map(function(x){return {name:x.page,title:x.page,value:Number(x.views)||0,pct:null}}),'Sin datos de páginas');
}
window.kfGaLoad=function(){
  if(!window.kfGa4||!GA.ready)return;
  var seq=++GA.seq,p=curPeriod(),r=periodRange(p);
  var body=document.getElementById('gaBody');body.classList.add('loading');document.getElementById('gaLoading').hidden=false;
  window.kfGa4.daily(r.from,r.to)
    .then(function(d){if(seq!==GA.seq)return;gaRender(p,r,d||{})},
      function(e){
        if(seq!==GA.seq)return;
        console.warn('[panel] /admin/ga4/daily:',e.message);
        gaClear();gaChartMsg('Sin datos (error)');
        var s=e.status||0;
        gaMessage(s===401||s===403?'Tu sesión ha caducado o no tiene permiso. Recarga la página y vuelve a entrar.':
          s===0?'No se pudo conectar con el servidor (¿sin conexión?). El resto del panel sigue funcionando.':
          'El servidor no pudo dar los datos de tráfico (error '+s+'). El resto del panel sigue funcionando.',true);
      })
    .catch(function(e){console.error('[panel] tráfico web:',e)})
    .then(function(){if(seq!==GA.seq)return;body.classList.remove('loading');document.getElementById('gaLoading').hidden=true});
};
/* auth.js llama a esto al entrar. */
window.kfGaStart=function(){GA.ready=true;window.kfGaLoad()};
gaChartMsg('Cargando…');

/* ---------- datos a mano por fechas (/admin/affiliates/manual) ----------
   Una entrada cubre de «Desde» a «Hasta» (mismo mes) y todo su importe cuenta
   en el último día: la fila se guarda con day = Hasta y day_from = Desde.
   Crear = POST, editar = PUT y borrar = DELETE, las dos últimas con la clave
   {day, store, program} de la fila. Pedidos = orders; ventas (importe
   vendido) = sales_amount. El programa sale de una lista sin 'epn': eBay
   entra solo desde su API y el Worker lo rechaza. La lista de abajo enseña
   las entradas a mano del periodo elegido tal como se introdujeron (en su
   moneda), porque es lo que se edita. */
var MANUAL={rows:[],edit:null};
function manualFrom(r){return realDay(r.day_from)?r.day_from:r.day}
function manualSpan(r){var f=manualFrom(r);return f===r.day?dayTxt(r.day)+' '+r.day.slice(0,4):dayTxt(f)+' – '+dayTxt(r.day)+' '+r.day.slice(0,4)}
(function(){
  var form=document.getElementById('afManualForm'),msg=document.getElementById('afManualMsg');
  if(!form)return;
  var list=document.getElementById('afManualList'),cancel=document.getElementById('afManualCancel'),btn=form.querySelector('button[type=submit]');
  var PROGRAMS=['tapfiliate','goaffpro','uppromote','opencart','webgains','direct'];
  var AMOUNTS=['sales_amount','commission_pending','commission_approved','commission_reversed'];
  function say(t,err){msg.textContent=t;msg.classList.toggle('err',!!err)}
  var ERR={401:'Tu sesión ha caducado; vuelve a entrar.',403:'Esta cuenta no tiene permiso para guardar.',
    404:'No existe esa entrada a mano (o el Worker aún no tiene esta ruta); no se ha cambiado nada.',
    409:'Choca con otra entrada a mano de la misma tienda y programa en esas fechas, o con una fila automática (de la API); no se ha cambiado nada.'};
  function fail(e,what){
    console.warn('[panel] /admin/affiliates/manual:',e.message);
    if(e.status===400)return say('El servidor no lo ha aceptado'+(e.serverMessage?': '+e.serverMessage:'')+'. No se ha '+what+' nada.',true);
    say(ERR[e.status]||('No se pudo completar'+(e.status?' (error '+e.status+')':'')+'. Inténtalo de nuevo.'),true);
  }
  function twoDec(v){return Math.abs(v*100-Math.round(v*100))<1e-6}
  function setEdit(r){
    MANUAL.edit=r?{day:r.day,store:r.store,program:r.program}:null;
    btn.textContent=r?'Guardar cambios':'Guardar';cancel.hidden=!r;
    if(!r){form.reset();return}
    var f=form.elements;
    f.store.value=r.store;f.program.value=r.program;f.day_from.value=manualFrom(r);f.day_to.value=r.day;
    f.orders.value=r.orders==null?0:r.orders;
    AMOUNTS.forEach(function(k){f[k].value=r[k]==null?0:r[k]});
    f.currency.value=r.currency;f.note.value=r.note||'';
    document.getElementById('afManual').open=true;form.scrollIntoView({block:'nearest',behavior:'smooth'});
    say('Editando la entrada de '+r.store+' ('+manualSpan(r)+').');
  }
  cancel.addEventListener('click',function(){setEdit(null);say('')});
  function reload(t){say(t+' Actualizando datos…');setEdit(null);window.kfAfLoad()}
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var f=form.elements,num=function(k){var v=String(f[k].value).trim().replace(',','.');return v===''?NaN:Number(v)};
    var row={day_from:f.day_from.value,day_to:f.day_to.value,store:f.store.value.trim(),program:f.program.value,
      orders:num('orders'),sales_amount:num('sales_amount'),commission_pending:num('commission_pending'),
      commission_approved:num('commission_approved'),commission_reversed:num('commission_reversed'),
      currency:f.currency.value.trim().toUpperCase(),note:f.note.value.trim()};
    if(!row.store)return say('Falta la tienda.',true);
    if(!realDay(row.day_from)||!realDay(row.day_to))return say('Elige las dos fechas (Desde y Hasta).',true);
    if(row.day_from>row.day_to)return say('«Desde» es posterior a «Hasta».',true);
    if(row.day_from.slice(0,7)!==row.day_to.slice(0,7))return say('Las dos fechas deben ser del mismo mes.',true);
    if(PROGRAMS.indexOf(row.program)===-1)return say('Elige un programa de la lista (eBay entra solo, no se añade a mano).',true);
    if(!/^[A-Z]{3}$/.test(row.currency))return say('La moneda debe tener 3 letras (p. ej. EUR o GBP).',true);
    if(!isFinite(row.orders)||row.orders<0||row.orders%1)return say('Pedidos debe ser un número entero, 0 o más.',true);
    if(AMOUNTS.some(function(k){return !isFinite(row[k])||row[k]<0||!twoDec(row[k])}))return say('Revisa los importes: no pueden estar vacíos ni ser negativos, y llevan como mucho 2 decimales.',true);
    var cur=row.currency,key=MANUAL.edit,span=manualSpan({day_from:row.day_from,day:row.day_to});
    var ok=window.confirm((key?'¿Guardar los cambios?':'¿Guardar esta entrada?')+'\n\n'+row.store+' · '+row.program+' · '+span+' (cuenta el '+dayTxt(row.day_to)+')\n'+
      'Pedidos: '+row.orders+' · Ventas (importe vendido): '+curAmt(c2(row.sales_amount),cur)+'\n'+
      'Comisión pendiente '+curAmt(c2(row.commission_pending),cur)+' / aprobada '+curAmt(c2(row.commission_approved),cur)+' / revertida '+curAmt(c2(row.commission_reversed),cur)+
      (row.note?'\nNota: '+row.note:''));
    if(!ok)return say('No se ha enviado nada.');
    btn.disabled=true;say('Guardando…');
    (key?window.kfAffiliates.updateManual(key,row):window.kfAffiliates.manual(row))
      .then(function(){reload(key?'Cambios guardados.':'Guardado.')},function(e){fail(e,'guardado')})
      .then(function(){btn.disabled=false});
  });
  function del(r){
    if(!window.confirm('¿Borrar esta entrada a mano?\n\n'+r.store+' · '+r.program+' · '+manualSpan(r)+'\nNo se puede deshacer.'))return;
    say('Borrando…');
    window.kfAffiliates.deleteManual({day:r.day,store:r.store,program:r.program})
      .then(function(){reload('Borrada.')},function(e){fail(e,'borrado')});
  }
  window.kfRenderManual=function(rows,label,failed){
    document.getElementById('afManualSub').textContent='Entradas a mano · '+label;
    list.innerHTML='';
    var m=(rows||[]).filter(function(r){return r.source==='manual'});
    MANUAL.rows=m;
    if(!m.length){var li=document.createElement('li');li.className='note';li.textContent=failed?'No se pudieron cargar.':'Ninguna en este periodo.';list.appendChild(li);return}
    m.forEach(function(r){
      var li=document.createElement('li'),t=document.createElement('span'),cur=r.currency;
      t.textContent=r.store+' · '+r.program+' · '+manualSpan(r)+' · '+plural(Number(r.orders)||0,'pedido','pedidos')+
        ' · ventas '+curAmt(c2(r.sales_amount),cur)+' · comisión '+curAmt(c2(r.commission_pending)+c2(r.commission_approved),cur)+(r.note?' · '+r.note:'');
      var ed=document.createElement('button');ed.type='button';ed.className='go';ed.textContent='Editar';ed.addEventListener('click',function(){setEdit(r)});
      var dl=document.createElement('button');dl.type='button';dl.className='go del';dl.textContent='Borrar';dl.addEventListener('click',function(){del(r)});
      li.appendChild(t);li.appendChild(ed);li.appendChild(dl);list.appendChild(li);
    });
  };
})();

/* ---------- catálogo (de /admin/catalog-stats) ----------
   Rellena data-count / data-w y deja que la animación del prototipo (kfStart)
   cuente y llene las barras; si el panel ya está abierto, la lanza aquí. */
function pctTxt(v){return v.toFixed(1).replace('.',',')+' %'}
window.kfRenderCatalog=function(s){
  if(!s)return;
  var nodes=[];
  [['catStores',s.stores],['catProducts',s.products]].forEach(function(a){
    var n=document.getElementById(a[0]);
    if(typeof a[1]!=='number')return;
    n.dataset.count=a[1];n.classList.remove('empty');n.textContent=fmt(0);nodes.push(n);
  });
  var meters=[];
  document.querySelectorAll('.meter[data-k]').forEach(function(m){
    var v=s.pct?s.pct[m.dataset.k]:null;
    if(typeof v!=='number')return;
    var i=m.querySelector('i');i.dataset.w=v;m.querySelector('b').textContent=pctTxt(v);meters.push(i);
  });
  if(!started)return;
  nodes.forEach(function(n,i){setTimeout(function(){countUp(n)},300+i*60)});
  meters.forEach(function(i){i.style.width=i.dataset.w+'%'});
};

/* ---------- tareas de Todoist (de /admin/todoist/tasks, ver auth.js) ----------
   Orden: primero las "en curso", luego por fecha; sin fecha, al final. El
   círculo cierra la tarea en Todoist; la fila solo se quita cuando el Worker
   responde ok, y el aviso de abajo permite deshacer durante 8 segundos. Todo
   el texto que viene de Todoist se pinta con textContent, nunca como HTML. */
var taskList=document.getElementById('taskList'),toast=document.getElementById('toast'),
    toastMsg=document.getElementById('toastMsg'),toastUndo=document.getElementById('toastUndo');
var pendingClose={},tasksLoading=false,tasksAgain=false,toastTimer=null,undoTask=null;
var CLOSE_ERR={409:'Esta tarea tiene subtareas; ciérrala en Todoist',403:'No se pudo cerrar esta tarea',404:'No se pudo cerrar esta tarea',502:'Todoist no responde, inténtalo de nuevo'};

function taskRow(cls,text){
  var li=document.createElement('li');li.className=cls;
  var c=document.createElement('span');c.className='chk';c.setAttribute('aria-hidden','true');
  var t=document.createElement('span');t.className='tx';t.textContent=text;
  li.appendChild(c);li.appendChild(t);return li;
}
function tasksMessage(text,withRetry){
  taskList.innerHTML='';
  var p=document.createElement('p');p.className='boardmsg';
  var t=document.createElement('span');t.textContent=text;p.appendChild(t);
  if(withRetry){
    var b=document.createElement('button');b.type='button';b.className='go retry';b.textContent='Reintentar';
    b.addEventListener('click',function(){tasksMessage('Cargando…');window.kfTasksLoad()});
    p.appendChild(b);
  }
  taskList.appendChild(p);
}
function dueKey(d){return d?d.slice(0,10):'9999-99-99'}
function dueTxt(d){
  var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');if(!m)return '';
  var txt=(+m[3])+' '+MES[+m[2]-1];
  return +m[1]===new Date().getFullYear()?txt:txt+' '+m[1];
}
function tag(text,cls){var e=document.createElement('em');e.className='tg'+(cls?' '+cls:'');e.textContent=text;return e}

/* Columnas del tablero = secciones de Todoist (mismo orden que en Todoist).
   Lo que esté en «Sin sección», «Hecho recientemente» o «Errores automáticos»
   no se muestra aquí. */
var BOARD=[
  {id:'6hFCJrPRCm426R65',name:'Urgente',cls:'urg'},
  {id:'6hFCJrJpfXHpg7j5',name:'En curso',cls:'prog'},
  {id:'6hFCJrQ7P8458R2X',name:'Pendiente',cls:''},
  {id:'6hXhwCqhGH288fRX',name:'añadir o quitar tienda (web o ebay)',cls:''}
];
function todayKey(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function emptyCol(){var p=document.createElement('p');p.className='bempty';p.textContent='Sin tareas';return p}
function syncCol(col){
  if(!col)return;
  var n=col.querySelectorAll('li[data-id]').length,em=col.querySelector('.bempty');
  col.querySelector('.bn').textContent=n;
  if(!n&&!em)col.appendChild(emptyCol());
  else if(n&&em)em.parentNode.removeChild(em);
}
function renderTasks(tasks){
  var today=todayKey();
  taskList.innerHTML='';
  BOARD.forEach(function(c){
    var mine=tasks.filter(function(t){return t.section_id===c.id}).sort(function(a,b){
      var da=dueKey(a.due),db=dueKey(b.due);return da<db?-1:da>db?1:0;
    });
    var col=document.createElement('section');col.className='bcol';
    var h=document.createElement('header');h.className='bh';
    var nm=document.createElement('b');nm.textContent=c.name;
    var cnt=document.createElement('span');cnt.className='bn';cnt.textContent=mine.length;
    h.appendChild(nm);h.appendChild(cnt);col.appendChild(h);
    var ul=document.createElement('ul');ul.className='tasks';
    mine.forEach(function(t){
      var li=document.createElement('li');li.className=c.cls;li.dataset.id=t.id;
      var b=document.createElement('button');b.type='button';b.className='chk';
      b.setAttribute('aria-label','Cerrar tarea: '+t.content);
      b.disabled=!!pendingClose[t.id];
      b.addEventListener('click',function(){closeTask(t)});
      var tx=document.createElement('span');tx.className='tx';tx.textContent=t.content;
      var tg=document.createElement('span');tg.className='tgs';
      if(t.due)tg.appendChild(tag(dueTxt(t.due),dueKey(t.due)<today?'ov':''));
      (t.labels||[]).forEach(function(l){tg.appendChild(tag(l))});
      li.appendChild(b);li.appendChild(tx);if(tg.children.length)li.appendChild(tg);
      ul.appendChild(li);
    });
    if(mine.length)col.appendChild(ul);else{col.appendChild(ul);col.appendChild(emptyCol());ul.hidden=true}
    taskList.appendChild(col);
  });
}

/* Una carga a la vez; si se pide otra mientras tanto, se repite al acabar. */
window.kfTasksLoad=function(){
  if(!window.kfTodoist)return;
  if(tasksLoading){tasksAgain=true;return}
  tasksLoading=true;
  window.kfTodoist.list()
    .then(function(d){renderTasks((d&&d.tasks)||[])})
    .catch(function(e){console.warn('[panel] /admin/todoist/tasks:',e.message);tasksMessage('Sin datos todavía',true)})
    .then(function(){tasksLoading=false;if(tasksAgain){tasksAgain=false;window.kfTasksLoad()}});
};

function showToast(text,task){
  clearTimeout(toastTimer);
  toastMsg.textContent=text;undoTask=task||null;toastUndo.hidden=!task;
  toast.classList.add('show');
  toastTimer=setTimeout(function(){toast.classList.remove('show');undoTask=null},task?8000:5000);
}
/* La lista puede repintarse mientras la petición está en curso (al volver
   a la pestaña), así que la fila se busca por id al llegar la respuesta. */
function rowOf(id){
  var rows=taskList.querySelectorAll('li[data-id]');
  for(var i=0;i<rows.length;i++)if(rows[i].dataset.id===String(id))return rows[i];
  return null;
}
function setBusy(id,busy){
  var li=rowOf(id),b=li&&li.querySelector('button.chk');if(b)b.disabled=busy;
}
function closeTask(t){
  if(pendingClose[t.id])return;
  pendingClose[t.id]=true;setBusy(t.id,true);
  window.kfTodoist.close(t.id)
    .then(function(){
      var li=rowOf(t.id);
      delete pendingClose[t.id];
      if(li)li.classList.add('done');
      var col=li&&li.closest?li.closest('.bcol'):null;
      setTimeout(function(){if(li&&li.parentNode)li.parentNode.removeChild(li);syncCol(col)},350);
      showToast('Cerrada: '+t.content,t);
    })
    .catch(function(e){
      console.warn('[panel] cerrar tarea:',e.message);
      delete pendingClose[t.id];setBusy(t.id,false);
      showToast(CLOSE_ERR[e.status]||'No se pudo cerrar esta tarea');
    });
}
toastUndo.addEventListener('click',function(){
  var t=undoTask;if(!t)return;
  undoTask=null;toastUndo.hidden=true;clearTimeout(toastTimer);toastMsg.textContent='Reabriendo…';
  window.kfTodoist.reopen(t.id)
    .then(function(){toast.classList.remove('show');window.kfTasksLoad()})
    .catch(function(e){
      console.warn('[panel] reabrir tarea:',e.message);
      showToast(e.status===502?'Todoist no responde, inténtalo de nuevo':'No se pudo deshacer; reábrela en Todoist');
    });
});

/* ---------- entrada de datos (llamada desde auth.js) ----------
   rolling: snapshots 'rolling30d'; monthly: snapshots 'month' (ambos de /analytics). */
window.kfRender=function(rolling,monthly){
  rolling=(rolling||[]).slice().sort(function(a,b){return a.period_key<b.period_key?-1:1});
  monthly=(monthly||[]).slice().sort(function(a,b){return a.period_key<b.period_key?-1:1});
  DATA.last30=rolling.length?rolling[rolling.length-1]:null;
  var yr=new Date().getFullYear();
  DATA.year=monthly.filter(function(m){return /^\d{4}-\d{2}$/.test(m.period_key)&&+m.period_key.slice(0,4)===yr&&m.users_active!=null})
    .map(function(m){return {y:yr,m:+m.period_key.slice(5,7)-1,v:m.users_active}});
  DATA.monthsU={};
  monthly.forEach(function(m){if(/^\d{4}-\d{2}$/.test(m.period_key)&&m.users_active!=null)DATA.monthsU[m.period_key]={active:m.users_active,new:m.users_new}});
  DATA.loaded=true;
  fillUserMonths();paintMonthBox();
  draw(cur);
  renderAffiliates(DATA.last30);
};
})();

/* Redes (Notificaciones): siempre 2 filas; nº de columnas = apps / 2 (2 apps -> 1, 4 -> 2, 10 -> 5) */
(function(){var a=document.querySelector('.apps');if(a)a.style.setProperty('--cols',Math.max(1,Math.ceil(a.children.length/2)))})();
