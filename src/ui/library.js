'use strict';
for(const [key,name] of Object.entries(extraStyles))$('style').add(new Option(name,key));
const searchKey=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
function availableName(request){
 const base=request.trim().slice(0,40)||'Mẫu mới';
 const used=new Set([...templates,...saved].map(x=>x.name.toLowerCase()));
 let name=base;
 for(let i=2;used.has(name.toLowerCase());i++){
  const tail=' ('+i+')';name=base.slice(0,40-tail.length)+tail
 }
 return name
}
function showCollection(){
 const container=$('collection'),filter=$('scope').value,q=searchKey($('search').value.trim());
 container.replaceChildren();
 for(const group of [templates,saved]){
  if(group===templates?filter==='saved':filter==='stock')continue;
  for(const val of group){
   if(!searchKey(val.name).includes(q))continue;
   const card=document.createElement('button'),preview=canvas(480,240),name=document.createElement('span');
   card.className='card'+(t.name===val.name?' active':'');
   const ctx=preview.getContext('2d');ctx.scale(.5,.5);
   if(val.thumb){
    const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,960,480);img.src=val.thumb
   }else draw(ctx,val,background(val),null,stats);
   name.textContent=val.name+(group===saved?'  ·  Đã lưu':'');
   card.append(preview,name);container.append(card);
   card.onclick=()=>{$('gallery').close();remember();own=group===saved;apply(val);selectTab('layers')};
  }
 }
 $('found').textContent=container.childElementCount+' mẫu';
 if(!container.childElementCount)container.innerHTML='<p>Không tìm thấy mẫu phù hợp.</p>';
 container.scrollTop=0
}
$('galleryOpen').onclick=()=>{
 $('scope').value='all';$('search').value='';showCollection();$('gallery').showModal();$('search').focus()
};
$('galleryClose').onclick=()=>$('gallery').close();
$('search').oninput=showCollection;$('scope').onchange=showCollection;
$('blank').onclick=()=>{
 $('gallery').close();remember();own=true;
 apply(preset(availableName('Mẫu trống'),'plain','#c9ff5c','#101419',[]));
 selectTab('layers');toast('Chọn Thêm hoặc Nền để bắt đầu. Ctrl+S để lưu.')
};
$('cards').addEventListener('wheel',e=>{
 const bar=$('cards');
 if(bar.scrollWidth>bar.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
   e.preventDefault();bar.scrollLeft+=e.deltaY
 }
},{passive:false});

// Version 1: JSON for plain layouts. Media packages use "OPL1", a uint32 LE
// header length, the same UTF-8 JSON, then the raw bytes of a single image/video.
const mediaTypes=['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm'];
const maxHeader=1024*1024;
function validated(raw){
 const fail=()=>{throw Error('Mẫu không hợp lệ hoặc không được hỗ trợ.')};
 const str=(s,n)=>typeof s==='string'&&s.length<=n?s:fail();
 const one=(s,choices)=>choices.includes(s)?s:fail();
 const color=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)?s:fail();
 const num=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi?n:fail();
 if(!raw||raw.format!=='OpenPanel'||raw.version!==1||!raw.layout)fail();
 const v=raw.layout;
 if(!Array.isArray(v.items)||v.items.length>128)fail();
 const layout=preset(str(v.name,40),one(v.style,[...$('style').options].map(x=>x.value)),color(v.accent),color(v.base),[]);
 layout.fit=one(v.fit,['cover','contain','stretch']);
 layout.shade=num(typeof v.shade==='string'?Number(v.shade):v.shade,0,100);
 for(const n of v.items){
  if(!n||typeof n.show!=='boolean')fail();
  const o=item(one(n.type,Object.keys(definitions)),num(n.x,0,960),num(n.y,0,480),num(n.size,20,240),one(n.style,n.type==='diskstrip'?['mini']:n.type==='disk'?['bar','ring','value','mini','detail']:newMetrics.includes(n.type)?['bar','ring','value','sigil','chip']:['bar','ring','value','sigil']),str(n.text,64));
  o.show=n.show;o.color=n.color===''?'':color(n.color);
  o.font=one(n.font,['Bahnschrift','Segoe UI','Consolas','Arial','Impact']);
  if(o.type==='disk'){
   if(!/^[A-Z]:$/.test(str(n.drive,2)))fail();
   o.drive=n.drive;o.mode=one(n.mode,Object.keys(diskModes));o.unit=one(n.unit,Object.keys(diskUnits))
  }
  if(o.type==='diskstrip'){
   o.width=num(n.width,200,956);o.speed=num(n.speed,10,120);o.dual=n.dual===true;
   o.mode=one(n.mode,Object.keys(diskModes));o.unit=one(n.unit,Object.keys(diskUnits))
  }
  if(newMetrics.includes(o.type))o.unit=one(n.unit||definitions[o.type][1],Object.keys(metricUnits[o.type]));
  layout.items.push(o)
 }
 return layout
}
async function makePackage(layout){
 const documentData={format:'OpenPanel',version:1,layout};
 documentData.layout=validated(documentData);
 const f=layout.style==='media'&&layout.media?await asset('get',layout.media):null;
 if(layout.style==='media'&&!f)throw Error('Tệp nền bị thiếu. Hãy chọn lại nền trước khi xuất.');
 if(!f)return new Blob([JSON.stringify(documentData,null,2)],{type:'application/json'});
 if(!mediaTypes.includes(f.type))throw Error('Định dạng tệp nền không hỗ trợ xuất.');
 documentData.attachment={type:f.type,length:f.size};
 const json=new TextEncoder().encode(JSON.stringify(documentData));
 const prefix=new Uint8Array([79,80,76,49,0,0,0,0]);
 new DataView(prefix.buffer).setUint32(4,json.length,true);
 return new Blob([prefix,json,f],{type:'application/octet-stream'})
}
async function readPackage(file){
 const head=await file.slice(0,8).arrayBuffer();
 const binary=new TextDecoder().decode(head.slice(0,4))==='OPL1';
 const offset=binary?8:0;
 if(binary&&head.byteLength!==8)throw Error('Thiếu đầu tệp.');
 const size=binary?new DataView(head).getUint32(4,true):file.size;
 if(size>maxHeader||size+offset>file.size)throw Error('Kích thước bố cục không hợp lệ.');
 const config=JSON.parse(await file.slice(offset,offset+size).text());
 const layout=validated(config);
 if(binary!==(layout.style==='media'))throw Error('Thiếu tệp nền hoặc sai định dạng.');
 if(!binary)return {layout};
 const a=config.attachment;
 if(!a||!mediaTypes.includes(a.type)||a.length!==file.size-offset-size||a.length<=0)throw Error('Tệp nền không hợp lệ.');
 const name='background.'+a.type.split('/')[1];
 const backgroundFile=new File([file.slice(offset+size)],name,{type:a.type});
 return {layout,backgroundFile}
}
async function importOne(file){
 const {layout,backgroundFile}=await readPackage(file);
 let url='',el=null;
 try{
  if(backgroundFile){
   const film=backgroundFile.type.startsWith('video/');
   el=film?document.createElement('video'):new Image();
   url=URL.createObjectURL(backgroundFile);
   if(film){
    el.muted=true;el.preload='auto';
    await new Promise((ok,fail)=>{
     const timer=setTimeout(()=>fail(Error('Quá thời gian đọc video.')),15000);
     el.onloadeddata=()=>{clearTimeout(timer);ok()};
     el.onerror=()=>{clearTimeout(timer);fail(Error('Video không đọc được.'))};
     el.src=url;
     // Hidden WebViews can defer preload until playback is explicitly requested.
     el.play().catch(fail)
    });
    el.pause()
   }else{el.src=url;await el.decode()}
   layout.media=crypto.randomUUID();layout.file=backgroundFile.name
  }
  layout.name=availableName(layout.name);
  const c=canvas(340,170),ctx=c.getContext('2d');ctx.scale(340/960,170/480);
  draw(ctx,layout,background(layout),el,stats);layout.thumb=c.toDataURL('image/jpeg',.84);
  if(backgroundFile)await asset('put',backgroundFile,layout.media);
  const list=[layout,...saved];
  if(!store('saved',list)){
   if(layout.media)await asset('delete',layout.media);
   throw Error('Không đủ dung lượng.')
  }
  saved=list;return layout
 }finally{if(url)URL.revokeObjectURL(url)}
}
$('importGallery').onclick=$('importNow').onclick=()=>$('templateFile').click();
$('templateFile').onchange=async()=>{
 const files=[...$('templateFile').files];$('templateFile').value='';
 if(!files.length)return;
 if($('gallery').open)$('gallery').close();
 const imported=[],failed=[];
 for(const file of files){
  try{imported.push(await importOne(file))}catch{failed.push(file.name)}
 }
 if(imported.length)library(true);
 toast((imported.length?'Đã nhập '+imported.length+' mẫu vào Đã lưu. Chọn mẫu để áp dụng.':'')+
 (failed.length?'\nKhông nhập được '+failed.length+' tệp. Dùng tệp .openpanel hoặc JSON tương thích.':''))
};
$('exportNow').onclick=async()=>{
 const layout=clone(t);
 try{
  const file=await makePackage(layout);
  const link=document.createElement('a');
  link.download=layout.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+'.openpanel';
  link.href=URL.createObjectURL(file);
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),120000)
 }catch(e){toast(e.message)}
};
let importParts=[];
async function applyPackageOnLaunch(file,sensor){
 // Preserve a draft even across a later restart, without overwriting an existing design.
 const currentLayout=clone(t);
 const same=val=>JSON.stringify(val)===JSON.stringify(currentLayout);
 const backed=saved.some(v=>v.name.startsWith('Bản nháp trước khi nhập')&&same({...v,name:currentLayout.name}));
 const keep=read('draft',null)&&!backed&&![...templates,...saved].some(same);
 if(keep){
  const backup={...currentLayout,name:availableName('Bản nháp trước khi nhập')};
  const list=[backup,...saved];
  if(!store('saved',list))throw Error('Không lưu được bản nháp trước khi nhập.');
  saved=list
 }
 const model=await importOne(file);
 remember();own=true;apply(model);selectTab('layers');
 post('import:ok');toast('Đã lưu và áp dụng “'+model.name+'”');
 if(sensor&&!helperActive&&model.items.some(o=>['cputemp','cpuclock'].includes(o.type)&&o.show&&stats[o.type]==null))post('sensor');
 for(let i=0;i<60&&t.media===model.media&&model.media;i++){
  await new Promise(r=>setTimeout(r,100));
  if(media?.tagName==='VIDEO'&&media.currentTime>0){post('import:playing');break}
 }
}
host?.addEventListener('message',async({data:d})=>{
 if(d.type==='importPart')importParts.push(Uint8Array.from(atob(d.bytes),c=>c.charCodeAt(0)));
 if(d.type==='importDone'){
  const file=new File(importParts,'template.openpanel');importParts=[];
  try{await applyPackageOnLaunch(file,d.sensor)}
  catch(e){post('import:failed');toast('Không thể nhập mẫu. '+e.message)}
 }
});
startStudio();
