(function(){var s=document.getElementById("holyGrails");if(!s)return;
var p=document.createElement("div");p.className="hgo-pick";
function set(n){s.dataset.t=n;[].forEach.call(p.children,function(b,i){b.setAttribute("aria-pressed",String(i+1===n))})}
for(let i=1;i<6;i++){var b=document.createElement("button");b.type="button";b.textContent=i;b.setAttribute("aria-label","Option "+i);b.onclick=function(){set(i)};p.appendChild(b)}
s.appendChild(p);set(+(new URLSearchParams(location.search).get("text"))||1);
if(/text=/.test(location.search))addEventListener("load",function(){setTimeout(function(){s.scrollIntoView({block:"center"})},700)})})();
