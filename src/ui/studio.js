'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],host=window.chrome?.webview;
const post=m=>host?.postMessage(m),clone=structuredClone;
const paths={
 next:'M9 5l7 7-7 7',
 disk:'M5 4h14l3 10v5H2v-5z M2 14h20 M6 16.5h1m3 0h1',
 tray:'M4 15v5h16v-5 M12 3v12m-5-5 5 5 5-5',save:'M4 3h12l5 5v13H3V3z M8 3v6h8V3 M7 21v-8h10v8',
 play:'M6 4v16l14-8z',stop:'M5 5h14v14H5z',undo:'M9 5l-5 5 5 5 M4 10h10a6 6 0 0 1 6 6v2',
 redo:'M15 5l5 5-5 5 M20 10H10a6 6 0 0 0-6 6v2',download:'M4 19h16 M12 3v12m-5-5 5 5 5-5',
 reset:'M3 4v6h6 M4 9a9 9 0 1 1 1 9',layers:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 image:'M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M15 8h1v1h-1z',screen:'M2 4h20v13H2z M12 17v4m-5 0h10',
 plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19 19 5',text:'M5 8V4h14v4 M12 4v16m-4 0h8',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',date:'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4',
 temp:'M9 14V6a3 3 0 1 1 6 0v8a5 5 0 1 1-6 0 M12 10v8',bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
 cpu:'M5 5h14v14H5z M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 chip:'M3 5h18v13H3zM16 18v2H7v-2 M15 11.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 ram:'M2 6h20v10H2zM6 10v2m4-2v2m4-2v2m4-2v2M5 16v3m5-3v3m5-3v3m4-3v3',
 eye:'M2 12Q12-3 22 12Q12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 off:'M3 3l18 18M2 12q2-3 4-4m3-2q7-2 13 6l-3 4M2 12q6 9 14 6',
 delete:'M3 6h18 M6 6l1 15h10l1-15 M9 6V3h6v3 M10 10v7m4-7v7',up:'M5 13l7-7 7 7 M12 6v14'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
all('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
const read=(key,init)=>{try{return JSON.parse(localStorage.getItem(key))??init}catch{return init}};
let pendingVolumes=!read('draft',null),t=read('draft',clone(templates[0])),saved=read('saved',[]),cfg=read('device',{light:95,flip:180,fps:5});
let idx=-1,media=null,objectURL='',back=background(t),stats={},boxes=[],drag=null,tab='layers',own=false;
let state='off',port='',historyBack=[],future=[],error='',notice,serial=0;
const g=$('screen').getContext('2d',{alpha:false}),ov=$('overlay').getContext('2d'),out=canvas(),og=out.getContext('2d',{alpha:false});
const current=()=>t.items[idx];
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(notice);notice=setTimeout(()=>$('toast').hidden=true,4200)}
function store(key,val){try{localStorage.setItem(key,JSON.stringify(val));return true}catch{toast('Không đủ chỗ lưu. Hãy bớt mẫu hoặc giảm dung lượng.');return false}}
function persist(){if(!pendingVolumes)store('draft',t);store('device',cfg);$('undo').disabled=!historyBack.length;$('redo').disabled=!future.length}
function remember(){pendingVolumes=false;historyBack.push(clone(t));if(historyBack.length>60)historyBack.shift();future=[]}
function change(fn){const prev=current();remember();fn();if(current()!==prev)openGroup=groupOf(current());refresh()}
function restore(from,to){if(!from.length)return;to.push(clone(t));apply(from.pop())}
function apply(val){t=clone(val);idx=-1;openGroup=null;refresh();$('list').scrollTop=0;loadMedia();cards()}
$('undo').onclick=()=>restore(historyBack,future);$('redo').onclick=()=>restore(future,historyBack);
function render(){
 boxes=draw(g,t,back,media,stats);ov.clearRect(0,0,960,480);
 const o=current(),b=boxes[idx];
 if(tab==='layers'&&o&&b){
   ov.strokeStyle='#ffffffba';ov.lineWidth=1.6;ov.setLineDash([6,4]);ov.strokeRect(o.x-b.w/2,o.y-b.h/2,b.w,b.h);
   if(drag){ov.strokeStyle='#cefc65';if(o.x===480)ov.strokeRect(480,0,0,480);if(o.y===240)ov.strokeRect(0,240,960,0)}
 }
 if(tab==='bg')paintBase($('backdrop').firstChild.getContext('2d'),t,back,media)
}
if(![2,5,10,15,20,24,30].includes(+cfg.fps))cfg.fps=5;
let jpegIndex=0,jpegProbe=0;
const qualitySteps=[.93,.83,.69,.52,.37,.2,.1,.04];
function jpeg(){
 og.save();if(+cfg.flip===180){og.translate(960,480);og.rotate(Math.PI)}
 og.drawImage($('screen'),0,0);og.restore();
 if(state!=='live'||cfg.fps<=10||jpegProbe++%cfg.fps===0)jpegIndex=0;
 for(let i=jpegIndex;i<qualitySteps.length;i++){
  const data=out.toDataURL('image/jpeg',qualitySteps[i]).split(',')[1];
  if(data.length<=68264){
   jpegIndex=data.length<45500?Math.max(0,i-1):i;
   return data
  }
 }
 return ''
}
let last=0,nextFrame=0,usbFps=0,holding=false;
function tick(){
 if(projecting){setTimeout(tick,100);return}
 const now=performance.now();
 const scrolling=t.items.some(o=>o.show&&o.type==='diskstrip'&&stripGeometry(o,drives.length,0).scroll);
 if(scrolling||media?.tagName==='VIDEO'||media?.animated||now-last>=1000||state==='live'){
  render();last=now;
  if(state==='live'){const data=jpeg();if(data)post('jpg:'+data);else toast('Ảnh vượt giới hạn 50 KB của màn hình.')}
 }
 if(state==='live'){
  nextFrame=Math.max(now,nextFrame)+1000/cfg.fps;
  setTimeout(tick,Math.max(1,nextFrame-performance.now()))
 }else setTimeout(tick,scrolling?50:media?80:250)
}
function selectTab(name){
 tab=name;all('[data-tab]').forEach(el=>{el.classList.toggle('active',name===el.dataset.tab);$(el.dataset.tab).hidden=name!==el.dataset.tab});render()
}
all('[data-tab]').forEach(el=>el.onclick=()=>selectTab(el.dataset.tab));
function refresh(){
 back=background(t);list();edit();
 for(const k of ['base','style','accent','shade','fit'])$(k).value=t[k];
 for(const k of ['light','flip','fps'])$(k).value=cfg[k];
 $('lightOut').value=cfg.light+'%';$('shadeOut').value=t.shade+'%';
 $('filename').textContent=t.file||'JPG, PNG, GIF, WebP, MP4 hoặc WebM';
 persist();render()
}
function btn(k,title,fn){
 const b=document.createElement('button');b.className='icon';b.innerHTML=icon(k);b.title=title;
 b.onclick=e=>{e.stopPropagation();fn()};return b
}
const layerGroups=[
 {id:'disk',title:'Ổ đĩa',icon:'disk',types:['disk','diskstrip']},
 {id:'cpu',title:'CPU',icon:'cpu',types:['cpu','cpuclock','cputemp']},
 {id:'gpu',title:'GPU',icon:'chip',types:['gpu','gpuclock','temp','watts','vram']},
 {id:'ram',title:'RAM',icon:'ram',types:['ram','ramclock']},
 {id:'time',title:'Ngày và giờ',icon:'time',types:['time','date']},
 {id:'text',title:'Văn bản',icon:'text',types:['text']}
];
const groupOf=o=>layerGroups.find(group=>group.types.includes(o?.type));
let openGroup=null;
function select(i){
 idx=i;openGroup=groupOf(current());list();edit();render();
 $('list').querySelector('.row.active')?.scrollIntoView({block:'nearest'})
}
function layerRow(i){
 const o=t.items[i],def=definitions[o.type],el=document.createElement('div');
 const name=o.type==='disk'?'Ổ '+o.drive+'  ·  '+diskModes[o.mode]:o.text||def[0];
 el.className='row'+(i===idx?' active':'')+(!o.show?' off':'');
 el.dataset.layer=i;
 const pick=document.createElement('button');
 pick.className='pick';pick.innerHTML=icon(def[2])+'<span></span>';
 pick.querySelector('span').textContent=name;pick.title=name;
 pick.onclick=()=>select(i);
 const eye=btn(o.show?'eye':'off',o.show?'Ẩn':'Hiện',()=>change(()=>o.show=!o.show));
 eye.setAttribute('aria-label',eye.title+' '+name);
 el.append(pick,eye);return el
}
function list(){
 // Group only the controls. Canvas order and editing still use the original item index.
 const root=$('list'),groups=new Map(),fragment=document.createDocumentFragment();
 const focus=document.activeElement.closest('[data-layer]');
 const focusSelector=focus?'[data-layer="'+focus.dataset.layer+'"] .'+document.activeElement.className:null;
 t.items.forEach((o,i)=>{
  const key=groupOf(o)??i;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(i)
 });
 for(const [group,indices] of groups){
  if(indices.length===1){fragment.append(layerRow(indices[0]));continue}
  const header=document.createElement('button'),sub=document.createElement('div');
  header.className='groupHead';header.dataset.group=group.id;
  header.innerHTML=icon(group.icon)+'<span class="grow">'+group.title+'</span><span class="count">'+indices.length+'</span>'+icon('next');
  sub.id='group-'+group.id;sub.className='subLayers';
  header.setAttribute('aria-controls',sub.id);
  header.classList.toggle('selected',indices.includes(idx));
  sub.append(...indices.map(layerRow));
  header.onclick=()=>{
   openGroup=openGroup===group?null:group;
   syncGroups();
   if(!sub.hidden){
    // Reveal as many rows as fit, leaving the group toggle in reach.
    const bounds=root.getBoundingClientRect();
    const overflow=sub.getBoundingClientRect().bottom-bounds.bottom;
    root.scrollTop+=Math.min(header.getBoundingClientRect().top-bounds.top,Math.max(0,overflow))
   }
   header.scrollIntoView({block:'nearest'})
  };
  fragment.append(header,sub)
 }
 function syncGroups(){
  for(const header of root.querySelectorAll('.groupHead')){
   const expanded=header.dataset.group===openGroup?.id;
   header.setAttribute('aria-expanded',String(expanded));header.nextElementSibling.hidden=!expanded
  }
 }
 root.replaceChildren(fragment);syncGroups();
 if(focusSelector)root.querySelector(focusSelector)?.focus({preventScroll:true})
}
function edit(){
 const box=$('edit'),o=current();
 if(!o){
  box.innerHTML='<h3>Màu nhấn</h3><div class="line" id="swatches"></div><p>Chọn một thành phần trên màn hình để sửa kiểu, vị trí và kích thước.</p>';
  for(const color of ['#c9ff5c','#54e6ce','#56bcff','#ba9bff','#ff87ac','#ff9254']){
   const el=document.createElement('button');
   el.style.cssText='border-radius:50%;padding:0;width:27px;height:27px;background:'+color+(color===t.accent?';outline:1px solid white;outline-offset:3px':'');el.title=color;
   el.onclick=()=>change(()=>t.accent=color);$('swatches').append(el)
  }
  const picker=document.createElement('input');picker.type='color';picker.value=t.accent;picker.title='Chọn màu khác';
  picker.onchange=()=>change(()=>t.accent=picker.value);$('swatches').append(picker);return
 }
 box.innerHTML='<div class="bar"><h3 class="grow">'+definitions[o.type][0]+'</h3></div>'+
 (o.type==='disk'?'<label>Ổ đĩa<select id="drive"></select></label>':'')+
 (o.type==='diskstrip'?'<label>Chiều rộng<output id="widthOut"></output></label><input type="range" min="200" max="956" id="width"><label>Tốc độ cuộn<output id="speedOut"></output></label><input type="range" min="10" max="120" id="speed"><p>Tự cuộn khi các ổ không vừa hàng. Chỉnh cỡ để thay đổi số thẻ nhìn thấy.</p>':'')+
 (['disk','diskstrip'].includes(o.type)?'<label>Chỉ số<select id="mode"></select></label><label>Đơn vị<select id="unit"></select></label><p>Thanh và vòng tròn thể hiện tỷ lệ đã dùng. Màu cam khi đầy từ 90%.</p>':'')+
 (newMetrics.includes(o.type)?'<label>Đơn vị<select id="unit"></select></label>':'')+
 (o.type==='ramclock'?'<p>MT/s là tốc độ RAM đã cấu hình. MHz ước tính bằng một nửa tốc độ DDR.</p>':'')+
 (o.type==='cpuclock'?'<p>Xung trung bình các nhân từ bộ đọc CPU.</p>':'')+
 (o.type==='text'?'<input type="text" id="text" maxlength="64" placeholder="Nhập nội dung">':'')+
 (definitions[o.type][1]?'<label>Kiểu hiển thị<select id="kind"><option value="bar">Thanh ngang</option><option value="ring">Đồng hồ tròn</option><option value="value">Chỉ số</option></select></label>':'')+
 '<label>Cỡ hiển thị<output id="sizeOut"></output></label><input type="range" min="20" max="240" id="size">'+
 '<div class="line"><label>X<input type="number" min="0" max="960" id="x"></label><label>Y<input type="number" min="0" max="480" id="y"></label></div>'+
 '<label>Phông chữ<select id="font"><option>Bahnschrift</option><option>Segoe UI</option><option>Consolas</option><option>Arial</option><option>Impact</option></select></label>'+
 '<div class="line">Màu riêng<button class="sub" id="default">Mặc định</button><input type="color" id="color"></div>';
 box.firstChild.append(btn('up','Đưa lên trên cùng',()=>change(()=>{t.items.splice(idx,1);idx=t.items.push(o)-1})),btn('delete','Xóa thành phần',removeItem));
 if(o.type==='disk'){
   $('kind').add(new Option('Thu gọn','mini'),0);
   $('kind').add(new Option('Chi tiết','detail'));
   driveOptions(o)
 }
 if(['disk','diskstrip'].includes(o.type)){
   for(const [k,opts] of [['mode',diskModes],['unit',diskUnits]]) {
     for(const [v,label] of Object.entries(opts))$(k).add(new Option(label,v));
     $(k).value=o[k];$(k).onchange=()=>{const value=$(k).value;change(()=>o[k]=value)}
   }
 }
 if(newMetrics.includes(o.type)){
  $('kind').add(new Option('Thẻ xung','chip'));
  for(const [v,label] of Object.entries(metricUnits[o.type]))$('unit').add(new Option(label,v));
  $('unit').value=o.unit||definitions[o.type][1];
  $('unit').onchange=()=>{const value=$('unit').value;change(()=>o.unit=value)}
 }
 if(o.type==='diskstrip'){
  for(const k of ['width','speed']){
   const el=$(k),suffix=k==='width'?' px':' px/s';
   el.value=o[k];$(k+'Out').value=o[k]+suffix;
   let fresh=true;
   el.oninput=()=>{
    if(fresh){remember();fresh=false}
    o[k]=+el.value;$(k+'Out').value=o[k]+suffix;
    if(k==='width'){o.x=Math.max(o.width/2,Math.min(960-o.width/2,o.x));$('x').value=o.x}
    render();persist()
   };
   el.onchange=()=>fresh=true
  }
 }
 if($('kind')&&o.type!=='disk')$('kind').add(new Option('Tinh thể','sigil'));
 for(const k of ['text','kind','size','font','color','x','y']){
  const el=$(k);if(!el)continue;
  const key=k==='kind'?'style':k;
  el.value=k==='color'?(o.color||(['time','date'].includes(o.type)?'#ffffff':t.accent)):o[key];
  let fresh=true;
  el.oninput=()=>{
    if(fresh){remember();fresh=false}
    o[key]=el.max&&el.type!=='text'?Math.min(+el.max,Math.max(+el.min,Math.round(+el.value))):el.value;
    $('sizeOut').value=o.size+'%';if(k==='text')list();render();persist()
  };
  el.onchange=()=>{fresh=true;if(k==='x'||k==='y')el.value=o[k]}
 }
 $('sizeOut').value=o.size+'%';$('default').onclick=()=>change(()=>o.color='')
}
function removeItem(){if(idx>=0)change(()=>{t.items.splice(idx,1);idx=-1})}
function pos(e){const r=$('overlay').getBoundingClientRect();return [(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*480/r.height]}
function hit(x,y){return boxes.findLastIndex((b,i)=>b&&Math.abs(x-t.items[i].x)<=b.w/2&&Math.abs(y-t.items[i].y)<=b.h/2)}
function move(x,y){
 const o=current();o.x=Math.min(960,Math.max(0,Math.round(x)));o.y=Math.min(480,Math.max(0,Math.round(y)));
 $('x').value=o.x;$('y').value=o.y;render()
}
$('overlay').onpointerdown=e=>{
 const [x,y]=pos(e),i=hit(x,y);
 if(i>=0)selectTab('layers');select(i);
 if(i<0)return;
 drag={dx:x-current().x,dy:y-current().y,moved:false};$('overlay').setPointerCapture(e.pointerId)
};
$('overlay').onpointermove=e=>{
 const [x,y]=pos(e);$('overlay').style.cursor=drag?'grabbing':hit(x,y)<0?'default':'grab';
 if(!drag)return;
 if(!drag.moved){remember();drag.moved=true}
 const snap=(v,c)=>Math.abs(v-c)<5?c:v;move(snap(x-drag.dx,480),snap(y-drag.dy,240))
};
$('overlay').onlostpointercapture=()=>{drag=null;persist();render()};
window.onkeydown=e=>{
 if($('sourceMode').value!=='dashboard')return;
 if($('dialog').open||$('gallery').open||e.target.matches('input,select'))return;
 if(e.ctrlKey&&['z','y','s'].includes(e.key)){e.preventDefault();$(({z:'undo',y:'redo',s:'save'})[e.key]).click();return}
 if(e.key==='Escape')select(-1);
 if(idx<0)return;
 if(e.key==='Delete')removeItem();
 const delta=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
 if(delta){e.preventDefault();const step=e.shiftKey?10:1;remember();move(current().x+delta[0]*step,current().y+delta[1]*step);persist()}
};
function modal(title,content,ok,fn){
 const dlg=$('dialog');$('title').textContent=title;$('content').replaceChildren(content);$('ok').textContent=ok;
 dlg.returnValue='';dlg.onclose=()=>{if(dlg.returnValue==='ok')fn()};dlg.showModal();content.focus()
}
$('cancel').onclick=()=>$('dialog').close('cancel');
$('add').onclick=()=>{
 const sel=document.createElement('select');
 for(const [k,v] of Object.entries(definitions))sel.add(new Option(v[0],k));
 modal('Thêm thành phần',sel,'Thêm',()=>{
  if(sel.value==='cputemp')return cpuLayer();
  if(sel.value==='disk')return chooseDrive();
  if(sel.value==='diskstrip')return addStrip();
  if(newMetrics.includes(sel.value)){
   const layer=metricItem(sel.value,480,240);
   placeLayer(layer,113,25);
   if(sel.value==='cpuclock'&&stats.cpuclock==null&&!helperActive&&host)post('sensor');
   return
  }
  change(()=>idx=t.items.push(item(sel.value,480,240,100,'bar',sel.value==='text'?'Văn bản mới':''))-1);
  $('edit').scrollIntoView({block:'nearest'});$('text')?.select()
 })
};
function library(isOwn){own=isOwn;cards()}
function cards(){
 const scroll=$('cards').scrollLeft;
 $('presets').classList.toggle('active',!own);$('mine').classList.toggle('active',own);$('cards').replaceChildren();
 if(own&&!saved.length){$('cards').innerHTML='<p style="grid-column:1/5">Chọn “Lưu mẫu” để lưu bố cục đang chỉnh sửa.</p>';return}
 for(const val of own?saved:templates){
  const el=document.createElement('div'),c=canvas(),txt=document.createElement('span');
  el.className='card'+(t.name===val.name?' active':'');el.tabIndex=0;el.role='button';el.style.cursor='pointer';
  if(val.thumb){
    const img=new Image();img.onload=()=>c.getContext('2d').drawImage(img,0,0,960,480);img.src=val.thumb
  }else draw(c.getContext('2d'),val,background(val),null,stats);
  txt.textContent=val.name;el.append(c,txt);
  el.onclick=()=>{remember();apply(val);selectTab('layers')};
  el.onkeydown=e=>{if(e.key==='Enter')el.click()};
  if(own) {
    const del=btn('close','Xóa mẫu',()=>{
     const p=document.createElement('p');p.textContent=val.name;
     modal('Xóa mẫu đã lưu?',p,'Xóa mẫu',()=>{
      saved=saved.filter(o=>o!==val);store('saved',saved);cards();prune()
     })
    });del.classList.add('remove');el.append(del)
  }
  $('cards').append(el)
 }
 $('cards').scrollLeft=scroll;
 const active=$('cards').querySelector('.active');if(active)active.scrollIntoView({block:'nearest',inline:'nearest'})
}
$('presets').onclick=()=>library(false);$('mine').onclick=()=>library(true);
$('reset').onclick=()=>{remember();apply(saved.find(v=>v.name===t.name)||templates.find(v=>v.name===t.name)||templates[0])};
$('save').onclick=()=>{
 const input=document.createElement('input');input.type='text';input.maxLength=40;input.required=true;
 input.value=saved.some(v=>v.name===t.name)?t.name:availableName('Mẫu của tôi '+(saved.length+1));
 modal('Lưu bố cục',input,'Lưu',()=>{
   const name=input.value.trim();if(!name||templates.some(v=>v.name===name))return toast('Hãy chọn tên khác với mẫu có sẵn.');
   const c=canvas(340,170);c.getContext('2d').drawImage($('screen'),0,0,340,170);
   const val={...clone(t),name,thumb:c.toDataURL('image/jpeg',.84)};
   const list=[val,...saved.filter(v=>v.name!==name)];
   if(store('saved',list)){t.name=name;saved=list;library(true);persist();prune();toast('Đã lưu “'+name+'”')}
 });
 input.oninput=()=>$('ok').textContent=saved.some(s=>s.name===input.value.trim())?'Ghi đè':'Lưu';input.oninput();input.select()
};
function db(){
 return new Promise((res,rej)=>{
  const req=indexedDB.open('openpanel-assets',1);req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onerror=()=>rej(req.error);req.onsuccess=()=>res(req.result)
 })
}
async function asset(method,...args){
 const d=await db();
 return new Promise((res,rej)=>{
  const tr=d.transaction('files',method==='get'||method==='getAllKeys'?'readonly':'readwrite');
  const req=tr.objectStore('files')[method](...args);
  tr.oncomplete=()=>{d.close();res(req.result)};tr.onabort=()=>{d.close();rej(tr.error)}
 })
}
async function prune(){
 try{for(const key of await asset('getAllKeys'))if(![t,...historyBack,...future,...saved].some(x=>x.media===key))await asset('delete',key)}catch{}
}
async function loadMedia(){
 const seq=++serial;
 if(media?.pause)media.pause();media=null;
 if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';
 if(!t.media||t.style!=='media'){render();return}
 try{
   const file=await asset('get',t.media);if(seq!==serial)return;
   if(!file)throw Error();
   const film=file.type.startsWith('video/');
   const el=film?document.createElement('video'):new Image();
   objectURL=URL.createObjectURL(file);
   if(film){el.muted=true;el.loop=true;el.src=objectURL;await el.play()}
   else{
    el.src=objectURL;await el.decode();
    if(file.type==='image/gif'&&window.ImageDecoder){
      const decoder=new ImageDecoder({data:await file.arrayBuffer(),type:file.type});
      await decoder.tracks.ready;
      const count=decoder.tracks.selectedTrack.frameCount;
      if(count>1){
       const anim=canvas(el.width,el.height);anim.animated=true;let frame=0;
       const step=async()=>{
        if(seq!==serial){decoder.close();return}
        try{
         const {image}=await decoder.decode({frameIndex:frame});const ctx=anim.getContext('2d');
         ctx.clearRect(0,0,anim.width,anim.height);ctx.drawImage(image,0,0);const delay=image.duration/1000;image.close();
         frame=(frame+1)%count;setTimeout(step,Math.max(30,delay||100))
        }catch{decoder.close()}
       };media=anim;await step();render();return
      }decoder.close()
    }
   }
   if(seq!==serial){if(film)el.pause();return}
   media=el;render()
 }catch(e){if(seq===serial)toast('Không đọc được tệp nền. Thử ảnh JPG hoặc video MP4 H.264. '+e.message)}
}
$('upload').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;$('file').value='';
 const key=crypto.randomUUID();
 try{await asset('put',f,key)}catch{return toast('Không lưu được tệp. Kiểm tra dung lượng trống.')}
 change(()=>{t.media=key;t.file=f.name;t.style='media'});loadMedia()
};
$('backdrop').append(canvas());
for(const k of ['base','style','accent','shade','fit']){
 $(k).onchange=()=>{
  if(k==='style'&&$(k).value==='media'&&!t.media){$(k).value=t.style;$('file').click();return}
  change(()=>t[k]=$(k).value);
  if(k==='style')loadMedia()
 }
}
$('shade').oninput=()=>{$('shadeOut').value=$('shade').value+'%'};
for(const k of ['light','flip','fps'])$(k).oninput=()=>{
 cfg[k]=+$(k).value;persist();$('lightOut').value=cfg.light+'%';
 if(k==='light'&&state==='live')post('light:'+cfg.light);
 if(k==='fps'){nextFrame=0;status()}
 if(projecting)post(projectCommand('update'))
};
$('png').onclick=()=>post('png:'+$('screen').toDataURL().split(',')[1]);
let helperActive=false,helperStarted=0;
function driveOptions(o){
 const sel=$('drive');if(!sel)return;
 sel.replaceChildren();
 if(!drives.some(d=>d.id===o.drive))sel.add(new Option(o.drive+' · Ngoại tuyến',o.drive));
 for(const d of drives)sel.add(new Option(d.id+' · '+capacity(d.total),d.id));
 sel.value=o.drive;
 sel.onchange=()=>change(()=>o.drive=sel.value)
}
function updateDrives(rows){
 const updated=rows.map(d=>d.id).join()!==drives.map(d=>d.id).join();
 drives=rows;
 $('driveCount').value=drives.length+' ổ';
 if(updated){
   templates[0]=volumeTemplate(drives);
   if(pendingVolumes&&rows.length){
     pendingVolumes=false;t=clone(templates[0]);refresh()
   }
   if(current()?.type==='disk')driveOptions(current());
   cards()
 }
}
function addVolume(id){placeLayer(diskItem(id,480,240),92,27)}
function addStrip(){placeLayer(diskStrip(),466,24)}
function placeLayer(layer,halfW,halfH){
 render();let best=Infinity;
 for(let y=448;y>=30;y-=6)for(let x=layer.type==='diskstrip'?480:halfW+4;x<=960-halfW;x+=12){
  let score=0;
  boxes.forEach((b,i)=>{
   if(b)score+=Math.max(0,b.w/2+halfW-Math.abs(t.items[i].x-x))*Math.max(0,b.h/2+halfH-Math.abs(t.items[i].y-y))
  });
  if(score<best){layer.x=x;layer.y=y;best=score}
 }
 change(()=>{idx=t.items.push(layer)-1});
 $('edit').scrollIntoView({block:'nearest'});
 if(best>0)toast('Kéo thành phần đến vị trí phù hợp hoặc thu nhỏ thẻ.')
}
function chooseDrive(){
 const container=document.createElement('div');container.className='drivePicker';
 const strip=document.createElement('label');
 strip.innerHTML='<input type="radio" name="letter" value="all"><span>Tất cả ổ đĩa · Tự cuộn khi đầy hàng</span>';
 container.append(strip);
 const items=drives.map(d=>{
   const row=document.createElement('label'),choice=document.createElement('input');
   choice.type='radio';choice.name='letter';choice.value=d.id;
   const info=document.createElement('span');
   info.textContent=d.id+'   '+capacity(d.free)+' trống / '+capacity(d.total);
   const percent=document.createElement('output');percent.value=Math.round(100*d.used/d.total)+'%';
   row.append(choice,info,percent);container.append(row);return choice
 });
 (items.length<=5&&items.length?(items.find(r=>!t.items.some(o=>o.drive===r.value))||items[0]):strip.firstChild).checked=true;
 modal('Chọn ổ đĩa',container,'Thêm vào bố cục',()=>strip.firstChild.checked?addStrip():addVolume(items.find(r=>r.checked).value))
}
$('storage').onclick=chooseDrive;
function cpuLayer(){
 let found=t.items.findIndex(o=>o.type==='cputemp');
 selectTab('layers');
 if(found>=0){
  if(!t.items[found].show)change(()=>t.items[found].show=true);
 }else{
  render();
  const layer=item('cputemp',480,60,90,'value');
  let best=Infinity;
  for(let y=42;y<=440;y+=16)for(let x=120;x<=840;x+=16){
   let score=(Math.abs(x-480)+Math.abs(y-64))*.001;
   boxes.forEach((b,i)=>{
    if(!b)return;
    const overlapX=Math.max(0,b.w/2+122-Math.abs(t.items[i].x-x));
    const overlapY=Math.max(0,b.h/2+32-Math.abs(t.items[i].y-y));
    score+=overlapX*overlapY
   });
   if(score<best){best=score;layer.x=x;layer.y=y}
  }
  change(()=>{found=t.items.push(layer)-1});
 }
 select(found);
 if(stats.cputemp==null&&!helperActive&&host)post('sensor')
}
$('cpuQuick').onclick=cpuLayer;
$('sensor').onclick=()=>post('sensor');
$('tray').onclick=$('hide').onclick=()=>post('tray');
for(const id of ['login','loginSensor'])$(id).onchange=()=>{
 $('login').disabled=$('loginSensor').disabled=true;
 post(!$('login').checked?'login:off':id==='loginSensor'&&$('loginSensor').checked?'login:sensor':'login:on')
};
function loginStatus(d){
 $('login').checked=d.enabled;$('loginSensor').checked=d.sensor;
 $('login').disabled=$('loginSensor').disabled=false;
 $('sensorOption').hidden=$('uacNote').hidden=!d.enabled;
 $('loginNote').textContent=d.error||'Tự phát bố cục gần nhất và thu xuống khay hệ thống sau khi đăng nhập.';
 if(d.error)toast(d.error)
}
$('live').onclick=()=>{
 if(!host)return toast('Hãy mở Leopard AC-02.exe để kết nối USB.');
 if(state==='live'){post('stop');$('live').disabled=true;return}
 error='';post('start:'+cfg.light)
};
function status(){
 const on=state==='live',busy=state==='opening';
 $('state').textContent=on?'Đang phát · '+port:busy?'Đang kết nối…':port?'Đã tìm thấy '+port:'Chưa thấy màn hình';
 $('led').classList.toggle('on',on);
 $('live').innerHTML=icon(on?'stop':'play')+(on?'Dừng phát':busy?'Đang kết nối':'Phát lên màn hình');$('live').disabled=busy;
 $('usb').textContent=error||(on?'Đang gửi hình qua '+port:port?'Đã nhận diện USB ở '+port+'. Chọn Phát lên màn hình để bắt đầu.':'Kiểm tra cáp USB của màn hình.');
 $('counter').textContent=on?(projecting&&holding?'USB  •  Hình tĩnh':'USB  •  '+usbFps.toFixed(1)+' / '+effectiveFps()+' FPS'):'';
}
let first=true;
host?.addEventListener('message',({data:d})=>{
 if(projectionMessage(d))return;
 if(d.type==='login'){loginStatus(d);return}
 if(d.type==='loginSensor'){
  if(!helperActive&&t.items.some(o=>['cputemp','cpuclock'].includes(o.type)&&o.show&&stats[o.type]==null))post('sensor');
  return
 }
 if(d.type==='sample'){
  usbFps=d.usbFps||0;holding=!!d.holding;
  stats=d.stats;vramTotal=d.vramTotal;isDDR=d.ddr;port=d.port;updateDrives(d.drives||[]);
  if(d.helper&&!helperActive)helperStarted=Date.now();
  if(!d.helper&&helperActive&&d.stats.cputemp==null)toast('Bộ đọc đã dừng. Kiểm tra PawnIO trong tab Thiết bị.');
  helperActive=d.helper;
  $('quickValue').value=stats.cputemp==null?(d.helper?'Đang đọc…':'Bật'):(stats.cputemp+' °C');
  $('temperatureState').textContent=d.source?'Nhiệt độ CPU từ '+d.source+'.':d.helper?(Date.now()-helperStarted>18000?'Chưa có số đo. Kiểm tra PawnIO và khả năng hỗ trợ CPU.':'Đang đọc cảm biến CPU…'):'Chưa có nhiệt độ CPU. Chọn Bật cảm biến CPU để bắt đầu.';
  $('sensor').textContent=d.helper?'Tắt bộ đọc CPU':'Bật cảm biến CPU';
  $('sensor').hidden=!!d.source&&!d.helper;
  $('stats').innerHTML=Object.entries(stats).map(([k,v])=>{
   const r=metricReading(k,v);
   const total=k==='vram'&&vramTotal?' / '+(vramTotal/1024).toFixed(1):'';
   const mhz=k==='ramclock'&&v&&isDDR?' · '+Math.round(v/2)+' MHz':'';
   return '<div class="line">'+definitions[k][0]+'<output>'+r.value+total+' '+r.unit+mhz+'</output></div>'
  }).join('');
  if(first){cards();first=false}if(!projecting)render()
 }else if(d.type==='opening')state='opening';
 else if(d.type==='live'){
  state='live';port=d.port;usbFps=0;nextFrame=0;
  if(d.rate){$('fps').value=d.rate;$('fps').oninput()}
  if(d.extend){chooseMode('extend');beginProjection()}
  else toast('Đã kết nối màn hình trên '+port)
 }
 else if(d.type==='stopped'){state='off';error=d.error||'';if(error)selectTab('device');toast(error||'Đã dừng phát')}
 else if(d.type==='warning')toast(d.message);
 else if(d.type==='cpu'){
   if(!t.items.some(o=>o.type==='cputemp'&&o.show))cpuLayer();
   else if(stats.cputemp==null&&!helperActive)post('sensor')
 }
 else if(d.type==='auto'&&state==='off')$('live').click();
 status();syncProjection()
});
function studioTest(){
 const before=clone(t),results=[];
 for(const tt of templates){
  t=clone(tt);idx=-1;refresh();const bytes=atob(jpeg());results.push({name:t.name,size:bytes.length,jpeg:bytes.startsWith('\xff\xd8'),bounds:boxes.map((b,i)=>Math.min(t.items[i].x-b.w/2,960-t.items[i].x-b.w/2,t.items[i].y-b.h/2,480-t.items[i].y-b.h/2))})
 }
 select(0);remember();move(320,174);persist();const moved=read('draft',{}).items[0].x===320;
 $('undo').click();const undo=t.items[0].x===templates.at(-1).items[0].x;
 apply(before);return {results,moved,undo,stats,port,drives}
}
function startStudio(){refresh();cards();loadMedia();prune();tick();post('ready')}
