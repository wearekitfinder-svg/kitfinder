(function(){var s=document.getElementById("holyGrails");if(!s)return;
var p=document.createElement("div");p.className="hgo-pick";
function set(n){s.dataset.t=n;[].forEach.call(p.querySelectorAll("[data-n]"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.n===n))});
 // la opcion 5 lleva la temporada en la misma fila que la talla y la tienda
 document.querySelectorAll("#hgStage .hg-card-body").forEach(function(b){var e=b.querySelector(".hg-card-season"),m=b.querySelector(".hg-card-meta");if(n===5)m.insertBefore(e,m.firstChild);else b.insertBefore(e,b.querySelector(".hg-card-price"))})}
for(let i=1;i<6;i++){var b=document.createElement("button");b.type="button";b.dataset.n=i;b.textContent=i;b.setAttribute("aria-label","Option "+i);b.onclick=function(){set(i)};p.appendChild(b)}
if(window.hg3dToggle){let d=document.createElement("button");d.type="button";d.className="hgo-3d";d.textContent="3D";d.setAttribute("aria-pressed","true");d.onclick=function(){d.setAttribute("aria-pressed",String(hg3dToggle()))};p.appendChild(d)}
s.appendChild(p);set(+(new URLSearchParams(location.search).get("text"))||1);
if(/text=/.test(location.search))addEventListener("load",function(){setTimeout(function(){s.scrollIntoView({block:"center"})},700)})})();
