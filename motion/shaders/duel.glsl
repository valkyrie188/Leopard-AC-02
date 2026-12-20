#version 330
in vec2 tex;
uniform sampler2D art;
uniform float t,ratio;
out vec4 result;
const float PI=3.14159265;
float sq(float x){return x*x;}
mat2 turn(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
float hash(float k){return fract(sin(k*35.59)*29041.734);}
float noise(float x){
 float u=fract(x);return mix(hash(floor(x)),hash(floor(x)+1.),u*u*(3.-2.*u));
}
vec3 blue=vec3(.11,.53,1.),lime=vec3(.62,1.,.09),gold=vec3(1.,.72,.28);
float curve(float x){return smoothstep(0.,1.,x);}
float line(float d,float width){return 1.-smoothstep(width-.55,width+.55,abs(d));}
float flash(float x){return pow(max(0.,sin(x)),20.)+.38*pow(max(0.,sin(x-.74)),45.);}
float arc(vec2 p,vec2 a,vec2 b,float seed,float phase,float width){
 vec2 dir=b-a; float l=length(dir);dir/=l;vec2 q=p-a;
 float x=dot(q,dir)/l; if(x<0.||x>1.)return 0.;
 float y=dot(q,vec2(dir.y,-dir.x));
 float z=seed+phase;
 float off=0.;
 for(int i=0;i<6;i++){
  float f=exp2(float(i));
  off+=(noise(z+3.5*f*x+float(i)*23.)-.5)*pow(f,-.81);
 }
 float d=abs(y-0.29*l*off*sqrt(sin(x*PI)));
 return line(d,width)+.58*exp(-d/2.8)+.16*exp(-d/8.);
}
// Ray/plane intersection for luminous armillary rings rotating around the energy core.
vec3 seal(vec2 p,float time){
 vec3 eye=vec3(0,0,380),ray=normalize(vec3(p,-380.));
 vec3 light=vec3(0);
 for(int i=0;i<3;i++){
  float fi=float(i),ang=time*(i==1?-1.:1.)+fi*2.094;
  float tilt=.5+.22*sin(time*2.+fi);
  vec3 n=normalize(vec3(cos(ang),sin(ang),tilt));
  float k=-dot(n,eye)/dot(n,ray);
  vec3 hit=eye+k*ray;
  vec3 u=normalize(cross(vec3(0,0,1),n)),v=cross(n,u);
  float phi=atan(dot(hit,v),dot(hit,u));
  float r=length(hit)-(45.+fi*7.+2.*sin(time*3.+fi));
  float front=smoothstep(-15.,18.,hit.z);
  float rune=step(.28,cos(20.*phi-time*(5.+fi)));
  float intensity=.36*line(r,.58)+.29*line(r+2.,.42)*rune+.18*exp(-abs(r)*.36);
  light+=mix(lime,vec3(1.,.98,.52),front)*intensity*(.21+.85*front);
 }
 // A faceted glass core lit by a moving key and a warm rim.
 float radius=13.5+1.5*cos(time*4.);
 float B=dot(eye,ray),D=B*B-dot(eye,eye)+radius*radius;
 if(D>0.){
  vec3 n=normalize(eye-ray*(B+sqrt(D)));
  vec3 r=reflect(ray,n);r.xy=turn(time*2.)*r.xy;
  float filaments=pow(.5+.5*sin(7.*r.x+6.*sin(4.*r.z+time*3.)+time*4.),5.);
  light+=vec3(.09,.34,.02)*(.43+.5*r.y)+lime*(.66*filaments+.94*pow(1.-n.z,1.4))+
         vec3(1.,1.,.73)*pow(max(0.,dot(n,normalize(vec3(cos(time*3.),-.8,1.)))),28.);
 }
 return light;
}
void main(){
 vec2 p=tex*vec2(960,480);
 vec3 c=texture(art,vec2(tex.x,(p.y+3.)/(960.*ratio))).rgb;
 float f=flash(3.*t+.4)+.67*flash(5.*t-1.);
 float h;
 vec2 orb=vec2(528.+2.5*sin(t*2.),121.+3.*cos(3.*t));
 float l=length(p-orb);
 h=.64+.27*sin(t*4.-.4*sin(t*3.))+.08*cos(t*7.);
 c+=lime*(.22+.21*h)*exp(-l/38.);
 c*=mix(.14,1.,smoothstep(12.5+1.5*cos(t*4.),14.+1.5*cos(t*4.),l));
 if(l<82.)c+=seal(p-orb,t)*(.83+.45*h);
 float hammer=length((p-vec2(95,39))*vec2(.7,1.));
 c+=blue*(.12+.56*f)*exp(-hammer/65.);
 if(p.x<365.&&p.y<222.){
  float k=floor(32.*t/(2.*PI));
  float spark=arc(p,vec2(159,42),vec2(312,-3),1.,k,1.)+
    arc(p,vec2(45,29),vec2(1,177),9.,k,.8)+
    arc(p,vec2(157,70),vec2(290,88),29.,k,.83)+
    arc(p,vec2(12,3),vec2(52,48),7.,k,.48);
  c+=spark*mix(blue,vec3(.8,.97,1.),.2)*(.05+f);
 }
 if(p.x>372.&&p.x<632.&&p.y<317.){
  float k=floor(20.*t/(2.*PI));
  float spark=arc(p,orb+vec2(-19,21),vec2(410,251),32.,k,.77)+
    arc(p,orb+vec2(19,-17),vec2(618,23),15.,k,.62)+
    arc(p,orb+vec2(-15,-22),vec2(390,68),26.,k,.56);
  c+=lime*spark*pow(h,5.)*.76;
 }
 c+=vec3(.05,.17,.45)*(.38+f)*exp(-length(p-vec2(215.,265.))/122.);
 c+=vec3(.15,.23,.02)*h*exp(-length(p-vec2(690.,261.))/112.);
 result=vec4(c,1.);
}
