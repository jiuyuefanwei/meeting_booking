/* Optional UI acceptance: install Playwright separately, then node admin/test/browser-check.cjs. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '..');
const checks = [];
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  const target=file===root||req.url==='/'?path.join(root,'index.html'):file;
  fs.readFile(target,(error,data)=>{if(error){res.writeHead(404);res.end();}else{res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');res.end(data);}});
});
(async()=>{
  let browser;
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    browser=await chromium.launch({headless:true});
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await context.newPage(); const errors=[]; const badResponses=[]; const apiRequests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
    page.on('response',response=>{if(response.status()>=400) badResponses.push(response.url());});
    page.on('request',request=>{if(/\/api\//.test(request.url()))apiRequests.push(request.url());});
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    const shot=async name=>{if(process.env.ADMIN_SCREENSHOT_DIR){fs.mkdirSync(process.env.ADMIN_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.ADMIN_SCREENSHOT_DIR,name+'.png'),fullPage:true});}};
    const login=async()=>{await page.locator('#login-account').fill('reviewer');await page.locator('#login-password').fill('demo-pass');await page.getByRole('button',{name:'登录',exact:true}).click();};
    await page.locator('#login-account').fill(''); await page.locator('#login-password').fill(''); await page.getByRole('button',{name:'登录',exact:true}).click(); assert.equal(await page.locator('.login').count(),1);
    await page.locator('#login-account').fill('reviewer'); await page.locator('#login-password').fill(''); await page.getByRole('button',{name:'登录',exact:true}).click(); assert.equal(await page.locator('.login').count(),1);
    await page.locator('#login-account').fill('   '); await page.locator('#login-password').fill('   ');await page.getByRole('button',{name:'登录',exact:true}).click();assert.equal(await page.locator('.login').count(),1);
    const photo=await page.locator('.school-photo').boundingBox(); assert.equal(photo.width,1008);assert.equal(photo.height,900);
    await shot('login'); await login(); checks.push('empty/whitespace login rejected; valid login; full-height photo-led layout');
    const geometry=await page.evaluate(()=>Object.fromEntries(['.side','.main','.card'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[s,{bottom:r.bottom,height:r.height,width:r.width}]})));
    assert.equal(geometry['.side'].width,216);assert.equal(geometry['.side'].bottom,900);assert.equal(geometry['.main'].bottom,900);assert.equal(geometry['.card'].bottom,876);
    assert.deepEqual(await page.locator('nav button').allTextContents(),['管理预约申请','会议室管理','申诉审核与处理','用户权限管理']);
    await shot('reservations'); checks.push('navigation order and full-window shell geometry');
    await page.getByRole('button',{name:'选择释放',exact:true}).first().click();
    assert.equal(await page.locator('#mark').isChecked(),false);
    await page.locator('#release').click();assert.match(await page.getByRole('alert').innerText(),/请填写原因/);
    await page.locator('#reason').fill('  ');await page.locator('#release').click();assert.match(await page.getByRole('alert').innerText(),/请填写原因/);
    await page.locator('#reason').fill('设备维护 <script>window.injected=true</script>');await page.locator('#release').click();
    assert.equal(await page.locator('tbody tr').filter({hasText:'已释放'}).count(),1);assert.equal(await page.locator('tbody').getByText('已记 1 次违约').count(),0);
    await page.getByRole('button',{name:'选择释放',exact:true}).click();await page.locator('#reason').fill('临时维护');await page.locator('#mark').check();await page.locator('#release').click();
    assert.equal(await page.locator('tbody tr').filter({hasText:'已释放'}).count(),2);assert.equal(await page.locator('tbody').getByText('已记 1 次违约').count(),1);
    assert.equal(await page.evaluate(()=>window.injected),undefined);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(AdminConsole.STORAGE_KEY)));
    assert.equal(saved.audit.filter(item=>item.action==='release').length,2);assert.equal(saved.audit[0].operator,'reviewer');
    await page.locator('#date').fill('2026-12-01');await page.locator('#date').dispatchEvent('change');assert.match(await page.locator('tbody').innerText(),/已结束/);assert.equal(await page.getByRole('button',{name:'选择释放',exact:true}).count(),0);
    await page.locator('#date').fill('2001-01-01');await page.locator('#date').dispatchEvent('change');assert.match(await page.locator('tbody').innerText(),/当天暂无预约/);
    checks.push('past dates, empty list, release validation/default/marked/audit, escaped text and no repeat release');
    await page.getByRole('button',{name:'会议室管理',exact:true}).click();assert.equal(await page.locator('tbody tr').count(),6);
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.cover')).every(image=>image.complete&&image.naturalWidth>0));
    assert.equal(await page.locator('.cover').count(),6);
    const row=page.locator('tbody tr').filter({has:page.locator('td:first-child',{hasText:'7091'})});await row.getByRole('button',{name:'编辑',exact:true}).click();
    assert.equal(await page.locator('#room-drawer').evaluate(d=>d.open),true);
    const drawer=await page.locator('#room-drawer').boundingBox();assert.equal(drawer.x+drawer.width,1440);assert.equal(drawer.height,900);
    await page.locator('#room-password').fill('70911234#');await page.locator('#room-name').fill('7092');await page.locator('#save-room').click();
    assert.match(await page.locator('tbody').innerText(),/7092/);assert.match(await page.locator('tbody').innerText(),/70911234#/);
    await page.getByRole('button',{name:'新增空间',exact:true}).click();await page.locator('#room-name').fill('7092');await page.locator('#room-label').fill('12人以内');await page.locator('#save-room').click();assert.match(await page.locator('#room-error').innerText(),/空间名称已存在/);
    await page.locator('#room-name').fill('面试厅');await page.locator('#save-room').click();assert.match(await page.locator('#room-error').innerText(),/唯一的面试厅/);
    await page.locator('#room-name').fill('7120');await page.locator('#room-capacity').fill('12');await page.locator('#room-type').selectOption('会议室');await page.locator('#room-bookable').uncheck();
    await page.locator('#cover-file').setInputFiles(path.join(root,'images/rooms/7052.jpg'));
    await page.waitForFunction(()=>!document.querySelector('#save-room').disabled&&document.querySelector('#cover-preview').src.startsWith('data:'));
    await shot('room-drawer'); await page.locator('#save-room').click();assert.equal(await page.locator('tbody tr').count(),7);
    const fixed=page.locator('tbody tr').filter({has:page.locator('td:first-child',{hasText:'7117'})});await fixed.getByRole('button',{name:'编辑',exact:true}).click();assert.equal(await page.locator('#room-name').isDisabled(),true);assert.equal(await page.locator('#room-bookable').isDisabled(),true);assert.equal(await page.locator('#room-bookable').isChecked(),false);
    await page.keyboard.press('Escape');assert.equal(await page.locator('#room-drawer').evaluate(d=>d.open),false);assert.equal(await page.getByText('删除',{exact:true}).count(),0);
    await shot('rooms');checks.push('table/cover assets, right drawer, edit/rename/password, duplicate protection, new room/upload, fixed 7117 and Escape');
    await page.reload();assert.equal(await page.locator('.login').count(),1);await login();await page.getByRole('button',{name:'会议室管理',exact:true}).click();assert.equal(await page.locator('tbody tr').count(),7);assert.match(await page.locator('tbody').innerText(),/70911234#/);
    const uploaded=page.locator('tbody tr').filter({has:page.locator('td:first-child',{hasText:'7120'})});assert.equal(await uploaded.locator('img').evaluate(i=>i.src.startsWith('data:')),true);
    await page.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota');};});
    await page.getByRole('button',{name:'新增空间',exact:true}).click();await page.locator('#room-name').fill('7122');await page.locator('#room-label').fill('待确认');await page.locator('#save-room').click();assert.match(await page.locator('#room-error').innerText(),/保存失败/);assert.equal(await page.locator('tbody tr').count(),7);
    await page.locator('#cancel-room').click();await page.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem;});checks.push('refresh persistence, auth not persisted and quota failure stays editable without mutating table');
    await page.getByRole('button',{name:'申诉审核与处理',exact:true}).click();await page.getByRole('button',{name:'维持',exact:true}).click();assert.match(await page.locator('.card').innerText(),/维持/);
    await page.getByRole('button',{name:'用户权限管理',exact:true}).click();await page.getByRole('button',{name:'指定为学生管理员',exact:true}).click();assert.match(await page.locator('.card').innerText(),/李同学学生管理员/);
    await page.getByRole('button',{name:'重置密码',exact:true}).first().click();assert.match(await page.locator('.card').innerText(),/已重置/);
    await page.getByRole('button',{name:'停用',exact:true}).first().click();assert.match(await page.locator('.card').innerText(),/已停用/);
    await page.getByRole('button',{name:'本学期次数清零',exact:true}).click();assert.match(await page.locator('.card').innerText(),/已清零/);checks.push('colleague legacy appeals/accounts actions still work unchanged');
    for(const viewport of [{width:1280,height:720},{width:1920,height:1080},{width:768,height:900}]){
      await page.setViewportSize(viewport);const bounds=await page.locator('.side').boundingBox();assert.equal(bounds.height,viewport.height);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    assert.deepEqual(apiRequests,[]);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);checks.push('768/1280/1440/1920 widths; no API requests, browser errors or failed assets');
    console.log(JSON.stringify({passed:checks.length,checks},null,2));
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
