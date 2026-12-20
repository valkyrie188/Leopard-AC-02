vec3 turn(vec3 p){
 p.y-=.056*sin(T);
 p.xy=rot(.58+.32*cos(T))*p.xy;
 p.xz=rot(.56*sin(T+.5))*p.xz;
 p.yz=rot(.4*cos(T))*p.yz;
 return p;
}
float map(vec3 p){
 p=turn(p);
 float a=atan(p.y,p.x)*1.5-T;
 vec2 q=vec2(length(p.xy)-.93,p.z);
 q=rot(a)*q;q.x=abs(q.x)-.463;
 return (length(q)-.284)*.57;
}
vec3 normal(vec3 p){
 vec2 u=vec2(.001,0.);
 return normalize(vec3(map(p+u.xyy)-map(p-u.xyy),map(p+u.yxy)-map(p-u.yxy),map(p+u.yyx)-map(p-u.yyx)));
}
vec3 env(vec3 d){
 vec3 purple=vec3(.24,.027,.77),sky=vec3(.026,.45,1.),rose=vec3(1.,.12,.51);
 vec3 v=mix(purple,sky,sat(.5+.6*d.x))*(.054+.2*sat(d.y));
 float m=abs(d.y-.22*d.x);
 v+=vec3(1.,.75,.91)*3.*smoothstep(.365,.39,d.y)*(1.-smoothstep(.54,.64,d.y));
 v+=sky*1.9*smoothstep(.87,.90,-d.x);
 v+=rose*2.6*smoothstep(.76,.95,d.x-.42*d.z);
 v+=vec3(.8,.99,1.)*3.8*pow(sat(dot(d,normalize(vec3(-.53,.5,.44)))),29.);
 v+=rose*.52*pow(1.-sat(abs(d.y+.59)),12.);
 v+=vec3(1.,.56,.3)*1.7*exp(-125.*abs(m-.13));
 v+=vec3(.25,.8,1.)*1.55*pow(sat(-d.y),9.);
 return v;
}
vec3 glass(vec3 p,vec3 rd,vec3 n){
 float f=1.-sat(-dot(n,rd));
 vec3 r=reflect(rd,n);
 vec3 hue=.56+.44*cos(vec3(4.,2.,.0)+9.*f+.65*p.y+cos(T)+p.z*2.);
 vec3 c=env(r)*(.19+.74*pow(f,3.))*(.22+1.5*hue);
 vec3 ray=refract(rd,n,.694);
 vec3 attenuation=vec3(.80,.69,1.);
 for(int b=0;b<3;b++){
   float l=.012;
   for(int j=0;j<40;j++){
    float k=-map(p+ray*l);
    if(k<.0006||l>2.1)break;
    l+=k;
   }
   if(l>2.1)break;
   p+=ray*l;
   vec3 normal2=-normal(p);
   vec3 refr=refract(ray,normal2,1.44);
   if(length(refr)>.0){
     vec3 d=normalize(refr+r*.026);
     c+=attenuation*vec3(env(d).r,env(refr).g,env(normalize(refr-r*.035)).b)*.7;
     attenuation*=.25;
   }
   attenuation*=vec3(.81,.72,1.);
   ray=reflect(ray,normal2);
 }
 c+=vec3(.24,.046,.55)*(.095+.46*pow(f,1.6));
 c+=vec3(.76,.83,1.)*pow(f,5.);
 return c;
}
vec3 scene(vec2 uv){
 vec2 q=uv+vec2(.436,-.02);
 float r=length(q);
 vec3 c=vec3(.013,.006,.034);
 c+=vec3(.20,.026,.28)*exp(-sq(r*2.3))*.64;
 c+=vec3(.086,.068,.58)*exp(-7.*dot(q-vec2(-.29,.06),q-vec2(-.29,.06)));
 c+=vec3(.47,.044,.215)*.5*exp(-158.*sq(q.y+.395)-5.*q.x*q.x);
 c+=vec3(.01,.008,.035)*sin(uv.y*4.+uv.x);
 c*=1.-.78*exp(-14.*sq(q.x)-1400.*sq(q.y+.438));
 vec3 ro=vec3(0.,0.,5.85),rd=normalize(vec3(q,-1.335));
 float t=3.97;
 if(r<.44){
 for(int i=0;i<113;i++){
   vec3 p=ro+rd*t;
   float d=map(p);
   if(d<.00065){c=glass(p,rd,normal(p))*.62;break;}
   t+=d;
   if(t>7.7)break;
 }
 }
 for(int i=0;i<14;i++){
  float index=float(i),a=index*2.37;
  vec3 mid=vec3(1.88*cos(a),1.64*sin(a)+.11*sin(T+a*7.),.5*cos(a+T));
  float rad=.024+.092*pow(fract(a*7.3),2.);
  vec3 oc=ro-mid;
  float b=dot(rd,oc),h=b*b-dot(oc,oc)+rad*rad;
  if(h>.0 && -b-sqrt(h)<(r<.44?t:100.)){
   vec3 n=normalize(oc-rd*(b+sqrt(h)));
   c=env(reflect(rd,n))*.75+vec3(.1,.03,.25)*pow(1.+dot(rd,n),2.);
  }
 }
 c*=mix(1.,.46,smoothstep(.01,.34,uv.x));
 c+=vec3(.14,.052,.18)*(1.-smoothstep(.0004,.0016,abs(uv.y+.053)))*step(.145,uv.x)*step(uv.x,.879);
 return c*vign(uv);
}
