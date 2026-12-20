const vec3 ice=vec3(.014,.82,1.0);
vec2 nearest(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 ring(vec3 p,float r,float spin,float n,float h){
 float sector=TAU/n;
 float angle=atan(p.y,p.x)+spin;
 float x=mod(angle+.5*sector,sector)-.5*sector;
 vec2 q=vec2(length(p.xy)-r,p.z);
 float d=rect(q,vec2(h*.84,h),.017);
 float slice=(abs(x)-sector*.44)*r;
 float body=max(d,slice)-.006;
 float e=abs(q.x);
 float id=1.;
 if(abs(q.y)>h-.011 && e<.036) id=2.;
 if(e>h*.84-.012 && abs(q.y)<.018)id=2.;
 if(abs(x)>.35*sector)id=3.;
 if(mod(angle*28.,2.)<.37 && abs(q.y)>h-.015 && e>.05)id=4.;
 if(abs(x)<sector*.19 && abs(q.x)<.010 && abs(q.y)>h-.007)id=5.;
 if(abs(x)>sector*.405 && e<.055)id=2.;
 vec2 rail=vec2(length(vec2(q.x+.022,q.y))-.034,3.);
 return nearest(rail,vec2(body,id));
}
vec2 map(vec3 p){
 vec2 a=vec2(length(p)-.355,6.);
 vec3 q=p;
 q.xy=rot(T)*q.xy;
 q.xz=rot(.62+.32*sin(T))*q.xz;
 q.yz=rot(-.36)*q.yz;
 a=nearest(a,ring(q,1.25,T,18.,.104));
 q=p;
 q.xy=rot(-T+.8)*q.xy;
 q.yz=rot(1.04+.32*cos(T))*q.yz;
 a=nearest(a,ring(q,.968,-T,14.,.094));
 q=p;q.xy=rot(T*2.)*q.xy;q.xz=rot(-.97)*q.xz;
 a=nearest(a,ring(q,.686,T,10.,.087));
 return a;
}
vec3 normal(vec3 p){
 vec2 e=vec2(.0013,0.);
 return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));
}
vec3 studio(vec3 r){
 float strip=pow(sat(dot(r,normalize(vec3(-.38,.82,.37)))),10.);
 vec3 c=vec3(.035,.064,.09)*(.48+.5*r.y);
 c+=strip*vec3(.6,.8,1.5)+step(.92,r.y)*.65;
 c+=ice*(smoothstep(.62,.89,r.x)+.75*smoothstep(.95,.985,-r.x));
 c+=vec3(.62,.38,.15)*pow(sat(dot(r,normalize(vec3(-.75,-.6,-.1)))),18.);
 return c;
}
vec3 scene(vec2 uv){
 vec2 s=uv-vec2(.427,.002);
 float r=length(s);
 float ang=atan(s.y,s.x);
 vec3 c=vec3(.0021,.005,.011)+ice*.021*exp(-r*r*6.);
 c+=dust(s)*smoothstep(-.25,.1,uv.x);
 c+=.022*ice*pow(.5+.5*cos(ang*130.+T),6.)*exp(-5.*r);
 float hud=rect(uv+vec2(.543,.004),vec2(.385,.411),.036);
 c+=vec3(.004,.015,.021)*(1.-smoothstep(-.008,.01,hud));
 c+=.088*ice*(1.-smoothstep(.0004,.002,abs(hud)));
 c+=ice*.042*step(.99,cos(uv.x*153.))*step(.99,cos(uv.y*153.));
 for(int i=0;i<2;i++){
  float rr=.423+float(i)*.033;
  float dash=step(.1,cos(ang*(i==0?136.:12.)+T*float(i*2-1)));
  c+=ice*dash*(1.-smoothstep(.001,.003,abs(r-rr)))*.12;
 }
 vec3 ro=vec3(0.,.03,5.15),rd=normalize(vec3(s,-1.465));
 float t=3.56;vec2 d=vec2(0.);
 float light=0.;
 if(r<.409){
 for(int i=0;i<100;i++){
   vec3 p=ro+t*rd;
   d=map(p);
   if(d.x<.00095||t>6.7)break;
   light+=.026*exp(-10.*abs(length(p)-.35))*min(.25,d.x)*10.;
   t+=max(.00065,d.x*.82);
 }
 if(d.x<.001&&t<6.7){
   vec3 p=ro+t*rd,n=normal(p);
   vec3 v=reflect(rd,n);
   float f=pow(1.-sat(dot(n,-rd)),3.);
   float ao=clamp(map(p+n*.14).x/.14,.16,1.);
   float diff=sat(dot(n,normalize(vec3(-.7,.78,.8))));
   c=(vec3(.029,.043,.075)*(.3+diff)+studio(v)*.53)*ao;
   c+=ice*.20*sat(dot(n,normalize(-p)))/dot(p,p);
   c+=ice*f*.075;
   if(d.y==2.)c*=.14;
   if(d.y==3.)c*=.42;
   if(d.y==4.)c=vec3(1.,.24,.05)*1.4;
   if(d.y==5.)c=ice*(2.2+cos(T*4.+p.x));
   if(d.y==6.){
    vec3 b=n;b.xz=rot(T)*b.xz;
    float a=fbm(b.xy*3.+b.z*4.+vec2(sin(T),cos(T))*.72);
    float l=abs(sin(16.*a+T*2.));
    c=ice*(.14+2.*f+.34*a)+vec3(.46,1.,1.)*.088/(l+.04);
    c+=vec3(1.)*pow(sat(dot(-rd,n)),30.)*1.5;
   }
 }
 }
 c+=ice*(light+.15*exp(-14.*r));
 return c*vign(uv);
}
