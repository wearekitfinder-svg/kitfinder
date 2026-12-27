/* Picks photos that show the FRONT of a shirt, for /whats-my-shirt-worth.
   The listings do not say which side a photo shows, so only cases we can tell apart are used:
   1. Classic Football Shirts: the file name ends in a number. "-99" is the photo with the
      measurements (never used). On a plain shirt "-1" is the front and "-2" the back; on a shirt
      with name and number ("Raul #7" in the title) it is the other way round.
   2. Any other shop, when nothing in the title hints at a player: its first photo.
   3. Shirts with a player, in shops that always show the back first and the front second.
   Everything else is left out: better no photo than the back of a shirt.
   Checked by eye on 27 Dec 2026. Tests: tests/shirt-photo.test.js */
(function (root) {
  var CFS = 'Classic Football Shirts';
  // These shops show the back first on player shirts, then the full front.
  var BACK_FIRST = ['Casual Football Shirts', 'Showboat', 'Vista Football Shop', 'Football Legends Kits',
    'Vintage Historic Sports', 'TopBinz Football Shirts', 'Nostalgic Football Shirts', 'Football Curated', 'Pure Football Shirts',
    'One More Time Shop', 'Retroriginal Football'];
  // VintageSportsFashion blocks its photos on other sites.
  var NO_PHOTOS = ['VintageSportsFashion'];
  var NOT_PLAIN = /\b(boys?|girls?|kids?|youth|juniors?|infants?|years?|yrs|enfant|femme|wom[ae]n'?s?|ladies|full kit|shorts?|match[\s-]?(worn|issued?)|player[\s-]?issue|signed|framed|remake|reissue|retro|training|jacket|polo|name ?set|patch(es)?|bundle)\b(?!\s*sleeve)/i;
  var NUMBER = /#\s?\w|\bn(?:r|o)?\s?[°º.]\s?\d/i;
  // Words that say nothing about a player. Anything left over in a title may be a surname.
  var KNOWN = new Set(('shirt shirts jersey jerseys kit kits top tee trikot trikots maglia maglie maillot camiseta camisa camisola camisetas koszulka tricou drakt ' +
    'soccer football futbol futebol calcio fussball fussballtrikot foot home away third fourth local visitante primera segunda tercera domicile exterieur ext casa trasferta heim auswarts uit thuis ' +
    'heimtrikot auswartstrikot thuisshirt uitshirt goalkeeper gk alternativa ausweich short long sleeve sleeves sleeved ls ss l s manga larga corta manches longues courtes longue courte langarm ' +
    'nike adidas puma umbro kappa reebok lotto macron joma hummel diadora warrior castore errea admiral balance new le coq sportif kelme topper penalty olympikus mizuno asics pony jako erima uhlsport fila champion ' +
    'under armour vfb robey legea patrick garcis rbk ellesse score draw bukta ' +
    'size taille talla taglia grosse gr maat mens men man adult adults homme uomo herren hombre unisex senior xs s m l xl xxl xxxl xxxxl 2xl 3xl 4xl small medium large extra x ' +
    'vintage original originals official officielle ufficiale authentic auth genuine classic rare rar og bnwt bnwot bnib nwt nwot tags with without tag brand mint used very good excellent great perfect condition cond near fair ' +
    'new deadstock season saison temporada stagione world cup coupe du monde mundial euro copa league liga premier champions ucl uefa europa fa serie a la ligue bundesliga eredivisie ' +
    'national team club fc cf ac as sc the of and in for from by de da do di e y et und mit con avec no number size: centenary anniversary edition version versione official climacool climalite dri fit drifit dry total 90 ' +
    'red blue white black yellow green navy rouge bleu blanc noir jaune rosso nero azul blanca blanco rojo rot blau weiss gelb claret sky gold grey orange purple ' +
    'italia brasile brasil brazilie france francia frankreich espana spain spanien germany deutschland holland nederland argentina england inghilterra selecao seleccion nazionale nationalmannschaft equipe ' +
    'pilkarska pilki noznej titular tam tamanho gg xg xgg g p w kein flock neu neuf nuovo nuova basic store stock gebraucht sondico finta hf true premium sku ' +
    'kombat mitre masita marathon drittes talle sizes 3g pl pink brown silver maroon equipacion tenue rusia russie h a xx ' +
    'made england uk italy portugal sponsor sponsorless jvc o2 fly emirates sega dreamcast pirelli unicef sharp vodafone aig aon parmalat opel bwin siemens mobile teka carlsberg sony minidisc samsung autoglass abn amro aegon').split(' '));

  function plain(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/ß/g, 'ss'); }
  function imageNumber(url) { var m = /-(\d+)(?:_[a-z0-9]+)*\.\w+(?:\?.*)?$/i.exec(url || ''); return m ? m[1] : ''; }

  // Words of the title that are not the team, the season, a size, a brand or a usual shop word.
  function leftover(title, teamWords) {
    return plain(title)
      .replace(/\b(19|20)?\d{2}\s?[-\/–]\s?(19|20)?\d{2}\b/g, ' ')              // 98/99, 1998-99
      .replace(/\b(19|20)\d{2}\b/g, ' ')                                       // 2002
      .replace(/\b\d{1,2}(\.\d)?\s?\/\s?10\b/g, ' ')                             // 8/10
      .replace(/\b\d{2,3}\s?(cm|-)\s?(\d{2,3}\s?(cm)?)?/g, ' ')                 // 176cm, 38-40
      .split(/[^a-z0-9]+/)
      .filter(function (w) { return w && !KNOWN.has(w) && !teamWords.has(w) && !/^\d?x*[sml]$/.test(w) && !/^[a-z]*\d{4,}[a-z]*$/.test(w); });
  }

  /* products: the /shirt-check list. teamNames: the team's name and aliases.
     Returns [{image, store, url}], best first. */
  function frontPhotos(products, year, version, teamNames) {
    var teamWords = new Set();
    teamNames.forEach(function (n) { plain(n).split(/[^a-z0-9]+/).forEach(function (w) { teamWords.add(w); }); });
    var out = [];
    products.forEach(function (p, i) {
      if (!p.image || String(p.season || '').trim().slice(0, 4) !== String(year) || p.version !== version) return;
      if (NOT_PLAIN.test(p.name.replace(/(boca|argentinos|chacarita) juniors|young boys|junior (de )?barranquilla/gi, '')) || NO_PHOTOS.indexOf(p.store) !== -1) return;
      if ((p.sizes || []).some(function (s) { return /^(kids|woman)$/i.test(s); })) return;
      var all = [p.image].concat((p.images || []).filter(function (u) { return u && u !== p.image; }));
      var player = NUMBER.test(p.name), image = null, rank;
      if (p.store === CFS) {
        if (/(shirt|jersey) #\s?\d/i.test(p.name)) return;   // number but no name: the order varies
        rank = player ? 1 : 0;
        image = all.filter(function (u) { return imageNumber(u) === (player ? '2' : '1'); })[0] ||
          all.filter(function (u) { return /[-_]front[-_.]/i.test(u); })[0];
        // Old listings have no number in the file name: a single photo is always the front.
        if (!image && all.length === 1 && !imageNumber(all[0])) { image = all[0]; rank = 1; }
      } else if (!player && !leftover(p.name, teamWords).length) {
        // Titles that say "shirt" first: a few shops list shorts without saying so.
        rank = (/shirt|jersey|trikot|maglia|camis|maillot|koszulka/i.test(p.name) ? 2 : 4) + (/(^|\.)ebay\./.test(p.url) ? 1 : 0);
        image = p.image;
      } else if (player && BACK_FIRST.indexOf(p.store) !== -1) {
        rank = 6;
        image = (p.images || [])[1];
      }
      // Ties: closest to the middle price, because the cheapest listing is often the odd one.
      if (image) out.push({ image: image, store: p.store, url: p.url, k: rank * 1000 + Math.abs(i - products.length / 2) });
    });
    return out.sort(function (a, b) { return a.k - b.k; }).slice(0, 8);
  }

  root.kfFrontPhotos = frontPhotos;
  if (typeof module !== 'undefined') module.exports = { frontPhotos: frontPhotos, leftover: leftover, plain: plain };
})(typeof window !== 'undefined' ? window : globalThis);
