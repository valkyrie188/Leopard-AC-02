#version 330
in vec2 tex;
uniform sampler2D src;
uniform float t;
out vec4 o;
float line(float x,float y,float w){return 1.-smoothstep(w-.4,w+.55,abs(x-y));}
float sat(float x){return clamp(x,0.,1.);}
void main(){
 vec2 p=tex*vec2(960.,480.);
 vec3 c=textureLod(src,tex,1.).rgb;
 for(int i=2;i<7;i++){
  vec3 m=textureLod(src,tex,float(i)).rgb;
  c+=max(m-.6,0.)*.102;
 }
 float x=p.x-480.,d=abs(x),y=p.y;
 vec3 steel=vec3(.022,.036,.059);
 vec3 brass=vec3(.99,.74,.37);
 vec3 hue=mix(vec3(.16,.69,1.),vec3(.69,1.,.19),smoothstep(-100.,100.,x));
 float s=.5+.5*sin(6.2831853*d/480.-t*2.);
 float led=.45+.55*pow(s,6.);
 // Top centre inset for a live clock
 float roof=60.-clamp((d-63.)*.98,0.,70.);
 if(d<144.){
  float a=roof-y;
  c=mix(c,steel+brass*.05*exp(-abs(a)/9.),smoothstep(-.4,.45,a)*.88);
  c+=brass*line(a,0.,.63)*.85+hue*line(a,4.,.4)*led;
  c+=brass*line(abs(d-73.)+abs(y-26.),4.5,.86);
  if(d<28.)c+=brass*.51*line(y-d*(-.5),67.,.68);
 }
 // twin bevels, split running lights and corner inlays
 float Y=y-384.;
 float notch=clamp(20.-abs(d-184.),0.,16.)*.53;
 float edge=Y+notch;
 c=mix(c,steel,smoothstep(-.9,.9,edge)*.97);
 if(Y>=-12.){
  float delta=abs(edge);
  c+=hue*(.15+.24*led)*exp(-delta*.13);
  c+=hue*line(edge,0.,1.1)*(.72+.28*led);
  c+=vec3(.58,.68,.77)*line(edge,3.,.55)*.56;
  c+=hue*exp(-abs(edge-15.)/33.)*.046;
  c+=hue*line(y,437.,.45)*.32;
  c+=hue*line(y,479.,.54)*.62;
  if(Y>6.&&Y<46.){
   float div=abs(mod(x+96.,192.)-96.);
   c+=hue*.33*line(div,96.,.56);
  }
  c+=brass*.95*line(d+abs(Y-1.),6.,.9);
  c+=hue*.07*pow(.5+.5*cos(p.x*.43+p.y*.57),14.)*exp(-abs(Y-30.)*.03);
 }
 o=vec4(c,1.);
}
