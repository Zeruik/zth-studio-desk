(function(root){
'use strict';
const C=root.ScreenCore,L=root.ZthLabels;
const t=(z,e)=>document.documentElement.lang.startsWith('en')?e:z;
const demo={format:'zth-pick',version:1,source:'yolox',name:'banana',score:.8,mode:'plane',practice:true,target:[524.4,188.6],bin:'A',error:1.2,angle:0};
function signals(ticket){
 const r=L.validateTicket(ticket);
 return {pickX:r.target[0],pickZ:r.target[1],confidence:r.score===null?-1:Math.round(r.score*100),residual:r.error,bin:r.bin==='A'?1:2};
}
function make(ticket,device){
 const r=L.validateTicket(ticket),v=signals(r),p=C.newProject();
 p.device=C.clone(device);p.settings.demo=false;p.name='Vision · '+r.name;
 const {width:w,height:h}=C.dimensions(p),small=h<90||w<150;
 const fields=[['X mm','pickX'],['Z mm','pickZ'],['Score %','confidence'],['Err mm','residual'],['A1 B2','bin']];
 p.pages=fields.map(([name])=>({id:C.uid('page'),name,background:'#102534',nodes:[]}));
 fields.forEach(([name,key],i)=>{
  const page=p.pages[i],next=p.pages[(i+1)%5],font=small?1:Math.max(1,Math.min(4,Math.floor(w/54),Math.floor(h/44)));
  const add=(type,opt)=>page.nodes.push({...C.makeNode(type),...opt});
  const line=Math.min(32,Math.floor(h/3)),gap=small?0:4;
  add('text',{x:2,y:gap,w:w-4,h:line,fontSize:small?1:2,text:(r.practice?'SIM ':'')+name,color:'#8ce8c6'});
  add('value',{x:2,y:line+gap,w:w-4,h:h-2*line-2*gap,fontSize:font,binding:key,min:-100,max:1000,value:v[key],unit:'',decimals:['confidence','bin'].includes(key)?0:1,color:'#f6ca72'});
  add('button',{x:2,y:h-line,w:w-4,h:line,radius:3,fontSize:1,event:'view_'+i,text:i===4?'Home':'Next >',target:next.id,fill:'#215f62'});
 });
 return C.validate(p);
}
function open(){
 const d=document.createElement('dialog');d.className='screen-tools-dialog';d.id='vision-screen';
 d.innerHTML='<header><h2>'+t('视觉分拣屏','Vision display')+'</h2><button data-p="close">×</button></header><p>'+t('读取视觉工作站导出的 ZTH-pick.json。先预览，再生成可编辑的五页工程。不会连接机械臂或串口。','Open a ZTH-pick.json ticket. Preview and create five editable pages. No robot or serial connection.')+'</p><input type="file" accept=".json"><div class="actions"><button data-p="demo">'+t('载入演示','Demo')+'</button><button data-p="build">'+t('生成五页工程','Create five pages')+'</button><button data-p="preview">'+t('试播到当前工程','Preview on project')+'</button><button data-p="save">'+t('导出串口示例','Save serial example')+'</button></div><canvas width="720" height="280" style="width:100%;height:auto;border-radius:14px"></canvas><p role="status"></p><pre></pre><p>'+t('X 和 Z 单位为毫米，分数 −1 表示手工框，误差为标定检查值。料箱 A 对应 1，B 对应 2。生成后可在编辑器修改布局、接线与分辨率，再导出代码。','X and Z are in mm. Score −1 means manual. Error is the calibration residual. A = 1, B = 2. Edit layout, wiring and resolution before exporting code.')+'</p>';
 document.body.append(d);d.showModal();let current,serial;
 const info=d.querySelector('[role=status]'),canvas=d.querySelector('canvas'),g=canvas.getContext('2d');
 function update(data){
  current=null;serial='';d.querySelector('pre').textContent='';g.clearRect(0,0,720,280);
  try{
   current=L.validateTicket(data);const s=signals(current);
   serial=Object.entries(s).map(([key,value])=>'value '+key+' '+value).join('\n')+'\npage 0\n';
   d.querySelector('pre').textContent=serial;
   info.textContent=t('只更新屏幕数字。先发送数值，再切换到首页。','Display values only. Send values then select page zero.');
   g.fillStyle='#102534';g.fillRect(0,0,720,280);g.fillStyle='#96edcf';g.font='bold 22px system-ui';
   g.fillText((current.practice?'SIM / ':'')+current.name+'  →  '+current.bin,32,48,650);
   g.fillStyle='#fff';g.font='bold 38px system-ui';g.fillText('X '+s.pickX.toFixed(1)+'    Z '+s.pickZ.toFixed(1)+'  mm',32,125,640);
   g.fillStyle='#f6ca72';g.font='24px system-ui';g.fillText((s.confidence<0?'MANUAL':s.confidence+'%')+'    Δ '+s.residual.toFixed(2)+' mm    '+current.mode,32,193);
   g.fillStyle='#2a4652';g.fillRect(32,222,656,12);g.fillStyle='#96edcf';g.fillRect(32,222,656*Math.max(0,s.confidence)/100,12);
  }catch{info.textContent=t('交接单无效，请检查版本、坐标和标定结果。','Invalid ticket. Check version, coordinates and calibration.');}
 }
 d.querySelector('input').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{update(f.size<16384?JSON.parse(await f.text()):null)}catch{update(null)}};
 d.onclick=e=>{
  const key=e.target.dataset.p;if(key==='close')d.close();if(key==='demo')update(demo);
  if(!current)return;
  if(key==='build'&&confirm(t('替换当前画布？可撤销。请先导出重要项目。','Replace canvas? Undo is available. Back up important work.'))){root.ScreenStudio.setProject(make(current,root.ScreenStudio.getProject().device));d.close();}
  if(key==='preview'){root.ScreenStudio.setPreviewInputs(signals(current));d.close();}
  if(key==='save'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([serial]));a.download='vision-values.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);}
 };
 d.onclose=()=>d.remove();update(demo);
}
root.PickScreen={make,signals,demo,open};
if(root.MutationObserver){
 const attach=()=>{const bar=document.querySelector('.topbar');if(!bar||bar.querySelector('[data-pick-screen]'))return;const b=document.createElement('button');b.dataset.pickScreen='yes';b.textContent=t('视觉分拣屏','Vision display');b.onclick=open;bar.append(b)};
 new MutationObserver(attach).observe(document.querySelector('#app'),{childList:true,subtree:true});attach();
}
})(globalThis);
