// Which photo we show on /whats-my-shirt-worth: always the front, never the one with the measurements.
//   node tests/shirt-photo.test.js
const assert = require('assert');
const { frontPhotos } = require('../shirt-photo.js');
const CFS = 'Classic Football Shirts', base = 'https://www.classicfootballshirts.co.uk/pub/media/catalog/product/1/2/';
const item = (store, name, images, extra) => Object.assign({ store, name, image: images[0], images, season: '1998-99', version: 'Local', sizes: ['M'], url: 'https://shop.example/x' }, extra);
const pick = (...items) => (frontPhotos(items, 1998, 'Local', ['Arsenal', 'arsenal fc'])[0] || {}).image;
const f = n => base + '12345-' + n + '_abc.jpg';

assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt - 6/10 - (L)', [f(99), f(2), f(1)])), f(1), 'plain: -1 is the front');
assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt Bergkamp #10 - 6/10 - (L)', [f(1), f(2), f(99)])), f(2), 'player: -2 is the front');
assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt - 6/10 - (L)', [f(99)])), undefined, 'only the measurements: no photo');
assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt #9 - 6/10 - (L)', [f(1), f(2)])), undefined, 'number without name: unknown side');
assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt - 6/10 - (L)', [base + 'abcdef0123.jpeg'])), base + 'abcdef0123.jpeg', 'old listing, one photo');
assert.strictEqual(pick(item(CFS, '1998-99 Arsenal Home Shirt - 6/10 - (L)', [base + 'aa.jpeg', base + 'bb.jpeg'])), undefined, 'old listing, two photos: unknown side');
assert.strictEqual(pick(item('Any Shop', 'Arsenal 1998/99 Home Shirt Nike (L)', ['a', 'b'])), 'a', 'plain title: first photo');
assert.strictEqual(pick(item('Any Shop', 'Arsenal 1998/99 Home Shirt OVERMARS (L)', ['a', 'b'])), undefined, 'a surname: probably the back');
assert.strictEqual(pick(item('Any Shop', 'Arsenal 1998/99 Home Shirt Overmars #11', ['a', 'b'])), undefined, 'player in a shop we do not know');
assert.strictEqual(pick(item('Showboat', '1998-99 Arsenal Home Shirt Overmars #11 S', ['back', 'front'])), 'front', 'shop that shows the back first');
assert.strictEqual(pick(item('Any Shop', 'Arsenal 1998/99 Home Shirt (L)', ['a']), item(CFS, '1998-99 Arsenal Home Shirt - (L)', [f(1)])), f(1), 'CFS first');
const boca = frontPhotos([item('Any Shop', 'Boca Juniors 1998/99 Home Shirt (L)', ['a'])], 1998, 'Local', ['Boca Juniors']);
assert.strictEqual(boca.length, 1, 'Boca Juniors is not a kids shirt');
assert.strictEqual(pick(item('Any Shop', 'Arsenal 1998/99 Junior Home Shirt', ['a'])), undefined, 'kids');
console.log('shirt-photo: ok');
