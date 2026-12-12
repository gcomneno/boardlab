const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href);await page.waitForFunction(()=>typeof scenarios!=='undefined'&&scenarios.length===6);await page.evaluate(()=>{localStorage.clear();});await page.reload();
const assert=require('node:assert/strict');let count=0;
await page.locator('#hall-open').click();await page.locator('#hall-language').selectOption('en');assert.match(await page.locator('#hall-result').innerText(),/Complete all six/);count++;await page.locator('#hall-close').click();
await page.evaluate(()=>{for(const s of scenarios.slice(0,5)){completedChapters.add(s.id);chapterRecords[s.id]=100;}finalAnimalId='fringuello';submitFinalInline();});assert.match(await page.locator('#hall-result').innerText(),/850/);count++;
await page.locator('#hall-initials').fill('abc');await page.locator('#hall-initials').press('Enter');assert.equal(await page.locator('#hall-board .hall-current').count(),1);count++;
await page.reload();await page.locator('#hall-open').click();assert.equal(await page.locator('#hall-form').isVisible(),false);assert.equal(await page.evaluate(()=>ArkHall.read(localStorage).entries.length),1);count++;
await page.locator('#hall-language').selectOption('it');assert.match(await page.locator('#hall-result').innerText(),/già registrata/);count++;
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && hallDialog.scrollWidth<=hallDialog.clientWidth),true);count++;
page.on('dialog',d=>d.accept());await page.locator('#hall-replay').click();assert.equal(await page.evaluate(()=>completedChapters.size),0);assert.equal(await page.evaluate(()=>ArkHall.read(localStorage).entries.length),1);count++;
await page.evaluate(()=>{for(const s of scenarios.slice(0,5)){completedChapters.add(s.id);chapterRecords[s.id]=100;}finalAnimalId='fringuello';submitFinalInline();});await page.locator('#hall-initials').fill('DEF');await page.locator('#hall-register').click();assert.equal(await page.evaluate(()=>ArkHall.read(localStorage).entries.length),2);count++;
await page.locator('#hall-close').click();await page.evaluate(()=>{hallRun=null;saveProgress();});await page.reload();await page.locator('#hall-open').click();assert.equal(await page.locator('#hall-form').isVisible(),false);count++;
// Keep both campaigns in the same document: a reload would hide stale input.
await page.evaluate(()=>localStorage.clear());await page.reload();
const completeCampaign=()=>page.evaluate(()=>{for(const s of scenarios.slice(0,5)){completedChapters.add(s.id);chapterRecords[s.id]=100;}finalAnimalId='fringuello';submitFinalInline();});
await completeCampaign();await page.locator('#hall-initials').fill('ARK');await page.locator('#hall-register').click();
assert.equal(await page.evaluate(()=>ArkHall.read(localStorage).entries[0].initials),'ARK');count++;
const firstCandidate=await page.evaluate(()=>hallRun.id);
await page.locator('#hall-replay').click();await completeCampaign();
assert.notEqual(await page.evaluate(()=>hallRun.id),firstCandidate);
assert.equal(await page.locator('#hall-initials').inputValue(),'');
assert.deepEqual(await page.locator('.hall-slot-display span').allTextContents(),['_','_','_']);count++;
await page.locator('#hall-initials').fill('DE');await page.locator('#hall-language').selectOption('en');
assert.equal(await page.locator('#hall-initials').inputValue(),'DE');
assert.deepEqual(await page.locator('.hall-slot-display span').allTextContents(),['D','E','_']);count++;
await page.locator('#hall-all').click();await page.locator('#hall-daily').click();await page.locator('#hall-close').click();
if (await page.locator('#final-complete-dialog').isVisible()) {
    await page.locator('#final-complete-close').click();
    await page.locator('#final-complete-dialog').waitFor({state:'hidden'});
}
await page.locator('#hall-open').click();
assert.equal(await page.locator('#hall-initials').inputValue(),'DE');
assert.deepEqual(await page.locator('.hall-slot-display span').allTextContents(),['D','E','_']);count++;
// Replace the accepting handler so cancellation really exercises the reset guard.
page.removeAllListeners('dialog');page.once('dialog',d=>d.dismiss());await page.locator('#hall-replay').click();
assert.equal(await page.locator('#hall-initials').inputValue(),'DE');
assert.deepEqual(await page.locator('.hall-slot-display span').allTextContents(),['D','E','_']);
assert.equal(await page.evaluate(()=>completedChapters.size),6);count++;
await page.locator('#hall-initials').fill('DEF');await page.locator('#hall-register').click();
assert.deepEqual(await page.evaluate(()=>ArkHall.read(localStorage).entries.map(e=>e.initials).sort()),['ARK','DEF']);count++;
assert.deepEqual(errors,[]);count++;console.log(`${count} browser checks passed (mobile, IT/EN, keyboard, completion, reload, replay, legacy, no overflow/errors; same-document initials reset, partial initials across language/tabs/reopen/cancel, second registration)`);await browser.close();})().catch(e=>{console.error(e);process.exit(1);});
