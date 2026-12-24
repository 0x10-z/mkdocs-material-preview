/**
 * Packs the icons of the npm packages and the emojis of data/emoji.json into dist/data,
 * so that the extension has no runtime dependencies.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'dist', 'data');
const ICON_SETS = {
    'material': '@mdi/svg/svg',
    'octicons': '@primer/octicons/build/svg',
    'simple': 'simple-icons/icons',
    'fontawesome-brands': '@fortawesome/fontawesome-free/svgs/brands',
    'fontawesome-regular': '@fortawesome/fontawesome-free/svgs/regular',
    'fontawesome-solid': '@fortawesome/fontawesome-free/svgs/solid',
    'lucide': 'lucide-static/icons',
};

/** Keeps only what is needed to draw the icon inline. */
function cleanSvg(svg) {
    return svg
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<title>[\s\S]*?<\/title>/g, '')
        .replace(/<svg[^>]*>/, tag => tag.replace(/\s(?:xmlns|id|class|role|width|height)="[^"]*"/g, ''))
        .replace(/\s+/g, ' ')
        .replace(/> </g, '><')
        .trim();
}

function write(name, data) {
    fs.writeFileSync(path.join(outDir, `${name}.json.gz`), zlib.gzipSync(JSON.stringify(data), { level: 9 }));
}

fs.mkdirSync(outDir, { recursive: true });

for (const [name, dir] of Object.entries(ICON_SETS)) {
    const source = path.join(root, 'node_modules', dir);
    const icons = {};
    for (const file of fs.readdirSync(source).filter(file => file.endsWith('.svg')).sort()) {
        icons[path.basename(file, '.svg')] = cleanSvg(fs.readFileSync(path.join(source, file), 'utf8'));
    }
    write(name, icons);
}

// The licenses require a copy with the icons
const licenseDir = path.join(outDir, 'licenses');
fs.mkdirSync(licenseDir, { recursive: true });
for (const dir of ['@mdi/svg', '@primer/octicons', 'simple-icons', '@fortawesome/fontawesome-free', 'lucide-static']) {
    const source = path.join(root, 'node_modules', dir);
    const license = fs.readdirSync(source).find(file => /^licen[sc]e/i.test(file));
    if (!license) throw new Error(`No license file in ${dir}`);
    fs.copyFileSync(path.join(source, license), path.join(licenseDir, `${dir.replace('@', '').replace('/', '-')}.txt`));
}
fs.copyFileSync(path.join(root, 'data', 'LICENSE-pymdown-extensions.md'), path.join(licenseDir, 'pymdown-extensions.txt'));

write('emoji', JSON.parse(fs.readFileSync(path.join(root, 'data', 'emoji.json'), 'utf8')));
