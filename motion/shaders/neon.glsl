const vec3 pink=vec3(1.,.006,.205),blue=vec3(.022,.16,1.),cyan=vec3(.011,.84,1.);
vec3 sky(vec2 p){
 vec2 sun=p-vec2(0.,.146);
 float d=length(sun);
 vec3 c=mix(vec3(.005,.002,.024),vec3(.28,.012,.2),exp(-sq((p.y-.03)*4.8)));
 c+=.2*dust(p);
 c+=pink*.44*exp(-d*5.)+vec3(.75,.053,.006)*.31*exp(-sq(d*4.7));
 float stripe=smoothstep(.00,.003,mod(sun.y+.145,.022)-sat(.5-sun.y*4.)*.010);
 vec3 sunCol=mix(pink,vec3(1.,.56,.062),smoothstep(-.13,.13,sun.y))*1.77;
 c=mix(c,sunCol,stripe*(1.-smoothstep(.145,.146,d)));
 for(int i=0;i<3;i++){
  float j=float(i);
  float y=.02+(noise(vec2(p.x*16.,j*14.))*.16+.047*noise(vec2(p.x*60.,j*5.)))*(.37+abs(p.x)*2.)-.018*j;
  y-=.033*exp(-sq(p.x*9.));
  c=mix(c,vec3(.089,.009,.11)*(1.-.34*j),1.-smoothstep(y-.002,y,p.y));
 }
 return c;
}
vec3 road(vec3 ro,vec3 rd,vec2 p){
 float z=-ro.y/rd.y;
 vec2 f=ro.xz+rd.xz*z;
 float x=abs(f.x);
 float zz=f.y+T*40./TAU;
 float wet=fbm(vec2(f.x*22.,f.y*3.+8.*sin(T)));
 vec3 c=vec3(.014,.006,.041);
 float center=exp(-abs(f.x)*1.13);
 c+=pink*(.13+.15*wet)*center;
 c+=blue*.21*exp(-abs(x-4.4)*.44);
 float fade=smoothstep(0.,.12,-p.y);
 vec3 light=f.x<0.?cyan:pink;
 c+=light*(.05+wet*.47)*exp(-sq((x-4.)*.9));
 c+=vec3(.96,.48,.83)*step(abs(x-1.96),.038)*smoothstep(.2,.28,mod(zz,5.))*step(mod(zz,5.),2.82)*fade;
 c+=light*2.4*(1.-smoothstep(.013,.069,abs(x-4.05)));
 c+=light*.6*(1.-smoothstep(.02,.045,abs(x-4.37)));
 c+=blue*.083*step(.97,fract(zz*.5))*fade;
 c+=pink*.6*(1.-smoothstep(.005,.035,abs(x-.043)))*fade;
 return mix(c,vec3(.17,.02,.22),1.-exp(-z*.018));
}
vec3 tower(vec3 ro,vec3 rd,vec3 center,vec3 extent,float rand,out float depth){
 vec3 v=(center-ro)/rd;
 vec3 u=extent/abs(rd);
 vec3 s=v-u;
 float t=max(max(s.x,s.y),s.z);
 vec3 end=v+u;
 depth=1e4;
 if(t<.02 || t>min(min(end.x,end.y),end.z))return vec3(0.);
 depth=t;
 vec3 h=ro+t*rd-center;
 vec2 q=t==s.x?h.zy:h.xy;
 vec2 sz=t==s.x?extent.zy:extent.xy;
 vec3 light=rand<.26?pink:(rand<.58?blue:cyan);
 if(rand>.89)light=vec3(.83,.12,1.);
 vec3 c=vec3(.005,.003,.018)+light*.018*(.3+q.y/sz.y);
 vec2 win=vec2(q.x*3.4,q.y*2.1);
 float pick=h21(floor(win)+rand*26.);
 if(pick>.59 && abs(fract(win.x)-.5)<.32 && abs(fract(win.y)-.5)<.23)c+=light*(.09+.49*pick)*rand;
 vec2 edge=sz-abs(q);
 if(edge.x<.034 || edge.y<.053)c+=light*.68;
 if(rand>.58 && abs(edge.x-.20)<.038)c+=light*.57;
 if(rand<.25 && mod(q.y,1.48)<.055)c+=light*.87;
 if(rand>.25&&rand<.53 && abs(q.x)<.18 && abs(q.y)<sz.y*.72)c+=pink*1.2;
 return mix(c,vec3(.23,.018,.2),1.-exp(-.007*t));
}
vec3 scene(vec2 uv){
 vec2 p=uv+vec2(0.,.071);
 vec3 ro=vec3(.23*sin(T),1.22+.022*sin(T*4.),0.);
 vec3 rd=normalize(vec3(p,.59));
 vec3 c=p.y<0.?road(ro,rd,p):sky(p);
 float nearest=150.;
 float side=sign(p.x);
 float travel=T/TAU*40.;
 for(int i=0;i<29;i++){
  float base=float(i)*5.+mod(-travel,5.)-5.;
  if(base>nearest+3.)break;
  float seed=mod(float(i)-floor(-travel/5.),8.);
  for(int j=0;j<2;j++){
   float k=float(j);
   float rand=h21(vec2(seed+5.,side+k*11.+8.));
   float r=h21(vec2(seed+18.,side+k*21.+12.));
   float h=(1.2+rand*rand*4.5)*(1.+k*1.54);
   float x=side*(7.8+3.*r+k*6.);
   float d;
   vec3 col=tower(ro,rd,vec3(x,h,base),vec3(1.6+r,h,1.4+rand*.72),r,d);
   if(d<nearest){nearest=d;c=col;}
  }
 }
 if(abs(rd.x)>.001){
  float hit=(side*4.63-ro.x)/rd.x;
  vec3 rail=ro+rd*hit;
  if(rail.y>.0&&rail.y<.59){
    float z=rail.z+travel;
    vec3 hue=side>0.?pink:cyan;
    c=hue*(.029+1.32*step(.5,rail.y)+.53*step(rail.y,.091)+.36*step(mod(z,2.5),.12));
  }
  if(rail.y>0.&&rail.y<3.3){
    float z=mod(rail.z+travel+.03,10.)-.03;
    if(z<.054)c=(side>0.?pink:cyan)*2.2;
  }
 }
 c+=pink*.097*exp(-sq(p.y*30.));
 c*=1.-.87*smoothstep(.29,.435,-uv.y);
 c*=1.-.81*smoothstep(.30,.448,uv.y);
 c*=1.-.58*smoothstep(.25,.7,abs(uv.x))*smoothstep(.19,.339,uv.y);
 float bars=smoothstep(.258,.38,abs(uv.y));
 c=mix(c,vec3(.004,.003,.023),bars*.944);
 c+=mix(cyan,pink,smoothstep(-.52,.52,uv.x))*step(.013,abs(uv.x))*.145*(1.-smoothstep(.001,.002,abs(abs(uv.y)-.305)));
 return c*vign(uv);
}
