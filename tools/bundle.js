// Packs the game into one self-contained HTML file.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(at(f), 'utf8');
const css = read('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(at(f)).toString('base64')})`);
fs.writeFileSync(process.argv[2], read('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`));
