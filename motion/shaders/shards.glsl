#version 330
uniform float t;
out vec4 tint;
const float tau=6.28318531;
float hash(float x){return fract(sin(x*33.3+.21)*43758.54);}
mat2 tr(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 corner(int i){
 if(i<2)return vec3(0,i==0?-1.25:1.15,0);
 return vec3(sin(float(i)*tau/4.)*.65,0,cos(float(i)*tau/4.)*.52);
}
vec3 spin(vec3 a,float u,float v){a.xy=tr(u)*a.xy;a.yz=tr(v)*a.yz;return a;}
void main(){
 float i=float(gl_InstanceID);
 int k=gl_VertexID/3,j=k%4;int idx=gl_VertexID%3;
 vec3 a=corner(k/4),b=corner(2+j),c=corner(2+(j+1)%4);
 vec3 n=normalize(cross(b-a,c-a))*sign(.5-float(k/4));
 float l=hash(i),q=hash(i+211.),m=hash(i+31.);
 float phase=fract(l+t/tau*(1.+floor(m*2.)));
 float omega=q*tau+t*(1.+floor(3.*l));
 vec3 center;
 bool green=i<45.;
 bool dust=i>=85.;
 if(!dust){
  float ang=omega+q*4.;
  float r=green?55.+50.*m:68.+69.*m;
  center=vec3(cos(ang)*r,sin(ang)*r*.21,sin(ang)*r*.9);
  center.xy=tr(green?-.78:.54)*center.xy;
  center.xy+=(green?vec2(528,121):vec2(95,39))-vec2(480,240);
  center.xy-=center.xy*center.z/680.;
 }else{
  center=vec3(1210.*(q-.5)+sin(omega)*40.,185.-410.*phase,360.*(m-.52));
 }
 float size=dust?.36+2.8*pow(m,7.):.85+3.25*pow(l,4.);
 vec3 local=spin(idx==0?a:idx==1?b:c,omega*2.,omega*3.)*size;
 if(dust){local.y*=1.45;local.x+=-.32*local.y;}
 vec3 world=center+local;
 vec2 p=world.xy*680./(680.-world.z);
 gl_Position=vec4(p/vec2(480,240),-world.z/450.,1.);
 vec3 N=spin(n,omega*2.,omega*3.);
 vec3 color=dust?vec3(1.,.43,.10):green?vec3(.62,1.,.05):vec3(.07,.58,1.);
 float lighting=clamp(dot(N,normalize(vec3(-.4,-.65,.65))),0.,1.);
 float shine=pow(abs(dot(N,normalize(vec3(.4,.33,.8)))),9.);
 vec3 rgb=mix(vec3(.04,.042,.05),color,lighting*.88+.12)+shine*1.3;
 if(dust)rgb+=color*(.8+.45*sin(omega*3.));
 float fade=dust?smoothstep(0.,.18,phase)*(1.-smoothstep(.82,1.,phase))*.74:.95;
 vec2 screen=p+vec2(480,240);
 float faces=min(length(screen-vec2(343.,136.)),length(screen-vec2(673,91)));
 fade*=smoothstep(43.,82.,faces);
 tint=vec4(rgb,fade);
}
