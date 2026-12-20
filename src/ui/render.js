'use strict';
let drives=[],vramTotal=null,isDDR=false;
const newMetrics=['cpuclock','gpuclock','ramclock','vram'];
const metricUnits={cpuclock:{MHz:'MHz',GHz:'GHz'},gpuclock:{MHz:'MHz',GHz:'GHz'},ramclock:{'MT/s':'MT/s (cấu hình)',MHz:'MHz (DDR ước tính)'},vram:{GiB:'GiB',MiB:'MiB','%':'% đã dùng'}};
const definitions={
 disk:['Dung lượng ổ đĩa','GiB','disk','DISK'],diskstrip:['Thanh cuộn ổ đĩa','','disk','DISK'],
 cpuclock:['Xung CPU','MHz','cpu','CPU'],gpuclock:['Xung GPU','MHz','chip','GPU'],
 ramclock:['Xung RAM','MT/s','ram','RAM'],vram:['VRAM đã dùng','GiB','chip','VRAM'],
 text:['Văn bản','','text'],time:['Đồng hồ','','time'],date:['Ngày tháng','','date'],
 cpu:['Tải CPU','%','cpu','CPU'],gpu:['Tải GPU','%','chip','GPU'],ram:['RAM','%','ram','RAM'],
 temp:['Nhiệt độ GPU','°C','temp','GPU TEMP'],cputemp:['Nhiệt độ CPU','°C','temp','CPU TEMP'],watts:['Công suất GPU','W','bolt','GPU POWER']
};
function item(type,x,y,size=100,style='bar',text=''){
 return {type,x,y,size,style,text,show:true,color:'',font:'Bahnschrift'}
}
function preset(name,style,accent,base,items){
 return {name,style,accent,base,items,fit:'cover',shade:0,media:''}
}
const templates=[
 preset('Quỹ đạo','wave','#c9ff5c','#061214',[
 item('text',218,69,93,'bar','L E O P A R D   /   A C - 0 2'),item('time',233,184,118),
 item('date',216,280,108),item('temp',720,190,111,'ring'),
 item('cpu',169,400),item('gpu',479,400),item('ram',789,400)]),
 preset('Chân trời','sun','#ff8054','#21112f',[
 item('time',480,119,115),item('date',480,202,100),
 item('cpu',168,395,95),item('temp',480,395,95),item('ram',792,395,95)]),
 preset('Băng cực','grid','#56dcff','#09152b',[
 item('text',166,52,84,'bar','S T A T I O N   0 2'),item('time',827,55,51),
 item('cpu',174,228,98,'ring'),item('gpu',480,228,98,'ring'),item('ram',786,228,98,'ring'),
 item('temp',280,413,100),item('watts',679,413,100)]),
 preset('Tối giản','plain','#ddd0ff','#161421',[
 item('time',480,195,190),item('date',480,321,122),item('text',480,420,74,'bar','•    L E O P A R D   /   A C - 0 2    •')])
];
const diskModes={free:'Còn trống',used:'Đã dùng',total:'Tổng dung lượng',percent:'% đã dùng'};
const diskUnits={auto:'Tự động',GiB:'GiB',TiB:'TiB',GB:'GB',TB:'TB'};
function diskItem(id,x,y,size=100){
 return {...item('disk',x,y,size,'mini'),drive:id,mode:'free',unit:'auto'}
}
function diskStrip(x=480,y=450,size=90){
 return {...item('diskstrip',x,y,size,'mini'),mode:'free',unit:'auto',width:928,speed:38}
}
function metricItem(type,x,y){
 return {...item(type,x,y,100,'chip'),unit:definitions[type][1]}
}
function volumeTemplate(list){
 const nodes=[item('time',137,66,56),item('cputemp',372,66,76,'value'),item('temp',604,66,76,'value'),item('ram',831,66,70,'value')];
 nodes.push(item('cpu',160,218,83,'ring'),item('gpu',800,218,83,'ring'),item('watts',480,218,110,'bar'));
 nodes.push(...['cpuclock','ramclock','gpuclock','vram'].map((type,i)=>metricItem(type,130+i*233,363)));
 nodes.push(diskStrip(480,435,106));
 return preset('Lưu trữ','grid','#6bf4d1','#071422',nodes)
}
templates.unshift(volumeTemplate([]));
function capacity(n,unit='auto'){
 if(n==null)return '—';
 if(unit==='auto')unit=n>=2**40?'TiB':'GiB';
 const scale={GiB:2**30,TiB:2**40,GB:1e9,TB:1e12}[unit];
 const value=n/scale;
 return (value>0&&value<.01?'<0.01':value.toFixed(value>=100?0:value>=10?1:2))+' '+unit
}
function diskReading(o){
 const d=drives.find(d=>d.id===o.drive);
 if(!d)return {value:'—',detail:'Ngoại tuyến',fraction:0};
 const fraction=d.used/d.total,pct=Math.round(fraction*100)+'%';
 const value=o.mode==='percent'?pct:capacity(d[o.mode],o.unit);
 const detail=o.mode==='percent'?capacity(d.used,o.unit)+' / '+capacity(d.total,o.unit):
  o.mode==='total'?pct+' đã dùng':'Tổng '+capacity(d.total,o.unit);
 return {value,detail,fraction}
}
function canvas(w=960,h=480){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el
}
function glow(g,x,y,r,color) {
 const fill=g.createRadialGradient(x,y,0,x,y,r);
 fill.addColorStop(0,color+'64');fill.addColorStop(1,color+'00');g.fillStyle=fill;g.fillRect(0,0,960,480)
}
function background(t){
 const b=canvas(),g=b.getContext('2d'),a=t.accent;
 g.fillStyle=t.base;g.fillRect(0,0,960,480);
 if(t.style==='wave'){
  glow(g,704,182,420,'#128e85');glow(g,361,330,250,a);
  g.globalCompositeOperation='lighter';
  for(let i=0;i<170;i++){
   const f=i/170;g.beginPath();
   for(let x=-10;x<=975;x+=5){
    const y=255+115*Math.sin(x/202+f*.9)+f*78+55*Math.sin(x/115-f*2.2)-x*.14;
    g.lineTo(x,y)
   }
   g.strokeStyle=(i%4===0?a:'#35e5bc')+(i%17===0?'54':'12');g.lineWidth=i%17===0?1.2:.6;g.stroke()
  }
  g.globalCompositeOperation='source-over';
  const v=g.createLinearGradient(0,0,0,480);
  for(const [p,c] of [[0,'88'],[.35,'22'],[.68,'66'],[.8,'df'],[1,'ff']])v.addColorStop(p,t.base+c);
  g.fillStyle=v;g.fillRect(0,0,960,480);
  for(let x=12;x<960;x+=20)for(let y=12;y<480;y+=20){g.fillStyle='#d9ffed19';g.fillRect(x,y,1,1)}
 }else if(t.style==='sun'){
  glow(g,480,263,445,a);
  for(let i=1;i<192;i++){
   const x=(Math.sin(i*498)*.5+.5)*960,y=(i*113)%265;
   g.fillStyle='#fff8';g.fillRect(x,y,1.4,1.4)
  }
  let f=g.createLinearGradient(0,85,0,380);f.addColorStop(0,a+'48');f.addColorStop(1,a);g.fillStyle=f;
  g.beginPath();g.arc(480,301,192,0,Math.PI*2);g.fill();
  g.fillStyle=t.base+'88';for(let i=0;i<12;i++)g.fillRect(266,233+i*10,430,1+i*.46);
  for(let j=0;j<5;j++){
   g.beginPath();g.moveTo(0,480);
   for(let x=0;x<965;x+=4)g.lineTo(x,315+j*22-Math.abs(x-480)*.26+20*Math.sin(x/43+j*2)+10*Math.sin(x/15+5*j)+Math.sin(x*23)*4);
   g.lineTo(960,480);g.fillStyle=t.base+(j===4?'ff':'ac');g.fill()
  }
 }else if(t.style==='grid'){
  glow(g,500,230,440,a);g.fillStyle='#ffffff12';
  for(let i=0;i<960;i+=24){g.fillRect(i,0,1,480);g.fillRect(0,i,960,1)}
  g.fillStyle=a+'88';for(let x=24;x<960;x+=96)for(let y=24;y<480;y+=96){g.fillRect(x-3,y,7,1);g.fillRect(x,y-3,1,7)}
 }
 paintTheme(g,t);
 return b
}
function paintBase(g,t,b,media) {
 g.drawImage(b,0,0);
 if(t.style==='media'&&media){
   const w=media.videoWidth||media.width,h=media.videoHeight||media.height;
   if(w&&h){
    let r=(t.fit==='cover'?Math.max:Math.min)(960/w,480/h);
    if(t.fit==='stretch')g.drawImage(media,0,0,960,480);
    else g.drawImage(media,(960-w*r)/2,(480-h*r)/2,w*r,h*r)
   }
 }
 g.fillStyle='rgba(0,0,0,'+t.shade/100+')';g.fillRect(0,0,960,480)
}
function formatDate(d){
 const pad=n=>('0'+n).slice(-2);
 return ['CHỦ NHẬT','THỨ HAI','THỨ BA','THỨ TƯ','THỨ NĂM','THỨ SÁU','THỨ BẢY'][d.getDay()]+'    /    '+pad(d.getDate())+' . '+pad(d.getMonth()+1)+' . '+d.getFullYear()
}
function metricReading(key,value,unit=definitions[key][1]){
 let n=value,digits=0;
 if(n!=null){
  if(key==='vram'){
   if(unit==='GiB'){n/=1024;digits=2}
   if(unit==='%')n=vramTotal>0?100*n/vramTotal:null
  }else if(key==='ramclock'&&unit==='MHz')n=isDDR?n/2:null;
  else if(unit==='GHz'){n/=1000;digits=2}
 }
 return {value:n==null?'—':n.toFixed(digits),unit:n==null?'':unit}
}
function stripGeometry(o,count,ms){
 const card=174*o.size/100,step=card+12,width=o.width;
 const span=step*count,scroll=count>0&&span-12>width;
 const shift=scroll?((ms/1000)*o.speed)%span:0;
 const start=scroll?(-width+card)/2-shift:-(count-1)*step/2;
 return {start,step,width,card,scroll}
}
function drawStrip(g,o,t,stats,now){
 const n=drives.length,h=44*o.size/100;
 const {width,card,step,start,scroll}=stripGeometry(o,n,performance.now());
 g.save();g.translate(o.x,o.y);g.beginPath();g.rect(-width/2,-h/2-2,width,h+4);g.clip();
 if(!n){
  g.font='16px "Segoe UI"';g.fillStyle='#bbccdd';g.textAlign='center';g.fillText('Chưa có ổ đĩa',0,5)
 }
 for(let i=0;i<n*(scroll?2:1);i++){
  const x=start+i*step;
  if(x+card/2<=-width/2||x-card/2>=width/2)continue;
  const d=drives[i%n];
  const color=o.color||(o.dual?(x<-70?'#77d7ff':x>70?'#bdff6b':'#ffdc98'):t.accent);
  drawItem(g,{...o,type:'disk',drive:d.id,color,x,y:0,style:'mini'},t,stats,now)
 }
 g.restore();return {w:width+2,h:h+6}
}
function drawItem(g,o,t,stats,now) {
 if(o.type==='diskstrip')return drawStrip(g,o,t,stats,now);
 const a=o.color||t.accent,v=stats[o.type],spec=definitions[o.type],r=o.size/100;
 g.save();g.translate(o.x,o.y);g.scale(r,r);
 g.textBaseline='middle';g.textAlign='center';g.shadowColor='#0009';g.shadowBlur=6;
 function label(text,x,y,size,c,weight=600,align='center'){
  g.font=weight+' '+size+'px "'+o.font+'", "Segoe UI",sans-serif';g.fillStyle=c;g.textAlign=align;
  g.fillText(text,x,y);return g.measureText(text).width
 }
 let w,h;
 if(o.type==='disk'){
   const d=diskReading(o),compact=o.style==='value';
   const accent=d.fraction>=.9?'#ffaf73':a;
   g.shadowBlur=0;
   if(o.style==='mini'){
    g.fillStyle=t.base+'ed';g.beginPath();
    for(const [x,y] of [[-87,-15],[-80,-22],[87,-22],[87,15],[80,22],[-87,22]])g.lineTo(x,y);
    g.closePath();g.fill();g.strokeStyle=accent+'62';g.lineWidth=1;g.stroke();
    label(o.drive,-74,-3,22,accent,700,'left');
    g.font='600 21px "'+o.font+'", "Segoe UI",sans-serif';g.textAlign='right';
    g.fillStyle='#f4f8ff';g.fillText(d.value,74,-3,108);
    g.fillStyle=accent+'35';g.fillRect(-74,12,148,3);
    g.fillStyle=accent;g.fillRect(-74,12,148*d.fraction,3);
    g.restore();return {w:174*r+6,h:44*r+6}
   }
   if(o.style!=='detail'){
    const wide=o.style==='ring',y=compact?1:-4;
    g.fillStyle=t.base+'ea';g.beginPath();g.roundRect(-121,-26,242,52,9);g.fill();
    g.strokeStyle=accent+'4a';g.lineWidth=1;g.stroke();
    if(wide){
     const arc=(v,c)=>{g.beginPath();g.arc(-94,0,18,-Math.PI/2,(v*2-.5)*Math.PI);g.lineWidth=3;g.strokeStyle=c;g.stroke()};
     arc(1,'#ffffff33');if(d.fraction)arc(d.fraction,accent)
    }
    label(o.drive,-94,wide?1:y,wide?16:21,accent,700);
    const prefix=d.value==='—'?'':({used:'Dùng ',free:'Còn ',total:'Tổng ',percent:''})[o.mode];
    g.font='600 20px "'+o.font+'", "Segoe UI",sans-serif';g.textAlign='right';g.fillStyle='#f4f8ff';
    g.fillText(d.value==='—'?d.detail:prefix+d.value,106,wide?1:y,173);
    if(!wide&&!compact){
     g.fillStyle='#ffffff29';g.fillRect(-106,14,212,4);
     g.fillStyle=accent;g.fillRect(-106,14,212*d.fraction,4)
    }
    g.restore();return {w:242*r+8,h:52*r+8}
   }
   g.fillStyle=t.base+'e8';g.beginPath();g.roundRect(-210,-36,420,72,12);g.fill();
   g.strokeStyle=accent+'33';g.lineWidth=1;g.stroke();
   const top=-7;
   label(o.drive,-175,top,26,accent,700);
   const prefix=d.value==='—'?'':({used:'Dùng ',free:'Còn ',total:'Tổng ',percent:''})[o.mode];
   const reading=prefix+d.value;
   label(d.detail,-136,top,d.detail.length>17?14:17,'#b8cbda',500,'left');
   label(reading,189,top,reading.length>13?19:reading.length>10?22:26,'#ffffff',650,'right');
   g.fillStyle='#ffffff20';g.fillRect(-189,16,378,5);
   g.fillStyle=accent;g.fillRect(-189,16,378*d.fraction,5);
   w=420;h=72
 }else if(o.type==='time'){
   const s=now.toTimeString().slice(0,5);w=label(s,0,5,121,o.color||'#ffffff',700);h=114;
 }else if(o.type==='date'){
   w=label(formatDate(now),0,0,21,o.color||'#e6edf1',500);h=30;
 }else if(o.type==='text'){
   w=label(o.text,0,0,24,a,600);h=35;
 }else{
   const {value,unit}=metricReading(o.type,v,o.unit||spec[1]),name=spec[3];
   const max={watts:300,cpuclock:6000,gpuclock:3500,ramclock:8000,vram:vramTotal}[o.type]??(o.type==='vram'?0:100);
   const progress=value==='—'||!max?0:Math.min(1,Math.max(0,(v||0)/max));
   if(o.style==='chip'){
    g.shadowBlur=0;g.beginPath();
    for(const [x,y] of [[-106,-11],[-98,-19],[106,-19],[106,11],[98,19],[-106,19]])g.lineTo(x,y);
    g.closePath();g.fillStyle=t.base+'eb';g.fill();g.strokeStyle=a+'98';g.lineWidth=1;g.stroke();
    g.fillStyle=a;g.fillRect(-100,-9,3,18);
    label(name,-89,1,17,a,700,'left');
    const u=label(unit,94,2,15,a,600,'right');
    g.fillStyle='#fff';g.font='700 24px "'+o.font+'", "Segoe UI",sans-serif';
    g.fillText(value,89-u,1,118-u);w=212;h=38
   }else if(o.style==='sigil'){
    g.shadowBlur=0;
    const mark=(x,y,sz,c)=>{g.beginPath();g.moveTo(x-sz,y);g.lineTo(x,y-sz);g.lineTo(x+sz,y);g.lineTo(x,y+sz);g.closePath();g.fillStyle=c;g.fill()};
    mark(-84,-4,6,a);mark(-84,-4,3,t.base);
    label(name.replace(' TEMP',''),-70,-4,20,a,650,'left');
    g.font='700 '+(newMetrics.includes(o.type)?22:30)+'px "'+o.font+'", "Segoe UI",sans-serif';
    g.fillStyle='#fff';g.textAlign='right';g.fillText(value+unit,83,-4,100);
    g.fillStyle=a+'36';g.fillRect(-84,17,168,3);
    if(progress>0){g.fillStyle=a;g.fillRect(-84,17,168*progress,3);mark(-84+168*progress,18,4,'#ffffff')}
    w=180;h=46
   }else if(o.style==='ring'){
    g.shadowBlur=0;g.fillStyle=t.style==='paper'?'#16352e':t.base+'e8';g.beginPath();g.arc(0,0,129,0,Math.PI*2);g.fill();
    const begin=.73*Math.PI,end=2.27*Math.PI;
    const arc=(rad,start,stop,color,thick)=>{g.beginPath();g.arc(0,0,rad,start,stop);g.strokeStyle=color;g.lineWidth=thick;g.stroke()};
    arc(130,0,Math.PI*2,a+'55',1);arc(106,begin,end,'#ffffff20',13);
    arc(106,begin,begin+(end-begin)*progress,a,13);
    for(let i=0;i<=60;i++){
      const v=begin+(end-begin)*i/60;
      arc(i%5?120:119,v,v+.013,i/60<=progress?a:'#ffffff60',i%5?4:10)
    }
    label(name,0,-51,18,a);label(value,0,7,Math.min(77,280/Math.max(1,value.length)),'#ffffff',700);label(unit,0,67,27,a);
    w=h=260
   }else{
    const compact=o.style==='value';
    label(name,-116,compact?0:-13,21,a,600,'left');
    g.font='600 '+(newMetrics.includes(o.type)?28:34)+'px "'+o.font+'", "Segoe UI",sans-serif';
    g.fillStyle='#fff';g.textAlign='right';g.fillText(value+unit,116,compact?0:-13,newMetrics.includes(o.type)?157:123);
    if(!compact){
     g.shadowBlur=0;for(let i=0;i<32;i++){g.fillStyle=i<Math.round(progress*32)?a:'#ffffff33';g.fillRect(-116+i*7.3,17,5.4,11)}
    }
    w=232;h=compact?42:66
   }
 }
 g.restore();return {w:w*r+12,h:h*r+10}
}
function draw(g,t,b,media,stats,now=new Date()){
 paintBase(g,t,b,media);
 return t.items.map(o=>o.show?drawItem(g,o,t,stats,now):null)
}
