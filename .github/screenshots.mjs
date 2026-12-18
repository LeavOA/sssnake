import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

// Open the same files as the Android app. Keep the capture tooling and PNGs
// out of the APK; only the Pages artifact needs these images.
const output=process.argv[2];
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try {
  const page=await browser.newPage({viewport:{width:1280,height:960},locale:'en-US',hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error));
  page.setDefaultTimeout(15000);
  const capture=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:join(output,name+'.png'),animations:'disabled'});
    if(errors.length) throw errors[0];
  };
  await page.goto(pathToFileURL(resolve('web/index.html')).href);
  for(const [name,icon] of [['Alex','tiger_face'],['Noa','koala']]) {
    await page.click('.new');
    await page.click(`[data-icon="${icon}"]`);
    await page.fill('#name',name);
    await page.click('#create');
    await page.click('#pause');
    await page.click('#quit');
  }
  await capture('profiles');
  await page.click('#help');
  await page.click('#openWildlife');
  await page.selectOption('#guideZone','9');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#roster img')).every(img=>img.complete && img.naturalWidth));
  await capture('wildlife');
  await page.click('.close');
  await page.click('.close');
  await page.locator('article .primary').first().click();

  // Steer toward the opening bird. Wait for its actual chase, not a timer:
  // software rendering and GPU rendering can have very different frame rates.
  const target=await page.evaluate(()=>{
    const birds=game.food.filter(q=>q.zone===game.stage && q.art==='Runner');
    const bird=birds.sort((a,b)=>distance(game,a)-distance(game,b))[0];
    const x=scene.X(bird.x,bird.y)-scene.X(game.x,game.y);
    const y=scene.Y(bird.x,bird.y)-scene.Y(game.x,game.y);
    const scale=180/Math.hypot(x,y);
    return {x:640+x*scale,y:480+y*scale};
  });
  await page.mouse.move(640,480);
  await page.mouse.down();
  await page.mouse.move(target.x,target.y);
  await page.mouse.up();
  await page.waitForFunction(()=>game.food.some(q=>q.art==='Runner' && q.effort>1 && game.inView(q.x,q.y)));
  await capture('chase');
} finally {
  await browser.close();
}
