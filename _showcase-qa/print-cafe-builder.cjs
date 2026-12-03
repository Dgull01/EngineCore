// Render two fixed coordination sheets from the same Builder components as the visitor preview.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const [driverRoot,assetRoot]=process.argv.slice(2);
const puppeteer=require(require.resolve('puppeteer',{paths:[path.resolve(driverRoot)]}));
const root=path.resolve(assetRoot);
(async()=>{
  const {printPage,stamp}=await import(pathToFileURL(path.join(root,'project.js')));
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{
    const page=await browser.newPage();
    const styles=`
      @page{size:11in 8.5in;margin:0}*{box-sizing:border-box}
      html,body{margin:0;color:#14364a;font:11pt/1.35 "Segoe UI",Arial,sans-serif}h1,h2,p,dl,dd{margin:0}
      .sb-print-sheet{width:11in;height:8.5in;position:relative;padding:.45in .48in .7in;break-after:page;overflow:hidden}
      .sb-print-sheet:last-child{break-after:auto}.sb-stamp{font-weight:750;letter-spacing:.055em;font-size:10.6pt;color:#793d1a;border:1.5pt solid #9b642e;background:#fff8e9;text-align:center;padding:7pt}
      .sb-sheet-head{display:flex;justify-content:space-between;gap:16pt;align-items:end;padding:16pt 0 12pt;border-bottom:2pt solid #254d69}
      .sb-sheet-head small{font-size:9pt;color:#41647b;text-transform:uppercase;letter-spacing:.08em;font-weight:700}
      .sb-sheet-head strong,.sb-sheet-head span{display:block;text-align:right}.sb-sheet-head span{font-size:9pt;color:#465c6d}
      h1{font-size:25pt;letter-spacing:-.035em;line-height:1.2}h2{font-size:13pt;line-height:1.25;color:#174767}
      .sb-block{margin:14pt 0}.sb-block h2{margin:0 0 6pt}.sb-block p{max-width:98ch}
      .flex-overlay-table{width:100%;border-collapse:collapse;table-layout:auto;font-size:9.6pt}
      .flex-overlay-table :is(td,th){border:.8pt solid #a4b8c4;text-align:left;vertical-align:top;padding:5pt}
      .flex-overlay-table th{background:#edf2f5;color:#2b4b60}.sb-note{color:#425c6c;font-size:9.6pt;max-width:95ch}
      .sb-columns{display:grid;grid-template-columns:.94fr 1.06fr;gap:20pt}.sb-columns p{font-size:10.2pt;margin:9pt 0}
      .sb-sketch{margin:10pt 0 8pt;padding:15pt 12pt 20pt;border:1pt solid #a9b9c4;background:#f5f8fa}
      .sb-hood,.sb-lineup>div{border:1pt solid #33566d;padding:10pt 4pt;text-align:center}.sb-hood{background:#dce8ee;font-weight:700}
      .sb-lineup{display:grid;grid-template-columns:1.5fr 1fr;gap:7%;padding:10pt 6% 0}.sb-lineup>div{background:#fff}
      .sb-lineup :is(b,span){display:block}.sb-columns dl{border-top:.7pt solid #b4c5cf;padding-top:6pt}
      dt{font-weight:700;font-size:10.8pt}dd{font-size:10pt;margin:2pt 0 8pt}
      footer{position:absolute;bottom:.35in;left:.48in;right:.48in;display:flex;gap:16pt;justify-content:space-between;align-items:center;padding-top:9pt;border-top:1.4pt solid #254d69;font-size:9pt}
    `;
    await page.setContent('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>EngineCore Café · Demonstration coordination study</title><style>'+styles+'</style></head><body>'+printPage(0)+printPage(1)+'</body></html>');
    await page.emulateMediaType('print');
    for(const sheet of await page.$$('.sb-print-sheet')){
      const stats=await sheet.evaluate(el=>({
        clear:[...el.querySelectorAll('.sb-block,.sb-note')].every(section=>section.getBoundingClientRect().bottom<el.querySelector('footer').getBoundingClientRect().top),
        fits:el.scrollWidth===el.clientWidth,stamp:el.querySelector('.sb-stamp').textContent
      }));
      assert(stats.clear && stats.fits && stats.stamp===stamp);
    }
    await page.pdf({path:path.join(root,'cafe-submittal.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true});
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
