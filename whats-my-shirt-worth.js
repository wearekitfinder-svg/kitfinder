/* Kit Finder - /whats-my-shirt-worth
   Asks the Worker's /price-check for the typical ASKING price of one shirt
   (kitfinder-search/src/price_check.ts: at least 12 listings from 3 shops, or
   no number). Currency: fmtPrice() and kf_country come from /currency.js. */
(function () {
  var API = 'https://kitfinder-search.wearekitfinder.workers.dev';
  var TYPES = { Local: 'home', Visitante: 'away', Tercera: 'third', Cuarta: 'fourth', Portero: 'goalkeeper' };
  var $ = function (id) { return document.getElementById(id); };
  var teams = null, team = null, options = [], active = -1, lastRequest = 0;

  function money(eur) {
    var n = eur * getDisplayRate(currentCountry.currency);
    return currentCountry.symbol + Math.round(n).toLocaleString('en-US');
  }
  function track(name, params) { if (typeof window.kfTrack === 'function') window.kfTrack(name, params); }
  function plain(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  // ---- season list: "1998/99" -> 1998
  (function () {
    var now = new Date(), y = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1, html = '';
    for (; y >= 1970; y--) html += '<option value="' + y + '">' + y + '/' + String(y + 1).slice(-2) + '</option>';
    $('swSeason').insertAdjacentHTML('beforeend', html);
  })();

  // ---- team picker (same /teams list as Advanced Search)
  function loadTeams() {
    if (!teams) {
      teams = fetch(API + '/teams').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (d) {
          return d.teams.map(function (t) { return { id: t.id, name: t.name, find: [t.name].concat(t.aliases || []).map(plain) }; });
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
        li.id = 'swOpt' + i; li.setAttribute('role', 'option'); li.textContent = t.name;
        li.addEventListener('mousedown', function (e) { e.preventDefault(); pick(t); });
        list.appendChild(li);
      });
      if (!options.length) { var none = document.createElement('li'); none.className = 'none'; none.textContent = 'No teams found'; list.appendChild(none); }
      list.hidden = false; active = -1;
      $('swTeam').setAttribute('aria-expanded', 'true');
    }, function () { say('We could not load the teams. Check your connection and try again.'); });
  }
  function pick(t) { team = t; $('swTeam').value = t.name; closeList(); }
  $('swTeam').addEventListener('focus', loadTeams);
  $('swTeam').addEventListener('input', function () { team = null; showList(); });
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

  // ---- result
  function say(text) {
    $('swResult').hidden = false; $('swPrice').hidden = true; $('swLinks').hidden = true;
    $('swMsg').textContent = text;
  }
  function describe(name, season, version, size) {
    var s = name + ' ' + season + '/' + String(season + 1).slice(-2) + ' ' + (version ? TYPES[version] + ' ' : '') + 'shirt';
    return size === 'Kids' ? s + ", kids' sizes" : size === 'Woman' ? s + ", women's sizes" : size ? s + ', size ' + size : s;
  }
  function show(d, version, size) {
    var q = new URLSearchParams({ team: team.id, season: d.season });
    if (version) q.set('version', version);
    if (size) q.set('size', size);
    $('swSee').href = '/shirt-checker?' + q;
    if (!d.enough) {
      say('Not enough shirts listed to give you an honest price for the ' + describe(d.team, d.season, version, size) +
        '. We need at least 12 comparable listings from 3 different shops.');
      $('swLinks').hidden = false;
      return;
    }
    var note = '';
    if (version && !d.used.version) note = 'There are too few ' + TYPES[version] + ' shirts listed, so this covers every type from that season.';
    else if (size && !d.used.size) note = 'There are too few in size ' + size + ', so this covers every adult size.';
    $('swWhat').textContent = describe(d.team, d.season, d.used.version ? version : '', d.used.size ? size : '');
    $('swMedian').textContent = money(d.median);
    $('swRange').textContent = money(d.low) + ' to ' + money(d.high);
    $('swBase').textContent = d.count.toLocaleString('en-US') + ' listings in ' + d.stores + ' shops';
    $('swMsg').textContent = note;
    $('swResult').hidden = false; $('swPrice').hidden = false; $('swLinks').hidden = false;
  }
  $('swForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var season = $('swSeason').value, version = $('swType').value, size = $('swSize').value;
    if (!team) { say('Start typing your team, then pick it from the list.'); $('swTeam').focus(); return; }
    if (!season) { say('Pick the season your shirt is from.'); $('swSeason').focus(); return; }
    var q = new URLSearchParams({ team: team.id, season: season });
    if (version) q.set('version', version);
    if (size) q.set('size', size);
    var id = ++lastRequest;
    $('swBtn').disabled = true; $('swBtn').textContent = 'Checking…';
    fetch(API + '/price-check?' + q)
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) {
        if (id !== lastRequest) return;
        show(d, version, size);
        track('shirt_worth', { team: d.team, season: season, version: version || 'any', size: size || 'any', enough: d.enough ? 1 : 0 });
      })
      .catch(function () { if (id === lastRequest) say('Something went wrong. Please try again.'); })
      .then(function () {
        if (id !== lastRequest) return;
        $('swBtn').disabled = false; $('swBtn').textContent = 'Check the price';
        $('swResult').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
  });
})();
