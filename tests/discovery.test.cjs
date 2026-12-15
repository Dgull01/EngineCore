'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readdirSync, readFileSync, statSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => readFileSync(path.join(root,file),'utf8');
const origin = 'https://enginecore.org';
const cafe = 'https://enginecore-cafe-production.up.railway.app';
const pages = new Map(readdirSync(root).filter(name=>name.endsWith('.html')).map(name=>[name,read(name)]));
const ids = html => Array.from(html.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
const matches = (html,re) => Array.from(html.matchAll(re),m=>m[1]);
const localName = url => url.pathname.endsWith('/')?url.pathname.slice(1)+'index.html':url.pathname.slice(1);

test('the sitemap and unique page metadata match public entry points',()=>{
  const actual = matches(read('sitemap.xml'),/<loc>(.*?)<\/loc>/g);
  const expected = [], titles = new Set();
  for (const [name,html] of pages) {
    if (html.includes('<meta name="robots" content="noindex">')) continue;
    const canonical = origin+'/'+(name==='index.html'?'':name);
    expected.push(canonical);
    assert.deepEqual(matches(html,/<link rel="canonical" href="(.*?)"/g),[canonical],name);
    assert.deepEqual(matches(html,/<meta property="og:url" content="(.*?)"/g),[canonical],name);
    assert.match(html,/<meta name="description" content="[^"]+"/,name);
    assert.equal(matches(html,/<h1\b([^>]*)>/g).length,1,name);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert(title && !titles.has(title),name);
    titles.add(title);
    assert(html.includes(cafe+'/showcase/'),name);
    assert(html.includes('https://workspace.enginecore.org/companies/apply'),name);
  }
  assert.deepEqual(actual.sort(),expected.sort());
  assert(read('robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'));
});

test('every public page resolves its fragments, local assets and Café destinations',()=>{
  const views = new Set(['academy','documents','drawing','evidence','extinguishers','finding','history','inspection',
    'lighting','odek','package','quote','site','studio','submittal','system-builder']);
  const offered = new Set();
  for (const [name,html] of pages) {
    const anchors=ids(html);
    assert.equal(anchors.length,new Set(anchors).size,'Duplicate ID in '+name);
    for (const id of matches(html,/\s(?:for|aria-controls|aria-labelledby|aria-describedby)="(.+?)"/g).flatMap(value=>value.split(/\s+/))) {
      assert(anchors.includes(id),name+' missing label or control '+id);
    }
    const links = [
      ...matches(html,/\s(?:href|src)="([^"]+)"/g),
      ...matches(html,/property="og:image" content="([^"]*)"/g),
      ...matches(html,/\ssrcset="([^"]+)"/g).flatMap(src=>src.split(',').map(row=>row.trim().split(' ')[0]))
    ];
    for (const href of links) {
      const url = new URL(href.replaceAll('&amp;', '&'),origin+'/'+name);
      assert(['https:','mailto:'].includes(url.protocol),href);
      if (url.origin===cafe) {
        assert.equal(url.pathname,'/showcase/');
        const view=url.searchParams.get('view');
        if (view) {
          assert(views.has(view),name+' unknown demo destination '+view);
          offered.add(view);
        }
      }
      if (url.origin!==origin) continue;
      const file=localName(url);
      assert(statSync(path.join(root,file)).isFile(),href);
      if (url.hash) assert(ids(pages.get(file)).includes(decodeURIComponent(url.hash.slice(1))),name+' broken link '+href);
    }
  }
  assert.deepEqual(offered,views);
});

test('public discovery assets stay local, including fonts',()=>{
  for(const [name,html] of pages) {
    for(const src of matches(html,/<(?:script|img)\b[^>]*?\ssrc="([^"]+)"/g)){
      assert.equal(new URL(src,origin).origin,origin,name+' external dependency '+src);
    }
  }
  for(const name of readdirSync(path.join(root,'assets')).filter(file=>file.endsWith('.css'))){
    for(const src of matches(read('assets/'+name),/url\(['"]?([^"')]+)['"]?\)/g)){
      const url=new URL(src,origin+'/assets/'+name);
      if(url.protocol==='data:') continue;
      assert.equal(url.origin,origin);
      assert(statSync(path.join(root,localName(url))).isFile());
    }
  }
});
