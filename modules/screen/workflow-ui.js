/* Local screen validation bench · MIT · TechABJ */
(function(){'use strict';const W=window.ScreenWorkflow,C=window.ScreenCore,api=()=>window.ScreenStudio,t=(z,e)=>document.documentElement.lang.startsWith('en')?e:z,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Clone-only migration review. Never replace the live document or touch undo history.
function wall(dialog,source){
 const shell=document.createElement('section');
 shell.className='display-wall';
 shell.innerHTML=`<div class="wall-title"><div><small>02 / DISPLAY MATRIX</small><h3>${t('一页设计，六块屏幕','One page, six displays')}</h3></div>
 <label>${t('页面','Page')}<select data-wall-page>${source.pages.map((p,i)=>`<option value="${i}">${E(p.name)}</option>`).join('')}</select></label>
 <label>${t('缩放','Scaling')}<select data-wall-mode><option value="contain">${t('等比居中','Fit')}</option><option value="stretch">${t('拉伸','Stretch')}</option><option value="keep">${t('保留像素','Keep pixels')}</option></select></label>
 <label>${t('方向','Orientation')}<select data-wall-rot><option value="0">0°</option><option value="1">90°</option></select></label></div>
 <p>${t('对照图按逻辑尺寸等比缩放。橙框标出问题区域，点击问题回到原稿定位。仅作布局估算，图像显示占位符，字形和颜色以设备为准。','Logical-size previews. Amber outlines mark issues. Select an issue to inspect its source. Layout estimates only. Images are placeholders. Verify fonts and colors on hardware.')}</p>
 <div class="wall-grid"></div>`;
 dialog.querySelector('header').after(shell);
 const get=k=>shell.querySelector('[data-wall-'+k+']');
 get('rot').value=String(source.device.rotation%2);
 function draw(){
  const pageIndex=+get('page').value, mode=get('mode').value,rotation=+get('rot').value;
  const grid=shell.querySelector('.wall-grid');grid.replaceChildren();
  for(const [display,spec] of Object.entries(C.DISPLAYS)){
   const card=document.createElement('article');card.className='wall-tile';grid.append(card);
   try{
    const p=W.migrate(source,{...source.device,display,rotation,depth:spec.depth},mode);
    const page=p.pages[pageIndex],{width,height}=C.dimensions(p);
    const issues=W.audit(p).issues.filter(i=>i.page===page.id),flagged=new Set(issues.map(i=>i.node));
    const color=v=>C.quantize(v,spec.depth);
    const shapes=page.nodes.filter(n=>!n.hidden).map(n=>{
     const {x,y,w,h}=n,ink=color(n.color),bg=color(n.fill);
     const text=n.type==='image'?'IMG':n.type==='value'?String(n.value)+n.unit:n.text;
     const font=Math.max(5,n.fontSize*8),short=String(text||'').slice(0,Math.max(1,Math.floor(w/(font*.55))));
     const shape=n.type==='circle'?`<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2}" ry="${h/2}" fill="${bg}"/>`:
     n.type==='line'?`<path d="M0 0L${w} ${h}" stroke="${ink}"/>`:
     `<rect width="${w}" height="${h}" rx="${n.radius}" fill="${['text','value'].includes(n.type)?'none':bg}"/>`;
     const frac=Math.max(0,Math.min(1,(n.value-n.min)/(n.max-n.min||1)));
     return `<g transform="translate(${x} ${y})">${shape}${n.type==='progress'?`<rect width="${w*frac}" height="${h}" fill="${ink}"/>`:''}${['button','text','value','image'].includes(n.type)?`<text x="${w/2}" y="${h/2}" dominant-baseline="middle" text-anchor="middle" fill="${ink}" font-size="${font}">${E(short)}</text>`:''}${flagged.has(n.id)?`<rect width="${w}" height="${h}" fill="none" stroke="#ff994d" stroke-width="2"/>`:''}</g>`;
    }).join('');
    const bytes=Math.ceil(width*height*spec.depth/8);
    card.innerHTML=`<strong>${spec.driver} · ${width} × ${height}</strong>
    <svg viewBox="0 0 ${width} ${height}" aria-label="${E(spec.name)}" role="img"><rect width="${width}" height="${height}" fill="${color(page.background)}"/>${shapes}</svg>
    <small>${spec.depth} bit · ${(bytes/1024).toFixed(1)} KiB ${t('整帧','full frame')} · ${issues.length} ${t('项提示','issues')}</small>
    <div class="wall-issues">${issues.slice(0,4).map(i=>`<button data-wf-page="${E(page.id)}" data-wf-node="${E(i.node)}">${E(i.name||page.name)} · ${E(t(i.zh,i.en))} ↗</button>`).join('')}${issues.length>4?'<small>+ '+(issues.length-4)+'</small>':''}</div>`;
   }catch{card.textContent=spec.name+' · '+t('无法迁移，请核对尺寸或颜色设置。','Cannot migrate. Check size and color settings.');}
  }
 }
 shell.addEventListener('change',draw);draw();
}

function open(){document.querySelector('#screen-workflow')?.remove();const d=document.createElement('dialog');d.id='screen-workflow';d.className='screen-tools-dialog';const p=api().getProject(),r=W.audit(p),english=document.documentElement.lang.startsWith('en');
 d.innerHTML=`<header><div><small>${t('从设计到验收','DESIGN → ACCEPTANCE')}</small><h2>${t('屏幕验证台','Screen validation bench')}</h2></div><button data-wf="close" aria-label="${t('关闭','Close')}">×</button></header><p>${t('先检查页面能否走通，再注入边界数值观察显示，最后编译与实物核对。这里的输入只影响预览，不会写入设备或改变导出程序。','Trace page navigation, inject boundary values, then compile and test hardware. These inputs affect only preview; they do not change generated firmware or send device commands.')}</p>
 <section class="wf-flow">${r.pages.map((pg,i)=>`<article><b>${i===0?'⌂ ':''}${E(pg.name)}</b><div>${r.edges.filter(e=>e.from===pg.id).map(e=>`<span>${E(e.label||'→')} → ${E(r.pages.find(p=>p.id===e.to)?.name)}</span>`).join('')||t('无页面跳转','No page link')}</div></article>`).join('')}</section>
 <section><h3>${t('静态验收','Static checks')} · ${r.logical.width} × ${r.logical.height}</h3><p>${t('文字高度为近似估算，请同时查看实际预览。','Text height is an estimate; also inspect the actual preview.')}</p><ul class="wf-issues">${r.issues.map(i=>`<li><button data-wf-node="${E(i.node)}" data-wf-page="${E(i.page)}">${E(i.pageName)}${i.name?' / '+E(i.name):''}</button> ${E(english?i.en:i.zh)}</li>`).join('')||`<li>✓ ${t('本轮检查未发现几何或链接问题。','No geometry or link issue found by these checks.')}</li>`}</ul></section>
 <section><h3>${t('传感器输入与边界测试','Sensor inputs & boundary tests')}</h3><p>${t('绑定信号','Bound signals')}: ${E(r.bindings.join(', ')||'—')} · ${t('设备刷新周期','Device refresh interval')}: ${r.refreshMs} ms</p><div class="wf-inputs"><label>${t('温度','Temperature')} <input name="temperature" type="number" min="-100" max="200" step="0.1" value="24.5"></label><label>${t('电量 %','Battery %')} <input name="battery" type="number" min="0" max="100" value="82"></label><label>${t('计数','Counter')} <input name="counter" type="number" min="0" max="1000000" value="12"></label></div><div class="actions"><button data-wf="apply">${t('静态注入并查看','Apply static inputs & inspect')}</button><button data-wf="low">${t('低电量边界：0%','Low battery: 0%')}</button><button data-wf="high">${t('上边界：100%','Upper boundary: 100%')}</button><button data-wf="demo">${t('恢复示例信号','Restore demo signals')}</button></div></section>
 <section><h3>${t('下一步的成品验收','Next: accept a real device')}</h3><ol><li>${t('导出项目备份；修改屏幕尺寸时选择等比留边、拉伸或保留像素。所有变更可撤销。','Export a project backup; choose proportional fit, stretch or keep pixels when changing displays. Changes can be undone.')}</li><li>${t('编译导出的 Arduino 工程，记录板型、核心、库、引脚和刷新周期。','Compile the Arduino export; record board, core, libraries, pins and refresh interval.')}</li><li>${t('用串口 page / tap 命令验证每条页面路径；接入真实触摸控制器后再验收触摸。','Verify every navigation path with serial page / tap commands; accept touch after integrating a physical touch controller.')}</li><li>${t('用真实传感器替换示例输入，检查断开、上下限、刷新闪烁和重启恢复。','Replace demo inputs with real sensors; check disconnects, limits, flicker and restart behavior.')}</li></ol></section><div class="actions"><button data-wf="report">${t('导出验证报告 JSON','Export validation report JSON')}</button></div><p role="status" data-wf-status></p>`;
 document.body.append(d);wall(d,p);d.showModal();d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;try{if(b.dataset.wfPage){api().inspect(b.dataset.wfPage,b.dataset.wfNode);d.close();return;}const action=b.dataset.wf;if(action==='close')d.close();if(action==='apply'||action==='low'||action==='high'){const v=Object.fromEntries(['temperature','battery','counter'].map(k=>[k,Number(d.querySelector('[name='+k+']').value)]));if(action==='low')v.battery=0;if(action==='high')v.battery=100;api().setPreviewInputs(W.sample(v));d.close();}if(action==='demo'){api().setPreviewInputs(null);d.close();}if(action==='report'){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({...r,project:p.name},null,2)],{type:'application/json'}));a.href=url;a.download='ZTH-Screen-Validation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);d.querySelector('[data-wf-status]').textContent=t('报告已导出；它不表示真实硬件已验收。','Report exported; it does not certify physical hardware.');}}catch(err){d.querySelector('[data-wf-status]').textContent=err.message;}});
}
function attach(){const h=document.querySelector('.topbar');if(h&&!h.querySelector('[data-workflow-open]')){const b=document.createElement('button');b.dataset.workflowOpen='true';b.textContent=t('验证台 · 页面与输入','Validation · pages & inputs');b.onclick=open;h.append(b);}}
new MutationObserver(attach).observe(document.querySelector('#app'),{subtree:true,childList:true});attach();window.ScreenValidation={open};
})();
