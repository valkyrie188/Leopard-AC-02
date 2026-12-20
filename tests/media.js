const originalTest=studioTest;
let mediaResult={};
studioTest=()=>({...originalTest(),mediaResult});
(async()=>{
 const original=clone(t);
 mediaResult.packages=true;
 try {
  const toggle=async id=>{
   for(let i=0;i<30&&$(id).disabled;i++)await new Promise(r=>setTimeout(r,20));
   $(id).click();
   for(let i=0;i<30&&$(id).disabled;i++)await new Promise(r=>setTimeout(r,20));
  };
  await toggle('login');
  mediaResult.login=$('login').checked&&!$('sensorOption').hidden&&!$('loginSensor').checked;
  await toggle('loginSensor');
  mediaResult.login&&=$('loginSensor').checked;
  await toggle('login');
  mediaResult.login&&=!$('login').checked&&$('sensorOption').hidden&&!$('loginSensor').checked;
  const c=canvas(96,48),ctx=c.getContext('2d');
  ctx.fillStyle='#cafe33';ctx.fillRect(0,0,96,48);
  const png=await new Promise(r=>c.toBlob(r));
  const test=async(file)=>{
   const key='test-'+file.name;
   await asset('put',file,key);
   t.style='media';t.media=key;t.file=file.name;refresh();await loadMedia();render();
   if(!media)throw Error('No media '+file.name+' '+file.size+' '+$('toast').textContent);
   mediaResult[file.name]=[media.width||media.videoWidth,media.height||media.videoHeight,!!jpeg()];
   const fileCopy=(await readPackage(await makePackage(t))).backgroundFile;
   const bytes=new Uint8Array(await file.arrayBuffer()),copy=new Uint8Array(await fileCopy.arrayBuffer());
   mediaResult.packages&&=file.type===fileCopy.type&&copy.length===bytes.length&&copy.every((v,i)=>bytes[i]===v);
   await asset('delete',key);
  };
  await test(new File([png],'green.png',{type:'image/png'}));
  for(const [ext,type] of [['webm','video/webm'],['mp4','video/mp4'],['gif','image/gif']]){
   const data=Uint8Array.from(atob(samples[ext]),c=>c.charCodeAt(0));
   await test(new File([data],'motion.'+ext,{type}));
  }
  apply(original);
  const rows=drives;
  const example={id:'X:',total:2**40,free:2**38,used:3*2**38};
  const grouped=volumeTemplate([]);
  grouped.items=[diskItem('C:',120,50),item('cpu',400,100),diskItem('D:',500,300),item('cputemp',150,200),
    ...Array.from('EFGHI',id=>diskItem(id+':',120,400)),item('ram',750,300)];
  apply(grouped);
  const head=id=>$('list').querySelector('[data-group="'+id+'"]');
  const row=i=>$('list').querySelector('[data-layer="'+i+'"]');
  mediaResult.groups=$('list').children.length===5&&$('group-disk').hidden&&head('disk').querySelector('.count').textContent==='7'&&!head('ram');
  head('disk').click();
  mediaResult.groups&&=!$('group-disk').hidden&&$('group-disk').children.length===7;
  row(2).querySelector('.pick').click();
  mediaResult.groups&&=idx===2&&$('drive').value==='D:'&&row(2).classList.contains('active');
  row(0).querySelector('.icon').click();
  mediaResult.groups&&=!t.items[0].show&&t.items[2].show&&idx===2&&!$('group-disk').hidden;
  head('cpu').click();
  mediaResult.groups&&=$('group-disk').hidden&&!$('group-cpu').hidden;
  select(hit(500,300));
  mediaResult.groups&&=idx===2&&$('group-cpu').hidden&&!$('group-disk').hidden;
  head('disk').click();
  mediaResult.groups&&=$('group-disk').hidden&&current().drive==='D:'&&current().show;
  removeItem();
  mediaResult.groups&&=head('disk').querySelector('.count').textContent==='6'&&t.items[2].type==='cputemp'&&!t.items.some(o=>o.drive==='D:');
  $('undo').click();
  mediaResult.groups&&=t.items[2].drive==='D:'&&$('group-disk').hidden;
  apply(original);
  drives=[example];
  addVolume('X:');
  const layer=current();
  mediaResult.disks=diskReading(layer).value==='256 GiB'&&diskReading(layer).fraction===.75&&layer.style==='mini';
  for(const style of ['bar','ring','detail','value','mini']){
    $('kind').value=style;$('kind').dispatchEvent(new Event('input'));
    mediaResult.disks&&=layer.style===style&&boxes[idx].w<=(style==='detail'?432:style==='mini'?180:250);
  }
  $('mode').value='percent';$('mode').dispatchEvent(new Event('change'));
  mediaResult.disks=mediaResult.disks&&diskReading(layer).value==='75%';
  drives=[];mediaResult.disks=mediaResult.disks&&diskReading(layer).detail==='Ngoại tuyến';
  drives=rows;apply(volumeTemplate(rows));
  const ribbon=t.items.find(o=>o.type==='diskstrip');
  const few=stripGeometry(ribbon,3,0),many=stripGeometry(ribbon,12,0);
  mediaResult.strip=!few.scroll&&many.scroll&&few.start===stripGeometry(ribbon,3,2000).start&&many.start!==stripGeometry(ribbon,12,2000).start;
  select(t.items.indexOf(ribbon));
  $('speed').value=45;$('speed').oninput();$('width').value=826;$('width').oninput();
  const round=(await readPackage(await makePackage(t))).layout.items.find(o=>o.type==='diskstrip');
  mediaResult.strip&&=round.width===826&&round.speed===45;
  const limits=[vramTotal,isDDR];vramTotal=11264;isDDR=true;
  mediaResult.clocks=metricReading('cpuclock',3270,'GHz').value==='3.27'&&metricReading('gpuclock',1650).value==='1650'&&metricReading('ramclock',2133,'MHz').value==='1067'&&metricReading('vram',5632,'%').value==='50'&&metricReading('vram',2048).value==='2.00'&&metricReading('vram',null).value==='—';
  for(const key of newMetrics){
    const o=t.items.find(o=>o.type===key);select(t.items.indexOf(o));
    mediaResult.clocks&&=$('kind').value==='chip'&&$('unit').options.length>1
  }
  [vramTotal,isDDR]=limits;
  apply(volumeTemplate(rows));
  const old=clone(saved);
  const entry=await importOne(await makePackage(t));
  const again=await importOne(await makePackage(t));
  mediaResult.packages&&=entry.name!==again.name && entry.items.length===t.items.length;
  const bad={format:'OpenPanel',version:1,layout:clone(t)};
  bad.layout.items[0].type='unsupported';
  try{validated(bad);mediaResult.packages=false}catch{}
  for(const layout of templates)mediaResult.packages&&=(await readPackage(await makePackage(layout))).layout.name===layout.name;
  mediaResult.examples=0;
  for(const blob of layouts){
    const example=await importOne(new Blob([blob]));
    apply(example);
    if(jpeg()&&boxes.every((b,i)=>t.items[i].x>=b.w/2&&t.items[i].x<=960-b.w/2&&t.items[i].y>=b.h/2&&t.items[i].y<=480-b.h/2))mediaResult.examples++;
  }
  apply(volumeTemplate(drives));
  saved=old;store('saved',old);library(false);
  $('save').click();$('content').firstChild.value='Test profile';$('ok').click();
  await new Promise(r=>setTimeout(r,60));mediaResult.saved=read('saved',[])[0]?.name==='Test profile';
  $('presets').click();$('cards').children[1].click();$('mine').click();$('cards').children[0].click();
  mediaResult.reopened=t.name==='Test profile'&&t.items.filter(o=>o.type==='diskstrip').length===1&&newMetrics.every(k=>t.items.some(o=>o.type===k));
  saved=old;store('saved',old);library(false)
 } catch(e){mediaResult.error=String(e)}
 finally{
  apply(volumeTemplate(drives));
  cpuLayer();
  const inserted=t.items.filter(o=>o.type==='cputemp');
  mediaResult.cpu=inserted.length===1&&inserted[0].show;
  cpuLayer();mediaResult.single=t.items.filter(o=>o.type==='cputemp').length===1;
  mediaResult.done=true;
  apply(volumeTemplate(drives));$('toast').hidden=true;
  $('galleryOpen').click();
  $('scope').value='stock';$('search').value='duong dua';showCollection();
  mediaResult.gallery=$('collection').childElementCount===1 && $('collection').firstChild.textContent==='Đường đua';
  $('blank').click();mediaResult.gallery&&=t.items.length===0;
  $('undo').click();mediaResult.gallery&&=t.name==='Lưu trữ';
  $('exportNow').click();
  $('galleryOpen').click();
  const tiles=[...$('collection').children];
  mediaResult.gallery&&=$('search').clientWidth>130&&tiles.length===templates.length+saved.length&&tiles.every(card=>card.scrollHeight<=card.clientHeight+1);
  $('galleryClose').click();selectTab('device');$('login').click();
  const initialRate=cfg.fps;
  mediaResult.rates=true;
  for(const fps of [2,5,10,15,20,24,30]){
   $('fps').value=fps;$('fps').oninput();
   mediaResult.rates&&=read('device',{}).fps===fps&&atob(jpeg()).length<=51200;
  }
  $('fps').value=initialRate;$('fps').oninput();
  const prior=JSON.stringify(t);
  chooseMode('window');
  mediaResult.projection=$('startProjection').disabled&&!$('windowChoice').hidden;
  projectionMessage({type:'targets',windows:[{key:'one',title:'<b>Thử</b>'}]});
  $('targetWindow').value='one';syncProjection();
  mediaResult.projection&&=!$('startProjection').disabled&&!$('targetWindow').querySelector('b');
  chooseMode('mirror');mediaResult.projection&&=$('windowChoice').hidden;
  chooseMode('extend');mediaResult.projection&&=getComputedStyle($('overlay')).display==='none';
  $('displayFit').value='fit';$('steady').checked=false;$('steady').onchange();
  mediaResult.projection&&=projectCommand('extend').endsWith(':fit:fast');
  $('displayFit').value='full';$('steady').checked=true;$('displayFit').onchange();
  mediaResult.projection&&=projectCommand('extend').endsWith(':full:steady')&&read('device',{}).displayFit==='full';
  $('backToLayout').click();
  mediaResult.projection&&=JSON.stringify(t)===prior&&!projecting&&modeSelect.value==='dashboard';
  chooseMode('extend');
 }
})();
