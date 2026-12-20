#version 330
in vec2 tex;
uniform float T;
out vec4 frag;
const float PI=3.141592654, TAU=6.283185307;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
float sat(float a){return clamp(a,0.,1.);}
float sq(float x){return x*x;}
float h21(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float w=.5,v=0.;
 for(int i=0;i<5;i++){v+=noise(p)*w;p=rot(.7)*p*2.03+3.;w*=.5;}
 return v;
}
float stars(vec2 p,float scale,float cutoff){
 vec2 id=floor(p*scale),q=fract(p*scale)-.5;
 float v=h21(id);
 q+=(vec2(h21(id-17.),h21(id+4.))-.5)*.7;
 return smoothstep(cutoff,1.,v)*exp(-dot(q,q)*420.)*(.75+.25*cos(T*2.+v*300.));
}
vec3 dust(vec2 p){
 return vec3(.34,.63,1.)*(stars(p,47.,.84)*.42+stars(p,19.,.93)*.65+stars(p,92.,.9)*.3);
}
float rect(vec2 p,vec2 b,float r){
 vec2 d=abs(p)-b+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
float vign(vec2 p){return sat(1.19-.44*p.x*p.x-.8*p.y*p.y);}
