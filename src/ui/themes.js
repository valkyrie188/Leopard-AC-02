'use strict';
const extraStyles={
 race:'Đường đua',petals:'Hoa anh đào',planet:'Quỹ đạo hành tinh',terminal:'Màn hình CRT',
 stripe:'Sọc công nghiệp',polar:'Dải cực quang',paper:'Vân địa hình'
};
const tint=(o,color)=>({...o,color});
const mono=o=>({...o,font:'Consolas'});
const caption=(s,x,y,size=82)=>item('text',x,y,size,'bar',s);
const meter=(k,x,y,size=100)=>item(k,x,y,size,'ring');
const number=(k,x,y,size=100)=>item(k,x,y,size,'value');
const ink='#172e34';

templates.push(
 preset('Đường đua','race','#ff543b','#120e15',[
  meter('cputemp',190,212,113),meter('temp',770,212,113),
  caption('R A C E   /   0 1',480,106),item('time',480,204,80),number('watts',480,294,85),
  item('cpu',170,412),item('ram',480,412),item('gpu',790,412)]),
 preset('Sakura','petals','#ffafba','#25162d',[
  item('time',270,145,140),item('date',270,249,108),
  number('cpu',162,412),number('gpu',478,412),number('ram',794,412)]),
 preset('Viễn tinh','planet','#8cd4ff','#070c21',[
  caption('D E E P   S P A C E',200,64),item('time',207,161,106),item('date',207,245,100),
  item('cputemp',204,329,110),item('temp',204,412,110),meter('gpu',702,238,96)]),
 preset('Trạm lệnh','terminal','#58f59a','#031713',[
  mono(caption('> SYSTEM ONLINE_',214,62,105)),mono(item('time',763,62,58)),
  ...['cpu','gpu','ram'].map((k,i)=>mono(item(k,241,173+i*107,120))),
  ...['cputemp','temp','watts'].map((k,i)=>mono(number(k,709,173+i*107,121)))]),
 preset('Công xưởng','stripe','#ffcf42','#131619',[
  tint(caption('S Y S T E M',204,82,105),'#181a1c'),tint(item('time',204,208,117),'#181a1c'),
  tint(item('date',204,315,98),'#181a1c'),meter('cpu',555,154,83),meter('gpu',807,154,83),
  number('cputemp',551,334,84),number('temp',804,334,84),item('ram',682,413,92)]),
 preset('Cực quang','polar','#91ffe1','#101433',[
  item('time',480,153,152),item('date',480,279,114),
  ...['cpu','gpu','ram','temp'].map((k,i)=>item(k,134+i*231,411,82))]),
 preset('Địa hình','paper','#196857','#e6eddb',[
  tint(item('time',257,192,135),ink),tint(item('date',257,296,112),ink),
  caption('N O R T H   /   0 7',257,70,85),tint(meter('ram',719,205,106),'#b3f0c9'),
  tint(caption('N   2 1 °     /     E   1 0 5 °',716,401,72),ink)])
);
function paintTheme(g,t){
 const a=t.accent,b=t.base,pi=Math.PI;
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=c;g.fill()};
 const line=(pts,c,w=1)=>{g.beginPath();pts.forEach(p=>g.lineTo(...p));g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 const poly=(pts,c)=>{g.beginPath();pts.forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=c;g.fill()};
 let seed=218;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 if(t.style==='race'){
   glow(g,192,212,314,a);glow(g,777,211,314,a);
   for(let side=0;side<2;side++){
    g.save();if(side){g.translate(960,0);g.scale(-1,1)}
    for(let i=0;i<30;i++){
     const y=rand()*365;
     line([[0,y],[360,y*.25+142]],a+'39',1+rand()*3)
    }
    for(let i=0;i<9;i++)poly([[45+i*32,30],[65+i*32,30],[79+i*32,46],[59+i*32,46]],i<6?a:'#ffffff44');
    line([[0,355],[311,355],[374,297]],a,3);g.restore()
   }
   rect(0,372,960,108,'#05080bd9')
 }else if(t.style==='petals'){
   glow(g,716,204,468,a);circle(710,206,135,a);
   for(let j=0;j<4;j++){
    const pts=[[0,480]];
    for(let x=0;x<=965;x+=5)pts.push([x,300+j*35+28*Math.sin(x/85+j)-Math.max(0,135-Math.abs(x-705)*.68)+rand()*5]);
    poly([...pts,[965,480]],b+(j===3?'ff':'a0'))
   }
   const branch=(x,y,l,theta,depth)=>{
    const X=x+Math.cos(theta)*l,Y=y+Math.sin(theta)*l;
    line([[x,y],[X,Y]],'#241526',depth*1.8);
    if(depth>1){branch(X,Y,l*.82,theta+.38,depth-1);branch(X,Y,l*.77,theta-.46,depth-1)}
    if(depth<=3)for(let i=0;i<14;i++)circle(X+rand()*54-27,Y+rand()*34-17,rand()*5+2,rand()>.4?'#ffe3edbb':'#d74a79dd')
   };
   branch(982,97,114,pi+.18,6);
   for(let i=0;i<23;i++){g.save();g.translate(rand()*960,rand()*359);g.rotate(5*rand());rect(0,0,8,3,a+'a0');g.restore()}
   rect(0,366,960,114,b+'fa')
 }else if(t.style==='planet'){
   glow(g,703,208,389,a);
   for(let i=0;i<450;i++)circle(rand()*960,rand()*480,rand()*1.4,'#d6ecff88');
   g.save();g.translate(702,238);g.rotate(-.39);
   function orbit(start,end){
    for(let i=0;i<9;i++){g.beginPath();g.ellipse(0,0,247+i*8,53+i*2,0,start,end);g.strokeStyle=a+(i%3?'55':'bb');g.lineWidth=i%3?1:3;g.stroke()}
   }
   orbit(pi,2*pi);
   const fill=g.createRadialGradient(-68,-105,24,0,0,191);
   fill.addColorStop(0,a);fill.addColorStop(.53,'#345aba');fill.addColorStop(.95,b);fill.addColorStop(1,a);
   circle(0,0,190,fill);orbit(0,pi);g.restore()
 }else if(t.style==='terminal'){
   glow(g,422,244,591,a);rect(0,0,960,480,b+'b8');
   for(let i=0;i<480;i+=4)rect(0,i,960,1,'#03080a77');
   g.strokeStyle=a+'66';g.lineWidth=2;g.strokeRect(29,24,902,432);
   rect(29,105,900,2,a+'99');rect(480,105,2,351,a+'55');
   for(let i=0;i<12;i++)rect(436+i*14,56,8,12,a+(i<7?'ff':'3a'))
 }else if(t.style==='stripe'){
   rect(0,0,410,480,a);rect(410,0,10,480,b);
   for(let x=-32;x<421;x+=42)poly([[x,384],[x+21,384],[x+74,453],[x+53,453]],b);
   rect(410,0,10,480,a);rect(0,0,420,12,b)
 }else if(t.style==='polar'){
   glow(g,186,209,355,'#4562ff');glow(g,794,230,360,'#be52fa');
   for(let i=0;i<260;i++)circle(rand()*960,rand()*354,rand()*1.4,'#ffffff9f');
   for(let x=0;x<965;x+=2){
    const y=245+70*Math.sin(x/166)+35*Math.cos(x/59);
    const f=g.createLinearGradient(0,y-150-rand()*100,0,y+17);
    f.addColorStop(0,a+'00');f.addColorStop(.86,a+'50');f.addColorStop(1,a+'00');
    rect(x,0,2,y+22,f)
   }
   poly([[0,480],...[...Array(241)].map((_,i)=>[i*4,341+21*Math.sin(i/15)-rand()*14]),[960,480]],b)
 }else if(t.style==='paper'){
   for(let r=50;r<1150;r+=14){
    const pts=[];
    for(let i=0;i<=182;i++){
      const u=i*pi/90,k=r*(1+.08*Math.sin(u*5+r/188)+.05*Math.cos(u*7));
      pts.push([738+Math.cos(u)*k,218+Math.sin(u)*k*.76])
    }
    line(pts,a+'37',1.4)
   }
   rect(0,0,510,480,b+'9f');rect(29,386,458,2,a);
   for(let i=0;i<=38;i++)rect(29+12*i,386,2,i%5?9:21,a);
   circle(719,205,145,'#16352e')
 }
}
