const motionReport={};
studioTest=()=>motionReport;
(async()=>{
 const previous=clone(saved);
 try{
  const sample={cpu:36,gpu:72,ram:48,cputemp:52,temp:61,watts:135};
  for(const [id,str] of Object.entries(motionFiles)){
   const file=new File([Uint8Array.from(atob(str),s=>s.charCodeAt(0))],id+'.openpanel');
   const model=await importOne(file);
   t=clone(model);idx=-1;refresh();
   await loadMedia();
   if(!media||media.tagName!=='VIDEO')throw Error('Video failed '+id);
   const check=motionReport[id]={size:[media.videoWidth,media.videoHeight],maxJPEG:0};
   const overlay=canvas(),ctx=overlay.getContext('2d');
   const boxes=t.items.map(o=>drawItem(ctx,o,t,sample,new Date(2026,11,20,21,48,0)));
   check.overlay=overlay.toDataURL('image/png').split(',')[1];
   check.margins=boxes.map(({w,h},i)=>{
    const {x,y}=t.items[i];return Math.floor(Math.min(x-w/2,960-x-w/2,y-h/2,480-y-h/2))
   });
   for(let i=0;i<3;i++){
    await new Promise(r=>setTimeout(r,78));
    draw(g,t,back,media,sample);
    const bytes=atob(jpeg());
    if(bytes.length<4||bytes.charCodeAt(0)!==255||bytes.charCodeAt(1)!==216)throw Error('No JPEG');
    check.maxJPEG=Math.max(check.maxJPEG,bytes.length);
   }
   check.time=media.currentTime;media.pause();
   await asset('delete',model.media);
  }
  motionReport.done=true;
 }catch(e){motionReport.error=e.stack||String(e)}
 finally {saved=previous;store('saved',saved);apply(templates[0]);post('ready')}
})();
