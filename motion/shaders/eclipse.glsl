vec3 orbit(vec3 p){
 float r=length(p.xz);
 float a=atan(p.z,p.x);
 float R=log(r);
 float k=a*2.-3.*T+R*6.;
 float n=fbm(vec2(R*30.+cos(k)*1.5,sin(k)*2.7+sin(a+T)));
 float rings=.5+.5*cos(R*219.+7.*n+1.6*sin(k)+1.4*noise(vec2(R*206.,cos(k)*6.)));
 float u=fbm(vec2(R*62.+n*.94,cos(a-T+5.*R)*5.+sin(3.*a-4.*T)));
 float emiss=(.07+2.9*u*u*u+1.5*n*n*n)*(.17+.51*rings+.92*pow(rings,7.));
 float f=exp(-.56*(r-2.6))*smoothstep(1.94,2.38,r)*(1.-smoothstep(5.9,8.,r));
 vec3 c=mix(vec3(1.,.11,.013),vec3(1.,.66,.22),sat(1.26*f*u+.15*n));
 return c*emiss*f*(1.44-.99*p.x/r);
}
vec3 scene(vec2 uv){
 vec2 q=rot(.196)*(uv-vec2(0.,.029));
 float tilt=.156+.035*sin(T);
 vec3 ro=vec3(0.,0.,11.3),rd=normalize(vec3(q,-1.064));
 ro.yz=rot(-tilt)*ro.yz;rd.yz=rot(-tilt)*rd.yz;
 vec3 p=ro,c=vec3(0.);
 float trans=1.,minr=100.,orb=0.;
 bool swallowed=false;
 for(int i=0;i<145;i++){
  float r=length(p);
  minr=min(minr,r);
  if(r<.89){swallowed=true;break;}
  if(r>15.5)break;
  float dt=.059*r;
  vec3 pull=-p/(r*r*r)*1.075;
  rd=normalize(rd+pull*dt);
  vec3 next=p+rd*dt;
  if(p.y*next.y<=0.){
    vec3 hit=mix(p,next,p.y/(p.y-next.y));
    c+=trans*orbit(hit)*1.27;
    trans*=.46+.48*smoothstep(4.,8.,length(hit.xz));
  }
  orb+=.012*exp(-sq((r-1.10)*5.2));
  p=next;
 }
 vec2 pp=vec2(atan(rd.x,-rd.z),asin(rd.y));
 vec3 sky=vec3(.004,.005,.012);
 float nebula=fbm(pp*3.8+vec2(0.2,.5));
 sky+=vec3(.41,.116,.023)*pow(nebula,5.)*.89;
 sky+=vec3(.01,.013,.04)*noise(pp*7.);
 sky+=dust(pp)*.49+vec3(1.,.64,.27)*stars(pp,51.,.976)*1.22;
 if(!swallowed)c+=sky*trans;
 c+=vec3(1.,.28,.033)*max(0.,orb-.19)*.82;
 c+=vec3(.65,.13,.02)*.12*exp(-72.*abs(q.y))*smoothstep(.147,.26,abs(q.x));
 float dist=length(q);
 c*=1.-.87*smoothstep(.38,.97,abs(uv.x));
 c*=1.-.86*smoothstep(.286,.454,-uv.y);
 c*=1.-.88*smoothstep(.30,.467,uv.y);
 return c*vign(uv);
}
