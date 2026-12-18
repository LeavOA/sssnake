// Run from the project root. See README.md for the Playwright/Chrome setup.
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const [output='screenshots/assets',prefix='']=process.argv.slice(2);
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try {
  const page=await browser.newPage();
  let error;
  page.on('pageerror',e=>{error=e;});
  await page.goto(pathToFileURL(resolve('tools/asset-sheets.html')).href+'?batch');
  if(error) throw error;
  const keys=await page.evaluate(prefix=>prefix?[...sheets.keys()].filter(k=>k.startsWith(prefix)):modelKeys,prefix);
  if(!keys.length) throw Error(`No model path starts with ${prefix}`);
  await mkdir(output,{recursive:true});
  // One page, one WebGL context and one PNG in flight, even for a full export.
  let rows=0;
  for(const key of keys) {
    const result=await page.evaluate(key=>{
      const png=renderSheet(key).toDataURL('image/png');
      return {file:sheetFilename(key),data:png.slice(png.indexOf(',')+1),rows:sheets.get(key).rows.length};
    },key);
    if(error) throw error;
    if(!result.data) throw Error(`Empty canvas: ${key}`);
    rows+=result.rows;
    await writeFile(join(output,result.file),Buffer.from(result.data,'base64'));
  }
  console.log(`Saved ${keys.length} sheets (${rows} rows) to ${output}`);
} finally {
  await browser.close();
}
