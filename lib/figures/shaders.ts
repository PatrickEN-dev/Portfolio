/**
 * Centroid: the middle of a pixel on the outline may lie outside the piece, and its colour would come from beyond the edge.
 *
 * Places a plate: i0 middle and scale, i1 turn, i2 half sizes and corner, i3 edge, material, energy and fade, i4 colour, i5 print.
 */
export const PIECE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 i0;
layout(location=3) in vec4 i1;
layout(location=4) in vec4 i2;
layout(location=5) in vec4 i3;
layout(location=6) in vec4 i4;
layout(location=7) in vec4 i5;
uniform mat4 M;
centroid out vec3 W;centroid out vec3 N;centroid out vec3 P;centroid out vec3 Q;
flat out vec4 H;flat out vec4 A;flat out vec4 C;flat out vec4 U;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
  float r=min(i3.x,min(i2.w,i2.z));
  vec3 p=vec3(a.xy*(i2.xy-i2.w)+a.zw*(i2.w-r+r*b.x),b.z*(i2.z-r)+r*b.y);
  vec3 n=vec3(a.zw*b.x,b.y);
  if(b.w<.5){p=vec3(0,0,b.z*i2.z);n=vec3(0,0,b.z);}
  P=p;Q=n;
  W=spin(i1,p*i0.w)+i0.xyz;N=spin(i1,n);
  H=i2;A=i3;C=i4;U=i5;
  gl_Position=M*vec4(W,1);
}`;

export const WIRE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in float d;
uniform mat4 M;
uniform vec4 mA,mC;
centroid out vec3 W;centroid out vec3 N;centroid out vec3 P;centroid out vec3 Q;
flat out vec4 H;flat out vec4 A;flat out vec4 C;flat out vec4 U;
void main(){W=a;N=b;P=vec3(d,0,0);Q=b;H=vec4(1);A=mA;C=mC;U=vec4(0);gl_Position=M*vec4(a,1);}`;

export const SHADOW_FRAGMENT = `#version 300 es
precision mediump float;
flat in vec4 A;
void main(){if(A.w>.6)discard;}`;

export const PAINT_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
centroid in vec3 W;centroid in vec3 N;centroid in vec3 P;centroid in vec3 Q;
flat in vec4 H;flat in vec4 A;flat in vec4 C;flat in vec4 U;
uniform vec3 E,L,Lr,Lu,cKey,cSky,cGround,cRim,cSide;
uniform mat4 S;
uniform vec4 F;
uniform vec2 V;
uniform sampler2D tC,tD,tB;
uniform sampler2DShadow tZ;
out vec4 o;
const float PI=3.14159265;
const vec2 DISK[16]=vec2[16](vec2(.1768,0.),vec2(-.2258,.2068),vec2(.0346,-.3938),vec2(.2846,.3712),vec2(-.5222,-.0924),vec2(.4947,-.3147),vec2(-.1655,.6155),vec2(-.3156,-.6076),vec2(.6846,.25),vec2(-.7123,.294),vec2(.3434,-.7337),vec2(.2537,.8089),vec2(-.7647,-.4432),vec2(.8971,-.1972),vec2(-.5475,.7788),vec2(-.1265,-.9761));
float noise(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
// How much of the lamp reaches the point. The further away what stands in the way, the softer the edge.
float sun(vec3 w,vec3 n,float size){
  vec3 s=(S*vec4(w+n*1.2,1)).xyz*.5+.5;
  if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998)))||s.z>1.)return 1.;
  float g=2.*PI*noise();
  size*=min(1.,F.z/840.);
  float z=0.,k=0.,R=size/F.z;
  mat2 J=mat2(cos(g),sin(g),-sin(g),cos(g));
  for(int i=1;i<16;i+=2){float h=textureLod(tD,s.xy+J*DISK[i]*R,0.).r;if(h<s.z-.0012){z+=h;k+=1.;}}
  if(k<.5)return 1.;
  float r=clamp((s.z-z/k)*F.w*.16,1.1,size)/F.z,l=0.;
  for(int i=0;i<16;i++)l+=texture(tZ,vec3(s.xy+J*DISK[i]*r,s.z-.0009))+texture(tZ,vec3(s.xy+J*(DISK[i].yx*vec2(-.8,.8))*r,s.z-.0009));
  return l/32.;
}
float pulse(float x){x=fract(x);return smoothstep(0.,.07,x)*exp(-6.*x);}
float wide(vec3 w){vec2 s=(S*vec4(w,1)).xy*.5+.5;return 1.-texture(tB,s).r;}
float panel(vec3 d,vec3 c,vec3 r,vec3 u,vec2 s,float b){
  float k=dot(d,c);
  vec2 p=abs(vec2(dot(d,r),dot(d,u)))/max(k,1e-3),q=1.-smoothstep(s-b,s+b,p);
  return k>0.?q.x*q.y:0.;
}
// The studio around the pieces: big soft lights that only show in what is polished.
vec3 studio(vec3 d,float r){
  float b=.03+r*.95,e=1./(1.+r*2.2);
  vec3 c=mix(cGround,cSky,smoothstep(-.6,.8,d.y));
  c+=cKey*1.5*e*panel(d,L,Lr,Lu,vec2(.34,.5),b);
  c+=cSide*e*panel(d,vec3(-.9415,.2973,.1586),vec3(.1658,-.001,.9862),vec3(.2934,.9548,-.0484),vec2(.42,.62),b);
  c+=cRim*e*panel(d,vec3(.9728,.1638,-.1638),vec3(-.1662,.001,-.9861),vec3(-.1614,.9865,.0282),vec2(.13,1.1),b);
  c+=cSky*2.4*e*panel(d,vec3(.1203,.9522,.2807),vec3(.9187,.0004,-.3951),vec3(-.3763,.3053,-.8747),vec2(.9,.2),b);
  return c;
}
vec2 split(float r,float nv){vec4 q=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
// Bright metal keeps its colour instead of burning to white.
vec3 film(vec3 v){
  v=mat3(.842479062,.042328242,.042375655,.0784336,.878468636,.0784336,.079223745,.079166127,.879142974)*v;
  v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);
  vec3 x=v*v,y=x*x;
  v=15.5*y*x-40.14*y*v+31.96*y-6.868*x*v+.4298*x+.1191*v-.00232;
  v=pow(max(v,0.),vec3(1.18));
  float l=dot(v,vec3(.2126,.7152,.0722));
  v=l+1.28*(v-l);
  return clamp(mat3(1.196879005,-.052896852,-.052971636,-.098020881,1.15190313,-.09804345,-.099029744,-.098961177,1.151073673)*v,0.,1.);
}
vec3 metal(vec3 n,vec3 v,vec3 r,float s,float nv){
  vec3 tint=C.rgb,h=normalize(L+v);
  float rough=C.a,nl=max(dot(n,L),0.),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  float aa=max(rough*rough,.03);
  aa*=aa;
  float dd=nh*nh*(aa-1.)+1.,kk=(rough+1.)*(rough+1.)/8.;
  vec3 fresnel=tint+(1.-tint)*pow(1.-vh,5.);
  vec3 c=aa/(PI*dd*dd)*fresnel/(4.*(nv*(1.-kk)+kk)*(nl*(1.-kk)+kk))*cKey*nl*s;
  vec2 ab=split(rough,nv);
  c+=studio(r,rough)*(tint*ab.x+ab.y)*mix(.62,1.,s);
  return film(c+vec3(1.,.34,.08)*A.z*(.16+2.8*pulse(P.x/420.-F.x*.5)));
}
vec3 matte(vec3 n,vec3 r,float s,float nv){
  vec2 f=P.xy/(2.*H.xy)+.5,uv=vec2(mix(U.x,U.z,f.x),mix(U.w,U.y,f.y));
  vec3 paint=A.y==1.&&Q.z>.6?texture(tC,uv,-.6).rgb:C.rgb;
  float d=max(dot(n,L),0.)/.82,low=mix(.84,1.,smoothstep(0.,34.,W.y));
  vec3 k=vec3(.655,.65,.64)*(.89+.11*n.y)*low+vec3(.47,.455,.43)*d*s;
  k=mix(k,k*.94+vec3(.1,.085,.06)*max(dot(n,normalize(vec3(.9,.15,-.2))),0.),F.y);
  vec3 shine=studio(r,.32)*(.028+.3*pow(1.-nv,5.));
  vec3 c=pow(max(pow(paint,vec3(2.2))*k*1.02+shine,0.),vec3(1./2.2));
  return mix(c,vec3(1.,.66,.36),A.z);
}
vec4 look(){
  vec3 n=normalize(N);
  // The floor is only its shadow, and the page shows through.
  if(A.y==4.){
    vec2 e=min(gl_FragCoord.xy,V-gl_FragCoord.xy)/(vec2(.24,.13)*V.y);
    float a=C.a*(.45*(1.-sun(W,n,34.))+.55*(1.-wide(W)))*smoothstep(0.,1.,min(e.x,e.y));
    return vec4(C.rgb*a,a);
  }
  if(A.y==3.)return vec4(C.rgb*A.z,1);
  vec3 v=normalize(E-W),r=reflect(-v,n);
  float s=sun(W,n,20.),nv=max(dot(n,v),.03);
  vec3 c=A.y==2.||A.y==5.?metal(n,v,r,s,nv):matte(n,r,s,nv);
  return vec4(c+(noise()-.5)/180.,1);
}
void main(){o=look()*(1.-A.w);}`;

export const BLUR_VERTEX = `#version 300 es
out vec2 q;
void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0,1);}`;

/** With no direction it only notes where something stands between the floor and the lamp. */
export const BLUR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 q;
uniform sampler2D tB;
uniform vec2 K;
out vec4 o;
void main(){
  float s=0.,n=0.;
  if(K.x+K.y==0.){
    for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=step(textureLod(tB,q+(vec2(x,y)-1.5)/512.,0.).r,.9999);
    o=vec4(s/16.);
    return;
  }
  for(int i=-12;i<=12;i++){float w=exp(-float(i*i)/58.);s+=w*texture(tB,q+K*float(i)).r;n+=w;}
  o=vec4(s/n);
}`;

/** A positive size comes a little forward, so that the pieces around do not cut the glow. */
export const GLOW_VERTEX = `#version 300 es
precision highp float;
layout(location=2) in vec4 i0;
layout(location=3) in vec4 i1;
uniform mat4 M;
uniform vec2 K;
uniform vec3 E;
out vec2 q;
flat out vec4 c;
void main(){
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  c=i1;
  vec4 p=M*vec4(i0.xyz,1),f=M*vec4(i0.xyz+normalize(E-i0.xyz)*max(i0.w,0.)*.7,1);
  p.xy+=q*abs(i0.w)*K;
  gl_Position=vec4(p.xy,f.z/f.w*p.w,p.w);
}`;

export const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 q;
flat in vec4 c;
out vec4 o;
void main(){float d=max(1.-length(q),0.),l=c.a*(d*d*.55+pow(d,7.)*.9);o=vec4(c.rgb*l,l*.55);}`;
