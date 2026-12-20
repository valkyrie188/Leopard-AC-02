from generate import ROOT,WORK,OUT,FF,W,H
import struct,base64,json,shutil,subprocess,sys
def node(kind,x,y,scale=100,style='bar',color='',text='',font='Bahnschrift'):
    return dict(type=kind,x=x,y=y,size=scale,style=style,text=text,show=True,color=color,font=font)
def title(text,x,y,size,color=''):
    return node('text',x,y,size,color=color,text=text)
def metric(k,x,y,sz,color=''):
    return node(k,x,y,sz,'value',color)
scenes={
'core':('01-Loi-Plasma','Lõi plasma 3D','#4eeaff',[
    title('P L A S M A    /    0 1',219,83,80),
    node('time',219,154,93),
    node('cputemp',219,243,109),node('temp',219,324,109),
    metric('ram',219,398,109)]),
'prism':('02-Lang-Kinh','Lăng kính 3D','#f8bafa',[
    title('P R I S M    /    0 2',726,54,76),
    node('time',726,140,109),node('date',726,224,99,color='#ead3ff'),
    metric('cputemp',726,308,119),metric('temp',726,365,119,'#93ebff'),metric('ram',726,422,119)]),
'eclipse':('03-Chan-Troi-Su-Kien','Chân trời sự kiện 3D','#ffb360',[
    metric('cputemp',144,54,91),metric('temp',816,54,91),
    node('cpu',153,424,94),node('gpu',807,424,94),node('time',480,433,48)]),
'neon':('04-Xa-Lo-Neon','Xa lộ neon 3D','#61edff',[
    metric('cputemp',157,52,94),node('time',480,52,58),metric('temp',803,52,94,'#ff88df'),
    node('cpu',158,426,94),node('ram',480,426,94,color='#f2bcff'),node('gpu',802,426,94,color='#ff88df')])
}
def pack():
    for name,(slug,label,color,items) in scenes.items():
        video=(WORK/(name+'.mp4')).read_bytes()
        layout=dict(name=label,style='media',accent=color,base='#090b18',items=items,fit='cover',shade=0,media='')
        header=json.dumps(dict(format='OpenPanel',version=1,layout=layout,attachment=dict(type='video/mp4',length=len(video))),ensure_ascii=False,separators=(',',':')).encode('utf-8')
        package=b'OPL1'+struct.pack('<I',len(header))+header+video
        (OUT/(slug+'.openpanel')).write_bytes(package)
        print(slug,len(package))
def prepare():
    # Use the actual import, render and JPEG paths from an isolated OpenPanel test host.
    host=WORK/'app'
    shutil.copytree(ROOT.parent/'dist',host,dirs_exist_ok=True,ignore=shutil.ignore_patterns('*.lnk','*.log','examples','cpu'))
    studio=host/'ui'/'studio.js'
    studio.write_text(studio.read_text(encoding='utf-8-sig').replace("tick();post('ready')","tick()"),encoding='utf-8')
    lib=host/'ui'/'library.js'
    with lib.open('a',encoding='utf-8') as fp:
        fp.write('\nconst motionFiles={\n')
        for name,(slug,*_) in scenes.items():
            fp.write(name+':"'+base64.b64encode((OUT/(slug+'.openpanel')).read_bytes()).decode()+'",\n')
        fp.write('};\n'+(ROOT/'check.js').read_text(encoding='utf-8-sig'))
def ff(*args):
    subprocess.run([FF,'-v','error','-y',*map(str,args)],check=True)
def previews():
    report=json.loads((WORK/'test.json').read_text(encoding='utf-8-sig'))
    assert report.get('done'),report.get('error','Test did not complete')
    for name,(slug,*_) in scenes.items():
        check=report[name]
        print(name,check['size'],check['maxJPEG'],check['time'],check['margins'])
        assert min(check['margins'])>=0 and check['size']==[W,H] and check['time']>0 and 0<check['maxJPEG']<=51200
        overlay=WORK/(name+'-ui.png')
        overlay.write_bytes(base64.b64decode(check['overlay']))
        preview=WORK/(name+'-full.mp4')
        ff('-i',WORK/(name+'.mp4'),'-i',overlay,'-filter_complex','[0:v][1:v]overlay=0:0:format=auto,format=yuv420p','-an','-threads','5','-preset','fast','-crf','16',preview)
        ff('-ss',{'core':1.8,'prism':.33,'eclipse':2,'neon':.3}[name],'-i',preview,'-frames:v','1',OUT/'previews'/(slug+'.png'))
    inputs=[arg for name in scenes for arg in ('-i',WORK/(name+'-full.mp4'))]
    graph=';'.join('[%d:v]scale=768:384:flags=lanczos[v%d]'%(i,i) for i in range(4))+';[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|780_0|0_396|780_396:fill=0x151923,format=yuv420p'
    ff(*inputs,'-filter_complex',graph,'-an','-threads','6','-movflags','+faststart','-crf','16','-preset','fast',OUT/'OpenPanel-3D.mp4')
    ff('-i',OUT/'OpenPanel-3D.mp4','-filter_complex','fps=10,scale=896:-2:flags=lanczos,split[v][s];[s]palettegen=stats_mode=full[p];[v][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',OUT/'OpenPanel-3D.gif')
    ff('-i',OUT/'OpenPanel-3D.mp4','-ss','0.375','-frames:v','1',OUT/'OpenPanel-3D.png')
if __name__=='__main__':
    if 'pack' in sys.argv: pack();prepare()
    if 'preview' in sys.argv: previews()
