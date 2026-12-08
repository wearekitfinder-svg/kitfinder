// card-carousel.js: carrusel de fotos de las tarjetas (flechas, primer toque en movil y swipe).
// Compartido por la portada/resultados (index.html + app.js) y Advanced Search (/shirt-checker).
// Marcado esperado: <div class="card-carousel" data-imgs='[...]' data-img-idx="0"><img class="card-carousel-img">
// <button class="card-arr card-arr-l" onclick="cardImgNav(event,this,-1)"> ... card-arr-r ... 1)</div>
function cardImgNav(a,e,n){a.preventDefault(),a.stopPropagation();var r=e.parentElement;if(r){var t;try{t=JSON.parse(r.getAttribute("data-imgs"))}catch(a){return}if(t&&!(t.length<2)){var o=parseInt(r.getAttribute("data-img-idx")||"0");var maxTries=t.length;var tried=0;function tryNext(){o=((o+n)%t.length+t.length)%t.length;tried++;if(tried>maxTries)return;r.setAttribute("data-img-idx",o);var i=r.querySelector(".card-carousel-img");if(i){var testImg=new Image();testImg.onload=function(){i.src=t[o];};testImg.onerror=function(){if(tried<maxTries)tryNext();};testImg.src=t[o];};}tryNext();}}}

// Mostrar flechas al primer toque en móvil
document.addEventListener('touchstart', function(e){
  var carousel = e.target.closest('.card-carousel[data-imgs]');
  if(carousel){
    // Si ya está touched, no hacer nada (las flechas ya visibles)
    if(carousel.classList.contains('touched')) return;
    // Primer toque: mostrar flechas, no navegar (sin bloquear scroll del menu)
    var inDrawer=e.target.closest('.mob-drawer');
    if(!inDrawer)e.preventDefault();
    carousel.classList.add('touched');
    // Quitar touched de otros carousels
    document.querySelectorAll('.card-carousel.touched').forEach(function(c){
      if(c!==carousel) c.classList.remove('touched');
    });
  } else {
    // Toque fuera: ocultar todas las flechas
    document.querySelectorAll('.card-carousel.touched').forEach(function(c){
      c.classList.remove('touched');
    });
  }
}, {passive: false});
// Swipe tactil en el carrusel de la tarjeta (2026-09-25): deslizar en horizontal pasa de foto (reutiliza cardImgNav,
// que ya salta las imagenes rotas). Solo si el gesto es claramente horizontal (>40px y >1,5x el desplazamiento vertical),
// para no interferir con el scroll de la pagina.
(function(){
  var sx=null,sy=null,sc=null;
  document.addEventListener('touchstart',function(e){
    var c=e.target.closest&&e.target.closest('.card-carousel[data-imgs]');
    if(c&&e.touches.length===1){sc=c;sx=e.touches[0].clientX;sy=e.touches[0].clientY;}else{sc=null;sx=null;}
  },{passive:true});
  document.addEventListener('touchend',function(e){
    if(!sc||sx===null)return;
    var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy,c=sc;
    sc=null;sx=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>1.5*Math.abs(dy)){
      var b=c.querySelector('.card-arr');
      if(b){cardImgNav({preventDefault:function(){},stopPropagation:function(){}},b,dx<0?1:-1);}
      c.classList.add('touched');
    }
  },{passive:true});
})();
