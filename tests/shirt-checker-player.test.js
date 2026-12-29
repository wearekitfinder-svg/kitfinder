// Run: node --test tests/
// The Player field of Advanced Search: pulls the pure functions out of shirt-checker.js
// (the rest of the file needs a browser) and tests them, plus /shirt-players.json itself.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'shirt-checker.js'), 'utf8');
const names = ['scNorm', 'parsePlayers', 'teamKeys', 'filterPlayers'];
const code = names.map(function (n) {
  const m = src.match(new RegExp('function ' + n + '\\([\\s\\S]*?\\r?\\n}\\r?\\n'));
  assert.ok(m, n + ' not found in shirt-checker.js');
  return m[0];
}).join('\n');
const { scNorm, parsePlayers, filterPlayers } = new Function(code + '\nreturn {' + names.join(',') + '};')();

const PLAYERS = parsePlayers({
  teams: ['Barcelona', 'Chelsea', 'AS Roma', 'Arsenal'],
  players: [['Lionel Messi', 90, [0]], ['Leonardo Spinazzola', 9, [2]], ['Gianfranco Zola', 8, [1]],
    ['Martin Ødegaard', 5, [3]], ['Mesut Özil', 1, [3]]],
});
const found = (q, team) => filterPlayers(PLAYERS, q, team).map((p) => p.name);

test('accents and special letters do not matter', () => {
  assert.strictEqual(scNorm("N'Golo Kanté"), 'ngolo kante');
  assert.deepStrictEqual(found('odegaard'), ['Martin Ødegaard']);
  assert.deepStrictEqual(found('ÖZIL'), ['Mesut Özil']);
});

test('names that start with the text go first', () => {
  assert.deepStrictEqual(found('zola'), ['Gianfranco Zola', 'Leonardo Spinazzola']);
});

test('a player with only one shirt can be picked', () => {
  assert.ok(found('').includes('Mesut Özil'));
});

test('with a team picked, only its players (any spelling of the team)', () => {
  assert.deepStrictEqual(found('', { name: 'Arsenal', aliases: [] }), ['Martin Ødegaard', 'Mesut Özil']);
  assert.deepStrictEqual(found('', { name: 'FC Barcelona', aliases: ['Barcelona'] }), ['Lionel Messi']);
  assert.deepStrictEqual(found('messi', { name: 'Arsenal' }), []);
});

test('shirt-players.json: unique names, positive counts, valid teams', () => {
  const file = JSON.parse(fs.readFileSync(path.join(root, 'shirt-players.json'), 'utf8'));
  assert.ok(file.players.length > 1000);
  assert.strictEqual(new Set(file.players.map((p) => p[0])).size, file.players.length);
  file.players.forEach((p) => {
    assert.ok(p[0] && p[1] >= 1 && p[2].every((i) => typeof file.teams[i] === 'string'), JSON.stringify(p));
  });
});
