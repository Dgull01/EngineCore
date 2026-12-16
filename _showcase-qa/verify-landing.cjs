// Offline release gate for the public Pages landing and its isolated-demo links.
// Run from the EngineCore repo root: node _showcase-qa/verify-landing.cjs
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const directory=path.resolve(process.argv[2] || process.cwd());
const html=fs.readFileSync(path.join(directory,'fire-protection.html'),'utf8');
const text=markup=>markup.replace(/<[^>]*>/g,'').trim();
const mission=html.match(/<section class="mission"[\s\S]*?<\/section>/)?.[0];
assert(mission,'Founder mission missing');
assert(html.indexOf(mission)>html.indexOf('class="hero"') && html.indexOf(mission)<html.indexOf('class="workflow"'));
const heading=mission.match(/<h2 id="mission-title">([\s\S]*?)<\/h2>/)?.[1];
const body=mission.match(/<div class="mission-copy">([\s\S]*?)<div class="mission-invite">/)?.[1];
assert(heading && body);
const paragraphs=[text(heading),...Array.from(body.matchAll(/<p>([\s\S]*?)<\/p>/g),match=>text(match[1]))];
assert.equal(paragraphs.length,9);
// SHA-256 of the exact nine founder-approved text blocks (heading and paragraphs joined with LF).
assert.equal(crypto.createHash('sha256').update(paragraphs.join('\n')).digest('hex'),'c72d26689949b5553eb12f4ccef56b89cb340efddc13a9055f1b122110fa4707','Founder mission wording changed');
assert(mission.includes('Better tools. Lower costs. A fighting chance.'));
assert(mission.includes('Explore EngineCore Café</a>'));
const demoOrigin='https://enginecore-cafe-production.up.railway.app';
const links=[...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match=>match[1]);
const views=links.filter(url=>url.startsWith(demoOrigin)).map(url=>new URL(url).searchParams.get('view') || 'entry');
for(const view of ['entry','site','inspection','system-builder','evidence','quote','history','documents','extinguishers','lighting','academy','odek','studio','submittal']) {
  assert(views.includes(view),'Missing demonstration route: '+view);
}
assert(links.filter(url=>url==='https://workspace.enginecore.org/companies/apply').length>=2);
assert(!links.some(url=>url.includes('/companies/apply?')));
assert(links.includes('/tools-and-forms.html#request-demo'));
assert(html.includes('Inquire for details on hosting costs')&&!html.includes('$50–$150'),'Hosting by inquiry only');
for(const price of ['$99']) assert(html.includes(price),'Missing approved price '+price);
for(const principle of ['Open Product','Open Pricing','Open Software','Open Feedback','Sustainable Revenue']) assert(html.includes(principle));
const captures=[...html.matchAll(/<img\b[^>]*src="(\/showcase\/media\/[\w.-]+\.webp)"/g)].map(match=>match[1]);
assert.deepEqual(new Set(captures),new Set(['visit-site','visit-checklist','visit-builder','evidence','submittal'].map(name=>'/showcase/media/'+name+'.webp')));
const builder=html.match(/<article id="system-builder"[\s\S]*?<\/article>/)?.[0];
assert(builder?.includes('?view=system-builder') && builder.includes('Try tap-to-place'));
assert(builder.includes('srcset="/showcase/media/visit-builder-phone.webp"'));
for(const capture of [...captures,'/showcase/media/visit-builder-phone.webp','/showcase/media/visit-site-phone.webp','/showcase/media/visit-checklist-phone.webp','/showcase/media/visit-map.webp','/showcase/media/visit-entry.webp']) {
  const buffer=fs.readFileSync(path.join(directory,...capture.split('/').filter(Boolean)));
  assert(buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WEBP','Invalid WebP: '+capture);
}
console.log('Passed: approved founder mission, commercial terms, clean onboarding, all public showcase links and five product captures.');
