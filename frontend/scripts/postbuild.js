/**
 * postbuild.js: makes the site readable by search engines without running JavaScript.
 *
 * After react-scripts build, every public route is rendered to HTML by React itself, in Node
 * (no browser needed, so it behaves the same on Vercel and on a laptop), and written to
 * build/<route>/index.html with its full text, title, description, canonical and structured data.
 * All of that comes from the pages' own <Seo> / <SeoJsonLd> components: there is no copy to keep
 * in step here.
 *
 * It also writes:
 *  - build/app.html: the empty app shell, marked noindex. vercel.json serves it for every URL that
 *    is not a public page (admin, rewards account, unknown addresses), so those never look like a
 *    copy of the home page.
 *  - build/sitemap.xml
 *
 * If a page cannot be rendered the build FAILS on purpose: an earlier version carried on silently
 * and the live site served empty pages to Google. The host keeps the previous version online.
 */

process.env.NODE_ENV = 'production';

const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'src');
const buildDir = path.join(root, 'build');

/* ---- Let Node load the app's source files (JSX + import syntax) ---- */

const babel = require('@babel/core');
// Both ship with react-scripts; resolved from its preset so they are found however npm lays them out.
const fromPreset = { paths: [path.dirname(require.resolve('babel-preset-react-app/package.json'))] };
const presetEnv = require.resolve('@babel/preset-env', fromPreset);
const presetReact = require.resolve('@babel/preset-react', fromPreset);

const compile = Module._extensions['.js'];
Module._extensions['.js'] = (module, filename) => {
  if (!filename.startsWith(srcDir + path.sep)) return compile(module, filename);
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename,
    babelrc: false,
    configFile: false,
    presets: [
      [presetEnv, { targets: { node: 'current' }, modules: 'commonjs' }],
      [presetReact, { runtime: 'automatic', development: false }],
    ],
  });
  return module._compile(code, filename);
};
Module._extensions['.css'] = () => {};

const React = require('react');
const { renderToString } = require('react-dom/server');
const { StaticRouter } = require('react-router-dom/server');
const App = require(path.join(srcDir, 'App.js')).default;
const { collectHead } = require(path.join(srcDir, 'utils', 'Seo.js'));
const { services } = require(path.join(srcDir, 'data', 'services.js'));
const { SITE_URL, SITE_NAME, buildSalonJsonLd, websiteJsonLd } = require(path.join(srcDir, 'utils', 'seoData.js'));

/* ---- Public pages ---- */

const ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/services', changefreq: 'weekly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/teaching', changefreq: 'monthly', priority: '0.7' },
  { path: '/booking', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/tracking', changefreq: 'monthly', priority: '0.3' },
  { path: '/join-rewards', changefreq: 'monthly', priority: '0.6' },
  { path: '/membership', changefreq: 'monthly', priority: '0.7' },
  ...services.map((s) => ({ path: `/service/${s.slug}`, changefreq: 'monthly', priority: '0.8' })),
];

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// "<" is escaped so text inside the data can never close the script tag.
const jsonLd = ({ id, data }) =>
  `<script type="application/ld+json"${id ? ` id="${esc(id)}"` : ''}>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/* Remove the page-specific tags of the built shell; scripts, styles, fonts and icons stay. */
const stripSeo = (html) => html
  .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
  .replace(/<link rel="canonical"[^>]*>/gi, '')
  .replace(/<meta name="(?:robots|description|twitter:[^"]*)"[^>]*>/gi, '')
  .replace(/<meta property="og:[^"]*"[^>]*>/gi, '');

function headTags({ seo, blocks }) {
  const url = `${SITE_URL}${seo.path}`;
  return [
    `<title>${esc(seo.title)}</title>`,
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    `<meta name="description" content="${esc(seo.description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:locale" content="en_RW">',
    `<meta property="og:site_name" content="${esc(SITE_NAME)}">`,
    `<meta property="og:type" content="${esc(seo.type)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(seo.title)}">`,
    `<meta property="og:description" content="${esc(seo.description)}">`,
    `<meta property="og:image" content="${esc(seo.image)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(seo.title)}">`,
    `<meta name="twitter:description" content="${esc(seo.description)}">`,
    `<meta name="twitter:image" content="${esc(seo.image)}">`,
    ...[{ data: buildSalonJsonLd(services) }, { data: websiteJsonLd }, ...blocks].map(jsonLd),
  ].join('');
}

const ROOT = '<div id="root"></div>';

function fill(shell, head, body = '') {
  // Function replacements: page text may contain "$", which a replacement string would interpret.
  return shell.replace('</head>', () => `${head}</head>`).replace(ROOT, () => `<div id="root">${body}</div>`);
}

function renderRoute(route) {
  const page = collectHead(() =>
    renderToString(React.createElement(App, { router: StaticRouter, routerProps: { location: route.path } })));
  if (!page.seo) throw new Error('the page has no <Seo> component');
  if (page.noindex) throw new Error('the page is marked noindex');
  if (page.seo.path !== route.path) throw new Error(`its <Seo path> is "${page.seo.path}"`);
  if (!/<h1[\s>]/.test(page.html)) throw new Error('it rendered without a heading');
  return page;
}

function sitemap() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = ROUTES.map((r) => `  <url>
    <loc>${SITE_URL}${r.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

function main() {
  const built = fs.readFileSync(path.join(buildDir, 'index.html'), 'utf8');
  if (!built.includes(ROOT)) throw new Error('build/index.html is not a fresh react-scripts build; run "npm run build".');
  const shell = stripSeo(built);

  fs.writeFileSync(
    path.join(buildDir, 'app.html'),
    fill(shell, `<title>${esc(SITE_NAME)}</title><meta name="robots" content="noindex">`),
  );

  for (const route of ROUTES) {
    let page;
    try {
      page = renderRoute(route);
    } catch (error) {
      error.message = `Could not prerender ${route.path}: ${error.message}`;
      throw error;
    }
    const dir = path.join(buildDir, route.path);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), fill(shell, headTags(page), page.html));
  }
  fs.writeFileSync(path.join(buildDir, 'sitemap.xml'), sitemap());
  console.log(`[postbuild] Prerendered ${ROUTES.length} pages with full content; wrote sitemap.xml and app.html.`);
}

try {
  main();
  process.exit(0); // app modules may leave timers open
} catch (error) {
  console.error('[postbuild] FAILED:', error);
  process.exit(1);
}
