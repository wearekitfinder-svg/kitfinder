/* Kit Finder — socios: UNA sola lista para toda la web (una linea por socio).
   La leen:
   - app.js: las tiendas con "ranking": true son las socias de «Más relevantes»
     (salen arriba, alternando entre ellas). "store" = nombre de la tienda en minusculas,
     tal cual llega del buscador.
   - scripts/gen_partners.py: los que tienen "page": true salen en /partners/
     (con "url" y "desc"; la frase se traduce con la clave i18n partner_<slug>_desc).
   - "first_for" (caso especial, opcional): si la busqueda contiene alguna de estas palabras,
     esa tienda abre cada vuelta de la rotacion de socios (ella, otra socia, otra..., ella...),
     alternada con las demas, nunca en bloque.
     Para desactivarlo basta con borrar el campo.
   El contenido entre los corchetes es JSON (lo lee Python): comillas dobles y sin coma final.
   Al cambiar este fichero: subir ?v= en index.html y pasar python scripts/gen_partners.py. */
var KF_PARTNERS = [
  {"slug": "massilia", "name": "Massilia Shirt Club", "store": "massilia shirt club", "ranking": true, "page": true, "url": "https://massiliashirtclub.fr", "desc": "Authentic Olympique de Marseille shirts, from the 2000s to today. New drops every Sunday.", "first_for": ["marseille", "marsella", "om", "olympique marseille"]},
  {"slug": "thosedays", "name": "Those Days", "store": "those days", "ranking": true, "page": true, "url": "https://thosedays.com/?ref=kitfinder", "desc": "Marketplace for pre-loved football shirts from 100+ sellers."},
  {"slug": "kitcomps", "name": "KitComps", "page": true, "url": "https://kitcomps.com", "desc": "Recorded sold prices for football shirts. Check what a shirt is really worth."},
  {"slug": "footballfinery", "name": "Football Finery", "store": "football finery", "ranking": true},
  {"slug": "cfs", "name": "Classic Football Shirts", "store": "classic football shirts", "ranking": true},
  {"slug": "kitplug", "name": "Kit Plug", "store": "kit plug", "ranking": true},
  {"slug": "retrotrojer", "name": "Retrotrøjer", "store": "retrotrøjer", "ranking": true},
  {"slug": "thekitman", "name": "The Kitman", "store": "the kitman", "ranking": true},
  {"slug": "footysweats", "name": "Footy Sweats", "store": "footy sweats", "ranking": true},
  {"slug": "legendarycheetah", "name": "Legendary Cheetah", "store": "legendary cheetah", "ranking": true},
  {"slug": "42finds", "name": "42 Finds", "store": "42 finds", "ranking": true}
];
