"""Render original, loopable 3D scenes and pack editable OpenPanel templates."""
from pathlib import Path
import json, math, struct, subprocess, sys, time
import moderngl as gl, imageio_ffmpeg
ROOT=Path(__file__).resolve().parent
WORK=ROOT.parent/'.cache'/'motion'
OUT=ROOT.parent.parent/'OpenPanel-3D'
for p in [WORK,OUT,OUT/'previews']: p.mkdir(parents=True,exist_ok=True)
FF=imageio_ffmpeg.get_ffmpeg_exe()
W,H=960,480
FPS,SECS=24,8
N=FPS*SECS
VERT="""#version 330
out vec2 tex;
void main(){
 tex=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(2.*tex-1.,0.,1.);
}"""
POST="""#version 330
in vec2 tex;
uniform sampler2D src;
out vec4 o;
void main(){
 vec3 c=textureLod(src,tex,1.).rgb;
 for(int i=2;i<=7;i++){
  float d=exp2(float(i)-1.);
  vec2 u=vec2(d/1920.,d/960.);
  vec3 b=vec3(0.);
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
    b+=textureLod(src,tex+vec2(x,y)*u,float(i)).rgb;
  c+=.0095*max(b-vec3(.095),vec3(0.));
 }
 c=max(c,vec3(.0));
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),vec3(.454545));
 o=vec4(c,1.);
}
"""
def shader(k):return (ROOT/'shaders'/(k+'.glsl')).read_text(encoding='utf-8-sig')
def render(name,movie):
 ctx=gl.create_standalone_context()
 scene=ctx.program(vertex_shader=VERT,fragment_shader=shader('base')+'\n'+shader(name)+'\nvoid main(){frag=vec4(max(scene((tex-0.5)*vec2(2.,-1.)),vec3(0.)),1.);}')
 post=ctx.program(vertex_shader=VERT,fragment_shader=POST)
 quad=ctx.vertex_array(scene,[]); final=ctx.vertex_array(post,[])
 tex=ctx.texture((2*W,2*H),3,dtype='f2')
 tex.repeat_x=tex.repeat_y=False
 fbo=ctx.framebuffer([tex])
 out=ctx.simple_framebuffer((W,H),components=3)
 if movie:
  enc=subprocess.Popen([FF,'-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','5','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(WORK/(name+'.mp4'))],stdin=subprocess.PIPE)
 start=time.time()
 for i in (range(N) if movie else [0,48,116]):
  scene['T'].value=i/N*math.tau
  fbo.use();quad.render(vertices=3);tex.build_mipmaps(0,8)
  tex.use(location=0);out.use();final.render(vertices=3)
  buf=out.read(components=3,alignment=1)
  if movie:enc.stdin.write(buf)
  else:
   subprocess.run([FF,'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x480','-i','pipe:0','-frames:v','1',str(WORK/f'{name}-{i}.png')],input=buf,check=True)
  if movie and i%48==0:print(name,i,round(time.time()-start,2),'s')
 if movie:
  enc.stdin.close()
  if enc.wait():raise RuntimeError('Encoder failed')
 ctx.release()
if __name__=='__main__':
 for name in sys.argv[2:]:render(name,sys.argv[1]=='video')
