'use strict';
const assert=require('assert/strict'),C=require('./core.js');const checks=[];
function check(name,fn){fn();checks.push(name);console.log('PASS '+name);}
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6dOAAAAAASUVORK5CYII=';
check('Original demo and empty projects have unique valid IDs, independent clones and no external dependencies',()=>{const a=C.newProject(),b=C.newProject({demo:true,language:'en'});assert.equal(a.site.pages.length,1);assert.equal(a.site.pages[0].sections.length,0);assert.equal(b.site.pages.length,2);assert.ok(b.operations.tasks.length&&b.operations.drafts.length);assert.notEqual(a.id,b.id);assert.equal(C.validate(b).settings.language,'en');const cp=C.clone(b);cp.operations.tasks[0].title='changed';assert.notEqual(cp.operations.tasks[0].title,b.operations.tasks[0].title);assert.equal(new Set(Array.from({length:500},()=>C.uid('test'))).size,500);});
check('Strict structure rejects unknown keys, future schema, duplicate IDs, invalid enums and timestamps; semver metadata survives patches',()=>{const base=C.newProject({demo:true});for(const mutate of [p=>p.schema=3,p=>p.extra='private',p=>p.site.script='<script>',p=>p.settings.theme='blue',p=>p.operations.tasks.push(C.clone(p.operations.tasks[0])),p=>p.updatedAt='2026-02-30T12:00:00Z',p=>p.updatedAt='2026-01-01T24:00:00Z',p=>p.producer='latest',p=>p.id='CON',p=>p.operations.drafts[0].tags=['x','x'],p=>p.operations.drafts[0].tags=null]){const p=C.clone(base);mutate(p);assert.throws(()=>C.validate(p));}base.producer='1.0.2';assert.equal(C.validate(base).producer,'1.0.2');base.producer='2.0.0-beta.1';assert.equal(C.validate(base).producer,'2.0.0-beta.1');});
check('Public site is an explicit projection: private tasks, owners and draft bodies never enter it',()=>{const p=C.newProject({demo:true});p.operations.tasks[0].owner='PRIVATE_OWNER_113';p.operations.tasks[0].notes='PRIVATE_NOTE_218';p.operations.drafts[0].body='PRIVATE_DRAFT_773';const out=JSON.stringify(C.publicSite(p));for(const token of ['PRIVATE_OWNER_113','PRIVATE_NOTE_218','PRIVATE_DRAFT_773','operations','tasks','drafts'])assert.ok(!out.includes(token));assert.ok(JSON.stringify(C.validate(p)).includes('PRIVATE_DRAFT_773'));});
check('Hostname and links constrain schemes, credentials, private hosts, ports and actual page/fragment targets',()=>{assert.equal(C.domain('例子.测试'),'xn--fsqu00a.xn--0zwm56d');assert.equal(C.domain('EXAMPLE.COM'),'example.com');for(const host of ['https://example.com','localhost','127.0.0.1','192.168.2.1','studio.local','node.internal','example.com/path','a@b.com','example.com:443'])assert.throws(()=>C.domain(host));for(const l of ['javascript:alert(1)','data:text/html,x','https://localhost/x','https://example.com:444/','https://u:p@example.com','https://example.com/%00','index.html onclick=evil','../index.html'])assert.throws(()=>C.link(l,'test'));for(const l of ['https://example.com/','mailto:hello@example.com','tel:+12345678','./index.html#section_1'])assert.equal(C.link(l,'test'),l);const p=C.newProject({demo:true});p.site.pages[0].sections[0].link='notes.html#'+p.site.pages[1].sections[0].id;assert.ok(C.validate(p));p.site.pages[0].sections[0].link='notes.html#missing';assert.throws(()=>C.validate(p));p.site.pages[0].sections[0].link='missing.html';assert.throws(()=>C.validate(p));});
check('Exactly one index, bounded page/items and Windows-safe names, real dates and basePath',()=>{const p=C.newProject();p.site.basePath='/site-demo/';assert.equal(C.validate(p).site.basePath,'/site-demo/');for(const mutate of [x=>x.site.basePath='/a/b/',x=>x.site.pages[0].slug='home',x=>x.site.pages.push({...C.clone(x.site.pages[0]),id:'page_other'}),x=>x.site.pages.push({id:'p2',slug:'con',title:'x',nav:true,sections:[]}),x=>x.site.pages[0].sections=Array.from({length:31},()=>C.section())]){const q=C.clone(p);mutate(q);assert.throws(()=>C.validate(q));}const t=C.newProject({demo:true});t.operations.tasks[0].due='2024-02-29';assert.ok(C.validate(t));t.operations.tasks[0].due='2025-02-29';assert.throws(()=>C.validate(t));});
check('Images require allowed MIME/base64 signatures, bounded decoded bytes and valid image references',()=>{const p=C.newProject();p.site.assets=[{id:'asset_one',name:'tiny.png',mime:'image/png',data:png,alt:'Original test pixel'}];p.site.pages[0].sections=[C.section('hero','Title','Body')];p.site.pages[0].sections[0].image='asset_one';assert.ok(C.validate(p));assert.throws(()=>C.magic(png,'image/jpeg','x'));assert.throws(()=>C.magic(png,'image/svg+xml','x'));assert.throws(()=>C.magic('not base64','image/png','x'));p.site.pages[0].sections[0].image='missing';assert.throws(()=>C.validate(p));const huge=Buffer.alloc(C.LIMITS.asset+1).toString('base64');assert.throws(()=>C.magic(huge,'image/png','x'));});
check('Project size uses UTF-8 bytes, not character count, and history is bounded with proper redo invalidation',()=>{const p=C.newProject();p.operations.drafts=Array.from({length:180},(_,i)=>({id:'draft_'+i,title:'t',body:'中'.repeat(64000),tags:[],updatedAt:p.updatedAt}));assert.ok(JSON.stringify(p).length<C.LIMITS.json);assert.throws(()=>C.validate(p),/PROJECT_LIMIT/);const a=C.newProject(),h=new C.History(a);for(let i=0;i<35;i++){a.name='Workspace '+i;h.push(a);}assert.ok(h.entries.length<=30);assert.equal(h.undo().name,'Workspace 33');assert.equal(h.redo().name,'Workspace 34');h.undo();a.name='New branch';h.push(a);assert.equal(h.canRedo,false);});
check('Schema1 migrates without mutating its original; schema2 preserves all private workspace and public site data',()=>{const old=C.newProject({demo:true});old.schema=1;old.producer='1.0.0';delete old.workspace;for(const t of old.operations.tasks)delete t.target;const bytes=JSON.stringify(old),m=C.validate(old);assert.equal(m.schema,2);assert.equal(m.producer,'1.0.0');assert.deepEqual(m.workspace,C.emptyWorkspace());assert.deepEqual(m.operations.tasks[0].target,{kind:'none',ref:''});assert.equal(JSON.stringify(old),bytes);assert.deepEqual(C.validate(JSON.stringify(m)),m);const p=C.newProject({demo:true});p.workspace.brief='PRIVATE_BRIEF';p.workspace.acceptance='PRIVATE_ACCEPTANCE';p.workspace.bom[0].notes='PRIVATE_BOM';p.workspace.resources[0].notes='PRIVATE_RESOURCE';const publicText=JSON.stringify(C.publicSite(p));for(const word of ['PRIVATE_BRIEF','PRIVATE_ACCEPTANCE','PRIVATE_BOM','PRIVATE_RESOURCE','workspace','target'])assert.ok(!publicText.includes(word));assert.deepEqual(C.validate(JSON.stringify(p)),p);});
check('Workspace bounds, finite BOM totals, strict task targets and private resources reject malformed input',()=>{const base=C.newProject({demo:true});base.workspace.bom[0].quantity=2.5;base.workspace.bom[0].unitCost=12.8;base.workspace.bom[0].status='ready';assert.equal(C.bomTotals(base).total,32);assert.equal(C.bomTotals(base).ready,1);for(const mutate of [p=>p.workspace.extra='x',p=>p.workspace.brief='x'.repeat(20001),p=>p.workspace.bom[0].quantity=-1,p=>p.workspace.bom[0].unitCost=Infinity,p=>p.workspace.bom[0].quantity='2',p=>p.workspace.bom[0].link='mailto:person@example.com',p=>p.workspace.bom[0].status='bought',p=>p.workspace.resources[0].kind='execute',p=>p.workspace.resources.push(C.clone(p.workspace.resources[0])),p=>p.operations.tasks[0].target={kind:'shell',ref:''},p=>p.operations.tasks[0].target={kind:'none',ref:'some_ref'},p=>p.operations.tasks[0].target={kind:'site',ref:'../bad'},p=>delete p.workspace]){const p=C.clone(base);mutate(p);assert.throws(()=>C.validate(p));}});
check('Embedded screen uses the bundled strict ScreenCore, bounded bytes and full project roundtrip',()=>{const Screen=require('./modules/screen/core.js'),p=C.newProject();p.workspace.screen=Screen.newProject();const round=C.validate(JSON.stringify(p));assert.deepEqual(round.workspace.screen,Screen.validate(p.workspace.screen));assert.ok(!JSON.stringify(C.publicSite(round)).includes('zth-screen-project'));const bad=C.clone(p);bad.workspace.screen.pages[0].nodes[0].w=-1;assert.throws(()=>C.validate(bad));const oversized=C.clone(p);oversized.workspace.screen.name='中'.repeat(5*1024*1024);assert.throws(()=>C.validate(oversized),/SCREEN_LIMIT/);});
console.log(JSON.stringify({passed:true,checks:checks.length}));

// Embedded screen exports must remain extractable on every supported desktop OS.
for(const file of ['CON','nested/nul.txt','COM1.h','folder/trailing.','space ','a?b','a|b']) {
 require('node:assert/strict').throws(()=>require('./modules/screen/core.js').zip({[file]:'fixture'}),/Unsafe output path/);
}
console.log('PASS Embedded screen rejects Windows device names and invalid archive paths');
check('Embedded Academy UI, origin and native writer agree on archive producer',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const read=f=>fs.readFileSync(path.join(__dirname,'modules/academy',f),'utf8');
 const {version}=JSON.parse(read('ORIGIN.json'));
 assert.match(version,/^\d+\.\d+\.\d+$/);
 assert.ok(read('academy.js').includes("PRODUCER='"+version+"'"));
 assert.ok(read('store.cjs').includes("const producerVersion = '"+version+"';"));
});
check('Vision cell: registration, background rejection, voting, bin and miss',()=>{
 const R=require('./modules/robotics/core.js'),V=R.vision;
 const fit=V.register(V.marks.slice(0,3));
 assert.ok(fit.valid&&fit.error<1e-6);
 assert.equal(V.register([[0,0],[120,120],[240,240]]),null);
 assert.equal(V.register([[60,32],...V.marks.slice(1,3)]).valid,false);
 const pixels=new Uint8ClampedArray(20*20*4);
 assert.equal(V.segment(pixels,20,20,50),null);
 for(let i=0;i<400;i++)pixels[i*4]=255;
 const sample=V.segment(pixels,20,20,50);
 assert.deepEqual(sample.center,[10,10]);
 const training=['A','A','B'].map((label,i)=>({label,features:[1-i*.2,1]}));
 assert.equal(V.classify(training,sample.features,3).votes,2);
 assert.equal(V.classify(training,sample.features,2),null);
 for(const [label,offset] of [['A',0],['B',0],['A',60]]){
  const s=R.create('arm'),real=V.table([308,182]),est=fit.map([308,182]);
  est[0]+=offset;
  V.pickMission(s,real,est,label);
  for(let i=0;i<100&&s.running;i++)R.step(s,.2);
  assert.equal(s.status,offset?'grasp-missed':'complete');
  if(!offset)assert.ok(Math.abs(s.object.x-(label==='A'?.31:.53))<.02);
 }
});
