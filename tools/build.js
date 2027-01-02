// node tools/build.js  → writes index.html from tools/src/*  (inlines Adwaita sprite, CSS, JS, hub list)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = path.join(__dirname, 'src');
const rd = (p) => fs.readFileSync(p, 'utf8');
let html = rd(path.join(src, 'shell.html'));
const js = [rd(path.join(root, 'js/liturgy.js')), rd(path.join(src, 'data.js')), rd(path.join(src, 'prayers-extra.js')), rd(path.join(src, 'core.js')), rd(path.join(src, 'home.js')), rd(path.join(src, 'pages1.js')), rd(path.join(src, 'mass.js')), rd(path.join(src, 'books.js')), rd(path.join(src, 'linkpack.js')), rd(path.join(src, 'pages2.js')), rd(path.join(src, 'extras.js')), rd(path.join(src, 'devout.js')), rd(path.join(src, 'editor.js'))]
  .join('\n').replace('/*MASK*/', () => rd(path.join(src, 'medal-mask.b64')).trim()).replace(/\/\*HUB\*\/\[\]\/\*ENDHUB\*\//, JSON.stringify(JSON.parse(rd(path.join(src, 'hub.json')))));
html = html.replace('/*CSS*/', () => rd(path.join(src, 'style.css'))).replace('<!--SPRITE-->', () => rd(path.join(root, 'icons/adwaita-sprite.svg'))).replace('/*JS*/', () => js.replace(/<\/script>/gi, '<\\/script>'));
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html', html.length, 'bytes');
// editor copy: same site, separate saved settings (keys "sa_" -> "ed_"), editor tools switched on
let ed = html.replace('<head>', '<head><meta name="robots" content="noindex"><script>window.EDITOR_MODE=true;</script>').replace(/"sa_/g, '"ed_').replace(/'sa_/g, "'ed_");
fs.writeFileSync(path.join(root, 'editor.html'), ed);
console.log('editor.html', ed.length, 'bytes');
require('./build-pages.js');
