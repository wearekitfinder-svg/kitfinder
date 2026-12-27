/* Kit Finder - /whats-my-shirt-worth
   Price: the Worker's /price-check, typical ASKING price of one shirt
   (kitfinder-search/src/price_check.ts: at least 12 listings from 3 shops, or
   no number). Photo: one of the same shirts from /shirt-check.
   Currency: getDisplayRate() and currentCountry come from /currency.js. */
(function () {
  var API = 'https://kitfinder-search.wearekitfinder.workers.dev';
  var TYPES = { Local: 'home', Visitante: 'away', Tercera: 'third', Cuarta: 'fourth', Portero: 'goalkeeper' };
  // Not a fair picture of the shirt: kids' cuts, special shirts, kits with shorts.
  var NOT_PLAIN = /\b(boys?|girls?|kids?|youth|juniors?|infants?|years?|yrs|enfant|femme|wom[ae]n'?s?|ladies|full kit|shorts?|match[\s-]?(worn|issued?)|player[\s-]?issue|signed|framed|remake|reissue|retro|training|jacket|polo)\b(?!\s*sleeve)/i;
  // This shop blocks its photos on other sites.
  var NO_PHOTOS = ['VintageSportsFashion'];
  var $ = function (id) { return document.getElementById(id); };
  var teams = null, team = null, season = 0, type = '', decade = 0;
  var options = [], active = -1, lastRequest = 0;
  var CHEVRON = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

  function money(eur) {
    return currentCountry.symbol + Math.round(eur * getDisplayRate(currentCountry.currency)).toLocaleString('en-US');
  }
  function track(name, params) { if (typeof window.kfTrack === 'function') window.kfTrack(name, params); }
  function plain(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function getJson(path) {
    return fetch(API + path).then(function (r) { if (!r.ok) throw new Error(path); return r.json(); });
  }
  // Clubs play in "2014/2015", as in Advanced Search; national teams are known by one year ("2014").
  function seasonName(y) { return team && team.national ? String(y) : y + '/' + (y + 1); }

  // ---- drop-downs (season and type); one open at a time
  var menus = [['swSeason', 'swSeasonPanel'], ['swType', 'swTypePanel']];
  function toggle(btn, open) {
    menus.forEach(function (m) {
      var on = m[0] === btn && open;
      $(m[1]).hidden = !on;
      $(m[0]).setAttribute('aria-expanded', String(on));
    });
  }
  menus.forEach(function (m) {
    $(m[0]).addEventListener('click', function () { toggle(m[0], $(m[1]).hidden); });
    $(m[1]).addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggle(m[0], false); $(m[0]).focus(); } });
  });
  // pointerdown, not click: picking a decade redraws the list under the pointer
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.sw-field')) toggle('', false); });

  function button(text, pick) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.addEventListener('click', pick);
    return b;
  }
  // Same picker as Advanced Search: decades on the left, that decade's seasons on the right.
  var now = new Date(), lastYear = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  function drawSeasons() {
    var d, y, left = $('swDecades'), right = $('swYears');
    left.textContent = ''; right.textContent = '';
    for (d = Math.floor(lastYear / 10) * 10; d >= 1970; d -= 10) {
      (function (d) {
        var b = button(d + 's', function () { decade = decade === d ? 0 : d; drawSeasons(); $('swDecades').querySelector('[data-d="' + d + '"]').focus(); });
        b.dataset.d = d; b.setAttribute('aria-expanded', String(d === decade)); b.insertAdjacentHTML('beforeend', CHEVRON);
        left.appendChild(b);
      })(d);
    }
    right.hidden = !decade;
    $('swSeasonPanel').classList.toggle('wide', !!decade);
    for (y = Math.min(decade + 9, lastYear); decade && y >= decade; y--) {
      (function (y) {
        var b = button(seasonName(y), function () { season = season === y ? 0 : y; changed(); toggle('swSeason', false); $('swSeason').focus(); });
        b.setAttribute('aria-pressed', String(y === season));
        right.appendChild(b);
      })(y);
    }
    $('swSeasonText').textContent = season ? seasonName(season) : 'Any season';
  }
  function drawTypes() {
    [].forEach.call($('swTypePanel').children, function (b) {
      var on = b.dataset.value === type;
      b.setAttribute('aria-pressed', String(on));
      if (on) $('swTypeText').textContent = b.textContent;
    });
  }
  [].forEach.call($('swTypePanel').children, function (b) {
    b.addEventListener('click', function () { type = b.dataset.value; changed(); toggle('swType', false); $('swType').focus(); });
  });

  // ---- after any change: redraw, show the X of the filled fields, start loading
  function changed() {
    // A change while a price is loading cancels it, so it can't show under the wrong name.
    if ($('swBtn').disabled) { lastRequest++; idle(); }
    drawSeasons(); drawTypes();
    $('swTeamX').hidden = !$('swTeam').value;
    $('swLeague').textContent = team ? team.league : '';
    $('swSeasonX').hidden = !season;
    $('swTypeX').hidden = !type;
    if (team && season) lookUp();
  }
  function clearTeam() { team = null; $('swTeam').value = ''; closeList(); }
  $('swTeamX').addEventListener('click', function () { clearTeam(); changed(); $('swTeam').focus(); });
  $('swSeasonX').addEventListener('click', function () { season = decade = 0; toggle('', false); changed(); $('swSeason').focus(); });
  $('swTypeX').addEventListener('click', function () { type = ''; toggle('', false); changed(); $('swType').focus(); });
  $('swClear').addEventListener('click', function () {
    lastRequest++;
    clearTeam(); season = decade = 0; type = ''; toggle('', false); changed(); idle();
    $('swResult').hidden = true;
    $('swTeam').focus();
  });

  // ---- team picker (same /teams list as Advanced Search), with the league next to each club
  var leagueOf = {};
  Object.keys(window.KF_TEAM_LEAGUES || {}).forEach(function (l) {
    KF_TEAM_LEAGUES[l].split(' ').forEach(function (id) { leagueOf[id] = l; });
  });
  function loadTeams() {
    if (!teams) {
      teams = getJson('/teams').then(function (d) {
        return d.teams.map(function (t) {
          return { id: t.id, name: t.name, national: t.type === 'seleccion', league: t.type === 'seleccion' ? 'National team' : leagueOf[t.id] || '', find: [t.name].concat(t.aliases || []).map(plain) };
        });
      });
      teams.catch(function () { teams = null; });
    }
    return teams;
  }
  function closeList() { $('swList').hidden = true; $('swTeam').setAttribute('aria-expanded', 'false'); $('swTeam').removeAttribute('aria-activedescendant'); active = -1; }
  function rank(t, q) {
    var best = 9;
    t.find.forEach(function (n) { best = Math.min(best, n === q ? 0 : n.indexOf(q) === 0 ? 1 : n.indexOf(' ' + q) !== -1 ? 2 : n.indexOf(q) !== -1 ? 3 : 9); });
    return best;
  }
  function showList() {
    var q = plain($('swTeam').value.trim());
    if (q.length < 2) return closeList();
    loadTeams().then(function (all) {
      if (team || plain($('swTeam').value.trim()) !== q) return;
      options = all.map(function (t) { return { t: t, r: rank(t, q) }; }).filter(function (x) { return x.r < 9; })
        .sort(function (a, b) { return a.r - b.r || a.t.name.localeCompare(b.t.name); }).slice(0, 8).map(function (x) { return x.t; });
      var list = $('swList');
      list.textContent = '';
      options.forEach(function (t, i) {
        var li = document.createElement('li');
        li.id = 'swOpt' + i; li.setAttribute('role', 'option'); li.textContent = t.name + ' ';
        var tag = document.createElement('span'); tag.textContent = t.league; li.appendChild(tag);
        li.addEventListener('mousedown', function (e) { e.preventDefault(); pick(t); });
        list.appendChild(li);
      });
      if (!options.length) { var none = document.createElement('li'); none.className = 'none'; none.textContent = 'No teams found'; list.appendChild(none); }
      list.hidden = false; active = -1;
      $('swTeam').setAttribute('aria-expanded', 'true');
    }, function () { say('We could not load the teams. Check your connection and try again.'); });
  }
  function pick(t) { team = t; $('swTeam').value = t.name; closeList(); changed(); }
  $('swTeam').addEventListener('focus', function () { toggle('', false); loadTeams(); });
  $('swTeam').addEventListener('input', function () { team = null; changed(); showList(); });
  $('swTeam').addEventListener('blur', closeList);
  $('swTeam').addEventListener('keydown', function (e) {
    if ($('swList').hidden || !options.length) return;
    if (e.key === 'Escape') return closeList();
    if (e.key === 'Enter') { e.preventDefault(); return pick(options[Math.max(active, 0)]); }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    [].forEach.call($('swList').children, function (li, i) { li.setAttribute('aria-selected', i === active); });
    $('swTeam').setAttribute('aria-activedescendant', 'swOpt' + active);
  });

  // ---- photo: a plain adult shirt of that team, season and type
  function photoCandidates(products, year, version) {
    var fits = products.filter(function (p) {
      return p.image && String(p.season || '').trim().slice(0, 4) === String(year) && p.version === version &&
        !NOT_PLAIN.test(p.name) && NO_PHOTOS.indexOf(p.store) === -1 &&
        !(p.sizes || []).some(function (s) { return /^(kids|woman)$/i.test(s); });
    });
    // Clearest photo first: Classic Football Shirts shoots every shirt flat on white; then titles
    // that say "shirt" (a few shops list shorts without saying so); no name and number on the back
    // if possible. Ties: closest to the middle price, because the cheapest listing is often the odd one.
    var score = function (p) {
      return (/#\s?\d|\bn[°º]\s?\d/i.test(p.name) ? 1 : 0) + (p.store === 'Classic Football Shirts' ? 0 :
        /shirt|jersey|trikot|maglia|camis|maillot|koszulka/i.test(p.name) ? 2 : 4) + (/(^|\.)ebay\./.test(p.url) ? 1 : 0);
    };
    return fits.map(function (p, i) { return { p: p, k: score(p) * 1000 + Math.abs(i - fits.length / 2) }; })
      .sort(function (a, b) { return a.k - b.k; }).slice(0, 8).map(function (x) { return x.p; });
  }
  // Resolves with the first photo that loads, or null. A slow or broken one does not
  // hold up the rest: the next candidate starts on error or after 900 ms.
  function firstPhoto(list) {
    return new Promise(function (done) {
      var next = 0, failed = 0, timer;
      function start() {
        clearTimeout(timer);
        if (next >= list.length) return;
        var p = list[next++], img = new Image();
        img.referrerPolicy = 'no-referrer-when-downgrade';
        img.onload = function () { clearTimeout(timer); done(p); };
        img.onerror = function () { if (++failed === list.length) done(null); else start(); };
        img.src = p.image;
        timer = setTimeout(start, 900);
      }
      if (!list.length) done(null); else start();
    });
  }

  // ---- price and photo of the current choice. Starts as soon as team and season are
  // picked, so both are usually ready when the button is pressed. One request per choice.
  var found = {};
  function lookUp() {
    var key = [team.id, season, type].join('|'), version = type || 'Local', year = season;
    if (!found[key]) {
      var q = { team: team.id, season: season };
      if (type) q.version = type;
      var price = getJson('/price-check?' + new URLSearchParams(q));
      var photo = getJson('/shirt-check?' + new URLSearchParams({ mode: 'list', team: team.id, season: season, version: version }))
        .then(function (d) { return firstPhoto(photoCandidates(d.products, year, version)); })
        .catch(function () { return null; });
      price.catch(function () { delete found[key]; });
      found[key] = { price: price, photo: photo };
    }
    return found[key];
  }
  function atMost(ms, promise) {
    return Promise.race([promise, new Promise(function (done) { setTimeout(done, ms, null); })]);
  }

  // ---- result
  function say(text, what) {
    $('swResult').hidden = false; $('swPrice').hidden = true; $('swLinks').hidden = true;
    $('swWhat').textContent = what || ''; $('swWhat').hidden = !what;
    $('swMsg').textContent = text;
  }
  function describe(version) {
    return team.name + ' ' + seasonName(season) + ' ' + (version ? TYPES[version] + ' ' : '') + 'shirt';
  }
  function show(d) {
    var q = new URLSearchParams({ team: team.id, season: season });
    if (type && d.used.version) q.set('version', type);   // otherwise the price covers every type
    $('swSee').href = '/shirt-checker?' + q;
    if (!d.enough) {
      say(d.listed ? 'Too few listed to give you an honest price.' : 'None listed right now, so there is no price to show.', describe(type));
      $('swLinks').hidden = !d.listed;
      return;
    }
    say(type && !d.used.version ? 'Too few ' + TYPES[type] + ' shirts listed, so this price covers every type.' : '', describe(d.used.version ? type : ''));
    var at = d.high > d.low ? (d.median - d.low) / (d.high - d.low) * 100 : 50;
    $('swMedian').textContent = $('swPinText').textContent = money(d.median);
    $('swLow').textContent = money(d.low); $('swHigh').textContent = money(d.high);
    $('swPin').style.left = Math.min(98, Math.max(2, at)) + '%';
    $('swBar').setAttribute('aria-label', 'Half of the prices are between ' + money(d.low) + ' and ' + money(d.high) + '. The typical one is ' + money(d.median) + '.');
    $('swBase').textContent = d.count.toLocaleString('en-US') + ' listings in ' + d.stores + ' shops';
    $('swPrice').hidden = false; $('swLinks').hidden = false;
  }
  function showPhoto(p) {
    $('swPhoto').hidden = false;
    $('swPhoto').classList.toggle('none', !p);
    if (!p) {   // same picture as "no results" in the main search
      $('swImg').src = '/images/no-results.webp';
      $('swImg').alt = 'Football player in a blue number 10 shirt, head down after a missed penalty';
      $('swCap').textContent = 'No shirt to show right now';
      return;
    }
    var version = type || 'Local', name = TYPES[version];
    $('swImg').referrerPolicy = 'no-referrer-when-downgrade';
    $('swImg').src = p.image;
    $('swImg').alt = describe(version);
    $('swCap').textContent = (type ? '' : name.charAt(0).toUpperCase() + name.slice(1) + ' shirt. ') +
      'Photo: ' + p.store + (/(^|\.)ebay\./.test(p.url) ? ' on eBay' : '');
  }
  function idle() { $('swBtn').disabled = false; $('swBtn').textContent = 'Check the price'; }
  $('swForm').addEventListener('submit', function (e) {
    e.preventDefault();
    toggle('', false);
    var id = ++lastRequest;
    if (!team || !season) {
      $('swPhoto').hidden = true;
      say(team ? 'Pick the season your shirt is from.' : 'Start typing your team, then pick it from the list.');
      $(team ? 'swSeason' : 'swTeam').focus();
      return;
    }
    $('swBtn').disabled = true; $('swBtn').textContent = 'Checking…';
    var get = lookUp();
    // Price and photo appear together. If no photo is ready in 5 s, the price goes alone.
    Promise.all([get.price, atMost(5000, get.photo)])
      .then(function (r) {
        if (id !== lastRequest) return;
        show(r[0]); showPhoto(r[1]);
        track('shirt_worth', { team: r[0].team, season: season, version: type || 'any', enough: r[0].enough ? 1 : 0 });
      })
      .catch(function () { if (id === lastRequest) { $('swPhoto').hidden = true; say('Something went wrong. Please try again.'); } })
      .then(function () {
        if (id !== lastRequest) return;
        idle();
        $('swResult').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
  });
  changed();
})();
