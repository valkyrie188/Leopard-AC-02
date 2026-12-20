'use strict';
// Source choices live only in this session. A layout, import or login never starts capture.
const screenModes={
 extend:['Màn hình mở rộng','Kéo cửa sổ sang phải hoặc nhấn Win + Shift + →.','Tạo màn hình tạm bằng Parsec VDD. Dừng phát để thu hồi màn hình.'],
 mirror:['Phản chiếu màn hình','Toàn bộ màn hình chính sẽ xuất hiện trên AC-02, kể cả thông báo.','Thu xuống khay sau khi bắt đầu để ẩn trình chỉnh sửa.'],
 window:['Cửa sổ ứng dụng','Chọn cửa sổ bên dưới. Bạn có thể để cửa sổ khác che lên trên.','Phát riêng cửa sổ đã chọn. Thu nhỏ hoặc đóng cửa sổ sẽ dừng chia sẻ.']
};
let projecting=false,awaitingUSB=false;
const modeSelect=$('sourceMode'),initialHint=$('hint').textContent;
cfg.displayFit=cfg.displayFit==='fit'?'fit':'full';
cfg.steady=cfg.steady!==false;
function effectiveFps(){
 return projecting&&cfg.steady?Math.min(20,cfg.fps):cfg.fps
}
function projectCommand(action){
 const fit=modeSelect.value==='window'?'fit':cfg.displayFit;
 return ['projection',action,cfg.fps,cfg.flip,$('targetWindow').value,fit,cfg.steady?'steady':'fast'].join(':')
}
function projectionOptions(){
 const mode=modeSelect.value;
 $('projectionOptions').hidden=mode==='dashboard';
 $('scaleRow').hidden=$('scaleNote').hidden=mode==='window';
 $('displayFit').value=cfg.displayFit;
 $('steady').checked=cfg.steady;
 $('scaleNote').textContent=cfg.displayFit==='full'?'Hiện đủ bốn cạnh. Hình có thể hơi rộng hơn.':'Giữ hình gốc. Có thể có viền đen.';
 $('steadyNote').textContent=cfg.steady?'Tối đa 20 FPS. Khi hình đứng yên, giữ nguyên khung cuối.':'Dùng mức FPS đã chọn, tối đa 30 FPS.'
}
$('displayFit').onchange=$('steady').onchange=()=>{
 cfg.displayFit=$('displayFit').value;
 cfg.steady=$('steady').checked;
 persist();projectionOptions();status();
 if(projecting)post(projectCommand('update'))
};
function refreshTargets(){
 $('targetWindow').replaceChildren(new Option('Đang tìm cửa sổ…',''));
 post('projection:list')
}
function chooseMode(mode){
 if(projecting||modeSelect.dataset.mode==='window')post('projection:end');
 projecting=awaitingUSB=false;
 modeSelect.value=mode;modeSelect.dataset.mode=mode;
 projectionOptions();
 const active=mode!=='dashboard';
 document.body.classList.toggle('sharing',active);
 $('projectControls').hidden=$('projectionView').hidden=!active;
 $('windowChoice').hidden=mode!=='window';
 $('targetWindow').replaceChildren();
 $('projectionImage').hidden=true;$('projectionImage').removeAttribute('src');
 $('projectionInfo').hidden=false;
 if(active){
  $('toast').hidden=true;selectTab('device');
  const [name,note,help]=screenModes[mode];
  $('projectionTitle').textContent=$('sourceLabel').textContent=name;
  $('projectionNote').textContent=note;$('sourceHelp').textContent=help;
  $('device').scrollTop=0;
  if(mode==='window')refreshTargets()
 }else{
  $('hint').textContent=initialHint;
  selectTab('layers');render()
 }
 syncProjection()
}
function syncProjection(){
 const busy=projecting||awaitingUSB;
 $('live').hidden=modeSelect.value!=='dashboard'&&state==='off';
 $('startProjection').disabled=!busy&&(state==='opening'||(modeSelect.value==='window'&&!$('targetWindow').value));
 $('startProjection').innerHTML=icon(busy?'stop':'play')+(busy?'Dừng chia sẻ':'Bắt đầu');
 $('targetWindow').disabled=$('refreshWindows').disabled=busy;
 if(modeSelect.value!=='dashboard'&&!busy)$('hint').textContent=state==='live'?'Đang phát bố cục · Nhấn Bắt đầu để chuyển nguồn':'Nhấn Bắt đầu để kết nối USB và chia sẻ';
}
function beginProjection(){
 awaitingUSB=false;projecting=true;
 $('projectionTitle').textContent='Đang kết nối…';
 $('hint').textContent='Đang chuẩn bị nguồn hình…';
 post(projectCommand(modeSelect.value));
 syncProjection()
}
function projectionMessage(d){
 if(d.type==='targets'){
  if(modeSelect.value!=='window'||projecting)return true;
  const select=$('targetWindow');
  select.replaceChildren(new Option(d.windows.length?'Chọn cửa sổ để phát…':'Không có cửa sổ phù hợp',''));
  for(const win of d.windows)select.add(new Option(win.title,win.key));
  syncProjection();return true
 }
 if(d.type==='projected'){
  if(!projecting)return true;
  if(d.label){
   $('projectionTitle').textContent=d.label;
   $('hint').textContent=d.label+'  →  AC-02';
   if(modeSelect.value==='mirror')$('projectionNote').textContent='Đang phản chiếu. Bản xem trước được ẩn để tránh lặp hình.'
  }
  if(d.image){
   $('projectionInfo').hidden=true;
   const img=$('projectionImage');img.hidden=false;
   img.style.transform=d.flip?'rotate(180deg)':'none';
   img.src='data:image/jpeg;base64,'+d.image
  }
  return true
 }
 if(d.type==='projectionEnd'){
  if(modeSelect.value!=='dashboard')chooseMode('dashboard');
  if(d.error)toast(d.error);
  return true
 }
 if(d.type==='live'&&awaitingUSB)beginProjection();
 if(d.type==='stopped'&&modeSelect.value!=='dashboard')chooseMode('dashboard');
 return false
}
modeSelect.onchange=()=>chooseMode(modeSelect.value);
$('targetWindow').onchange=syncProjection;
$('refreshWindows').onclick=refreshTargets;
$('backToLayout').onclick=()=>chooseMode('dashboard');
$('startProjection').onclick=()=>{
 if(!host)return toast('Hãy mở ứng dụng Leopard AC-02.');
 if(projecting||awaitingUSB)return chooseMode('dashboard');
 if(state==='live')beginProjection();
 else if(state==='off'){awaitingUSB=true;syncProjection();$('live').click()}
};
