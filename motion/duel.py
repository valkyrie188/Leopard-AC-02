"""Render the user's supplied plate with procedural 3D lighting, geometry and live layers."""
from generate import gl,VERT,ROOT,WORK,FF,W,H,N,FPS,shader
from pack import node
from pathlib import Path
import json,math,subprocess,struct,sys
OUT=ROOT.parent.parent/'Leopard-AC-02-DOM'
OUT.mkdir(exist_ok=True)
def render(source,video):
    ctx=gl.create_standalone_context()
    width,height=1191,671
    pic=subprocess.check_output([FF,'-v','error','-i',source,'-vf',f'scale={width}:{height}','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'])
    art=ctx.texture((width,height),3,pic,alignment=1)
    scene=ctx.program(vertex_shader=VERT,fragment_shader=shader('duel'))
    scene['ratio'].value=height/width
    geometry=ctx.program(vertex_shader=shader('shards'),fragment_shader="""#version 330
in vec4 tint;
out vec4 result;
void main(){if(tint.a<0.01)discard;result=tint;}""")
    post=ctx.program(vertex_shader=VERT,fragment_shader=shader('alloy'))
    quad,rocks,finish=[ctx.vertex_array(p,[]) for p in (scene,geometry,post)]
    buf=ctx.texture((W*2,H*2),3,dtype='f2')
    buf.repeat_x=buf.repeat_y=False
    frame=ctx.framebuffer([buf],ctx.depth_renderbuffer((W*2,H*2)))
    out=ctx.simple_framebuffer((W,H),components=3)
    if video:
        mp4=subprocess.Popen([FF,'-v','error','-y','-f','rawvideo','-s','960x480','-pix_fmt','rgb24','-r',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-crf','15','-threads','5','-pix_fmt','yuv420p','-movflags','+faststart',str(WORK/'duel.mp4')],stdin=subprocess.PIPE)
    for index in (range(N) if video else [0,12,80]):
        for prog in (scene,geometry,post):prog['t'].value=index*math.tau/N
        frame.use();frame.clear()
        art.use(0);quad.render(vertices=3)
        ctx.enable(gl.BLEND|gl.DEPTH_TEST)
        rocks.render(mode=gl.TRIANGLES,vertices=24,instances=245)
        ctx.disable(gl.BLEND|gl.DEPTH_TEST)
        buf.build_mipmaps(0,7)
        out.use();buf.use(0);finish.render(vertices=3)
        pixels=out.read(components=3,alignment=1)
        if video:mp4.stdin.write(pixels)
        else:subprocess.run([FF,'-v','error','-y','-f','rawvideo','-s','960x480','-pix_fmt','rgb24','-i','pipe:0','-frames:v','1',str(WORK/f'duel-{index}.png')],input=pixels,check=True)
    if video:
        mp4.stdin.close()
        assert mp4.wait()==0
    ctx.release()
def package():
    hues=['#57cfff','#87deff','#ffda8c','#d5ff83','#aeff49']
    items=[node('time',480,28,37)]
    for i,k in enumerate(['cputemp','cpu','ram','gpu','temp']):
        items.append(node(k,96+192*i,411,94,'sigil',hues[i]))
    colors=['#63cfff','#79d6ff','#9ce6ff','#ffcf77','#dcff90','#bcff72','#abfa4e']
    for i,drive in enumerate('CDEFGHL'):
        disk=node('disk',81+133*i,458,71,'mini',colors[i])
        disk.update(drive=drive+':',mode='free',unit='auto')
        items.append(disk)
    plus='plus' in sys.argv
    if plus:
        items=items[:-7]
        for x,y,key,unit,hue in [(116,308,'cpuclock','MHz','#71d5ff'),(116,352,'ramclock','MT/s','#9ce3ff'),
                                 (844,308,'gpuclock','MHz','#bfff67'),(844,352,'vram','GiB','#ceff8e')]:
            card=node(key,x,y,93,'chip',hue)
            card['unit']=unit
            items.append(card)
        strip=node('diskstrip',480,458,84,'mini')
        strip.update(mode='free',unit='auto',width=928,speed=38,dual=True)
        items.append(strip)
    layout=dict(name='DOM · Lôi chiến 3D Plus' if plus else 'DOM · Lôi chiến 3D',style='media',accent='#70dfff',base='#070f19',items=items,fit='cover',shade=0,media='')
    video=(WORK/'duel.mp4').read_bytes()
    header=json.dumps(dict(format='OpenPanel',version=1,layout=layout,attachment=dict(type='video/mp4',length=len(video))),ensure_ascii=False,separators=(',',':')).encode('utf-8')
    (OUT/('DOM-3D-Plus.openpanel' if plus else 'DOM-3D.openpanel')).write_bytes(b'OPL1'+struct.pack('<I',len(header))+header+video)
if __name__=='__main__':
    if 'render' in sys.argv:render(sys.argv[-1],'video' in sys.argv)
    if 'pack' in sys.argv:package()
