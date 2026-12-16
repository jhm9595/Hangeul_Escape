/* Where the game begins: a sun, a plain with a human on it, and a mountain. Nothing more to see.
   The sun is turned, clockwise only, round the human. In four places something in the mountain
   opens, and is heard, faintly; stop the sun there and the rock clears into the face it was.
   The landscape was made and lit in Blender (art/): one grey picture for each place of the sun,
   mixed here, and the part with the faces four times over: asleep, stirring, open, awake.

   The four places are the dot's, round the human and the earth's line: above, right, below, left.
   Shares the page's globals (intro.html). */

// 3..6: above, right, below, left, as angles clockwise from the top; f: where its face is in the picture
const PLACES = [{ i: 3, at: 0, f: [1132, 322] }, { i: 4, at: 90, f: [1286, 500] }, { i: 5, at: 180, f: [772, 566] }, { i: 6, at: 270, f: [912, 404] }];
const HEAR = 17, STOP = 6.5, SWELL = 3.2; // degrees within which it is heard, and may wake; seconds of swelling
const PIC = { w: 2048, h: 1200, hz: 760, top: 130, rx: 640, ry: 190, rw: 784, rh: 510, n: 25, step: 7.5 };
const START = 318;

let S = null; // the state of this scene
function resetMountain() {
  S = {
    angle: START, speed: 0, grip: null, touched: false, idle: 0, age: 0, still: 0,
    stage: [0, 0, 0, 0], swell: [0, 0, 0, 0], woke: [false, false, false, false], wokeAt: [-9, -9, -9, -9],
    heard: -1, vol: 0, done: -1, leave: 0, zoom: 0, on: 0, focus: null, far: 1.15, birds: [], flown: [0, 0, 0, 0],
  };
}

let G = null; // layout: px per picture px (k), the horizon, the sun's path
function layoutMountain() {
  const hz = H * 0.715, k = Math.max(W / PIC.w, Math.min((hz * 0.66) / (PIC.hz - PIC.top), W / 800)), sunR = Math.max(13, U * 0.03);
  G = { hz, k, sunR, rx: Math.min(W * 0.455, 880 * k), up: Math.min(hz - sunR * 1.6, (PIC.hz - PIC.top) * k + U * 0.1), down: (H - hz) * 0.44, kiss: 26 * k };
}
addEventListener("resize", layoutMountain);
const spot = (deg) => { const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return [cx + G.rx * s, G.hz - (c > 0 ? G.up : G.down) * c - G.kiss * s * s]; };

// ------------------------------------------------------------------ the picture
const glCanvas = document.getElementById("gl");
const gl = glCanvas.getContext("webgl2", { antialias: false, alpha: false });
const FRAG = `
precision highp float;
uniform vec2 res, C; uniform float K, time, sunR, elev, span, U;
uniform vec2 sun, moon; uniform vec2 fp[4]; uniform vec4 stage, lift; uniform vec3 look;
uniform sampler2D A0, A1, B0, B1, S0, S1, T0, T1, Asky, Ssky, chroma, depth, key, plate, platec; uniform float T, T2, nf, discs, turn, spin, pole, R, scale;
uniform float fs, fm, vs, vm;
const vec2 PIC=vec2(${PIC.w}.,${PIC.h}.); const float HZ=${PIC.hz}.; const vec4 RG=vec4(${PIC.rx}.,${PIC.ry}.,${PIC.rw}.,${PIC.rh}.);
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float lin(float v){ return v*v*.4; }
// light on the land: the sun's, the moon's and the sky's
vec3 land(vec2 uv){ return vec3(mix(lin(texture2D(A0,uv).r),lin(texture2D(A1,uv).r),fs), mix(lin(texture2D(B0,uv).r),lin(texture2D(B1,uv).r),fm), lin(texture2D(Asky,uv).r)); }
vec3 face(vec2 uv, float n){ vec2 q=vec2(uv.x,(clamp(uv.y,.002,.998)+n)/4.); return vec3(mix(lin(texture2D(S0,q).r),lin(texture2D(S1,q).r),fs), mix(lin(texture2D(T0,q).r),lin(texture2D(T1,q).r),fm), lin(texture2D(Ssky,q).r)); }
vec3 skyAt(vec2 p, float day, float dusk){
  float y=clamp(p.y/(C.y/U),0.,1.);
  vec3 d=mix(vec3(.50,.66,.80),vec3(.075,.21,.46),pow(y,.62));
  vec3 n=mix(vec3(.020,.030,.065),vec3(.003,.005,.018),pow(y,.6));
  vec3 c=mix(n,d,day);
  float side=exp(-pow((p.x-sun.x)/span*1.2,2.));
  vec3 k=mix(vec3(1.0,.36,.10),vec3(.16,.11,.24),pow(y,.45));
  return mix(c,k*(.35+.75*side),dusk*(.45+.45*side)*smoothstep(-.35,.05,elev));
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), p=vec2(px.x-C.x,C.y-px.y)/U;
  vec2 im=vec2((px.x-C.x)/K+PIC.x*.5, (px.y-C.y)/K+HZ);
  float day=smoothstep(-.10,.35,elev)*(1.-nf), dusk=(1.-nf)*exp(-pow((elev-.03)/.20,2.));
  vec3 sunC=mix(vec3(1.,.34,.10),vec3(1.,.93,.80),smoothstep(.0,.42,elev))*3.1*vs, moonC=vec3(.42,.55,.85)*.30*vm;
  sunC=mix(sunC,vec3(.20,.26,.42),nf);
  vec3 amb=mix(vec3(.028,.042,.085),vec3(.50,.62,.80),day)+dusk*vec3(.16,.07,.05);
  float vs_=.35+.65*smoothstep(0.,.3,elev);
  vec3 sk=skyAt(vec2(p.x,max(p.y,0.)),day,dusk);
  float ds=length(p-sun), dm=length(p-moon);
  // the sky: stars, clouds, sun and moon
  vec3 col=sk;
  if(p.y>-.1){
    float cell=U*.026; vec2 sc=floor((px-C)/cell), sf=fract((px-C)/cell); float sh=hash(sc+.37), sb=hash(sc*1.7+9.1);
    vec2 so=vec2(hash(sc+3.3),hash(sc+7.7))*.8+.1; float sr=length((sf-so)*cell);
    float st=step(.42,sh)*smoothstep(1.5,.2,sr)*pow(sb,2.5)*(1.-smoothstep(0.,.25,turn+pole*.3))*(1.-day)*(1.-dusk*.8)*smoothstep(-.02,.2,p.y);
    col+=st*(1.1)*(.75+.25*sin(time*1.7+sh*40.));
    vec2 cp=vec2(p.x*.9+time*.004, p.y*2.6)/(.32+p.y*.55);
    float cl=fbm(cp*1.5+fbm(cp*2.1)*.6); cl=smoothstep(.52,.86,cl)*smoothstep(.02,.22,p.y)*(1.-smoothstep(0.,.8,pole));
    float lit=.45+.55*smoothstep(1.4,0.,ds);
    vec3 cc=amb*.75+sunC*.16*lit+moonC*.5*smoothstep(1.2,0.,dm);
    col=mix(col,cc,cl*.62);
    col+=discs*sunC*(.10*exp(-ds*2.6)+.35*exp(-ds*ds/(sunR*sunR*7.)))*(1.-.5*cl);
    col+=discs*sunC*3.*smoothstep(sunR,sunR*.90,ds)*(1.-.6*cl);
    col+=discs*moonC*(.35*exp(-dm*4.))*(1.-.5*cl);
    vec2 mq=(p-moon)/sunR; float mo=smoothstep(.86,.80,length(mq));
    col=mix(col,vec3(.62,.66,.76)*(.95-.5*fbm(mq*2.4+5.))*vm,mo*vm*discs*(1.-.5*cl));
  }
  col*=mix(1.,.30,nf*smoothstep(.02,-.10,p.y)*(1.-pole));
  vec2 pq=p-vec2(0.,sun.y);
  if(pole>0.){ // the still star, and the others going round it
    float px1=1.6/(U*scale); vec3 tr=vec3(0.);
    vec2 q=pq/scale; float r=length(q), an=atan(q.y,q.x);
    for(int i=0;i<4;i++){
      float fi=float(i), w=.0125+.0085*fi, id=floor(r/w), h=hash(vec2(id,fi*7.+1.)), h2=hash(vec2(id+31.,fi+2.));
      float len=mix(.0035/max(r,.02),.28+.95*h2,turn), dd=mod(an-h*6.2832-spin-fi*.7,6.2832);
      float ln=smoothstep(px1*1.1,px1*.25,abs(fract(r/w)-.5)*w)*smoothstep(len,len*.75,dd)*step(h2,.80);
      tr+=ln*(.06+.62*pow(hash(vec2(id+5.,fi)),2.2))*mix(vec3(.75,.85,1.),vec3(1.,.94,.84),h);
    }
    col=mix(col,vec3(.004,.008,.022)+vec3(.010,.022,.058)*exp(-length(pq)/max(scale,.02)*.55),pole*.92);
    col+=tr*pole*.8;
    float rp=length(pq); col+=vec3(.9,.95,1.)*pole*(exp(-rp*rp/(.000010))*2.+.16*exp(-abs(pq.x)*260.)*exp(-abs(pq.y)*28.)+.16*exp(-abs(pq.y)*260.)*exp(-abs(pq.x)*28.));
  }
  float iy=im.y<PIC.y-1.?im.y:2.*(PIC.y-1.)-im.y; vec2 uv=vec2(im.x,iy)/PIC;   // the ground goes on below the picture
  float below=max(0.,im.y-PIC.y*.86)/(PIC.y*.5);
  vec2 da=texture2D(depth,uv).rg;
  if(T>0.){ float oa=clamp((im.y-90.)/1110.,0.,1.); da.g*=1.-smoothstep(-.012,.012,T-(oa*.58+noise(im*.045)*.13)); }
  if(da.g>.004 && im.y>0.){
    vec3 l=land(uv);
    float glow=0., kl=0.;
    vec2 r=(im-RG.xy)/RG.zw;
    if(r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.){
      vec2 ed=min(r,1.-r); l=mix(l,face(r,0.),smoothstep(0.,.03,min(ed.x,ed.y)));
      for(int i=0;i<4;i++){
        float st=i==0?stage.x:i==1?stage.y:i==2?stage.z:stage.w; if(st<=.001) continue;
        vec2 f=i==0?fp[0]:i==1?fp[1]:i==2?fp[2]:fp[3];
        float di=length((im-f)*vec2(1.,.95))/126.; if(di>1.) continue;
        float w=smoothstep(1.,.78,di);
        float gr=noise(im*.085)*.6+noise(im*.31)*.4;             // it comes away grain by grain
        vec3 x=face(r,0.);
        float b=smoothstep(0.,1.,st), c=smoothstep(0.,1.,st-1.);
        x=mix(x,face(r,1.),b);
        x=mix(x,face(r,2.),c);
        if(st>2.) x=mix(x,face(r,3.),smoothstep(-.12,.12,(st-2.)*1.5-(gr*.75+di*.5)));
        l=mix(l,x,w);
        float lf=(i==0?lift.x:i==1?lift.y:i==2?lift.z:lift.w)*smoothstep(.92,.05,di)*smoothstep(.98,.5,di); kl+=lf*lin(texture2D(key,vec2(r.x,(clamp(r.y,.002,.998)+3.)/4.)).r);
        glow=max(glow,(i==0?lift.x:i==1?lift.y:i==2?lift.z:lift.w)*w*smoothstep(.85,.15,di));
      }
    }
    vec3 ch=texture2D(chroma,uv).rgb/.4;
    if(T2>0.){ // the human goes, and there is only the knoll
      vec2 pr=(im-vec2(944.,640.))/vec2(160.,200.);
      if(pr.x>0.&&pr.x<1.&&pr.y>0.&&pr.y<1.){
        vec4 pc=texture2D(platec,pr); vec2 ed=min(pr,1.-pr); float ee=smoothstep(0.,.08,min(ed.x,ed.y));
        float a1=clamp((im.y-672.)/112.,0.,1.), gone=smoothstep(-.02,.02,T2-(noise(im*.14)*.30+(1.-a1)*.22));
        float m=ee*mix(smoothstep(.0,.6,T2)*(1.-smoothstep(.02,.4,pc.a)),gone,smoothstep(.02,.4,pc.a));
        l.x=mix(l.x,lin(texture2D(plate,vec2(pr.x,pr.y*.5)).r),m); l.z=mix(l.z,lin(texture2D(plate,vec2(pr.x,.5+pr.y*.5)).r),m); ch=mix(ch,pc.rgb/.4,m*smoothstep(.02,.4,pc.a));
      }
    }
    ch=mix(vec3(dot(ch,vec3(.33))),ch,1.05);
    vec3 c=ch*(sunC*l.x+moonC*l.y+amb*l.z*(1.+.35*glow)+vec3(1.,.72,.42)*glow*l.z*(.24+.30*(1.-day)));
    // awake, it is lit as if from within the hour it was found in
    c+=ch*vec3(1.,.74,.46)*kl*mix(1.35,.5,day);
    float dist=da.r*da.r*6000.;
    float hz=1.-exp(-max(0.,dist-120.)*.00034);
    vec3 air=mix(sk,vec3(dot(sk,vec3(.33))),.15)*.9+sunC*.05*exp(-ds*2.2);
    c=mix(c,air,hz*(.75-.25*glow));
    c*=mix(1.,.16,smoothstep(0.,1.,below));
    // under the earth, the sun is only a warmth
    if(sun.y<0.){ float un=smoothstep(.0,-.2,elev); c+=vec3(1.,.42,.12)*un*(.11*exp(-ds*ds/(sunR*sunR*3.))+.035*exp(-ds*4.5)+.06*smoothstep(.004,0.,abs(ds-sunR))); }
    // where the mountain stands before them, sun and moon are still felt through it
    if(sun.y>=0.) c+=discs*sunC*vs_*(.10*exp(-ds*ds/(sunR*sunR*2.6))+.10*smoothstep(sunR,sunR*.82,ds)+.05*smoothstep(.0035,0.,abs(ds-sunR)));
    if(moon.y>=0.) c+=moonC*vm*(.35*smoothstep(sunR*.86,sunR*.7,dm)+.2*exp(-dm*dm/(sunR*sunR*3.)));
    col=mix(col,c,da.g);
  }
  col=aces(col*mix(1.75,1.02,day));
  col=pow(col,vec3(1./2.2));
  float away_=smoothstep(.16,.62,length(px-look.xy)/res.y); col*=1.-.30*look.z*away_;
  vec2 v=px/res-.5; col*=1.-.34*dot(v,v);
  if(R<90.){ // the sky shows its edge, and gathers
    float rr=length(pq); col=mix(col,vec3(.031,.043,.071),smoothstep(-1.2/U,1.2/U,rr-R));
    float edge=1.-smoothstep(.20,.62,R); col+=vec3(.74,.83,1.)*edge*(.75*exp(-pow((rr-R)*U/1.6,2.))+.22*exp(-abs(rr-R)*U/12.));
    col=mix(col,vec3(.74,.83,1.),edge*smoothstep(.075,.02,R)*smoothstep(1.,-1.,(rr-R)*U));
  }
  gl_FragColor=vec4(col+(hash(px+time)-.5)/200.,1.);
}`;
const NAMES = ["A0", "A1", "B0", "B1", "S0", "S1", "T0", "T1", "Asky", "Ssky", "chroma", "depth", "key", "plate", "platec"];
let glx = null, glx_p = null, glx_b = null, glx_a = 0, tex = null, loaded = 0;
const extra = ["plate", "plate_c"];
const files = [...Array(PIC.n).keys()].flatMap((i) => { const n = String(i).padStart(2, "0"); return ["a" + n, "s" + n]; }).concat("asky", "ssky", "chroma", "depth", extra);
function glStart() {
  if (!gl) return;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return; }
  gl.useProgram(p); glx_p = p; grains = null;
  gl.bindBuffer(gl.ARRAY_BUFFER, (glx_b = gl.createBuffer()));
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, "a"); glx_a = a; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const cache = {};
  glx = (name) => (cache[name] ??= gl.getUniformLocation(p, name));
  NAMES.forEach((n, i) => gl.uniform1i(glx(n), i));
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  tex = {}; loaded = 0;
  for (const f of files) {
    const img = new Image();
    img.onload = async () => {
      let pic = img;
      try { // half as fine on a phone: a quarter of the memory
        if (f[0] === "s" && Math.min(screen.width, screen.height) < 600) pic = await createImageBitmap(img, { resizeWidth: img.width >> 1, resizeHeight: img.height >> 1, resizeQuality: "high" });
        else await img.decode();
      } catch { /* drawn when it can be */ }
      if (!glx) return;
      const t = gl.createTexture(), grey = !["chroma", "depth", "plate_c"].includes(f), alpha = f === "plate_c";
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.LUMINANCE : alpha ? gl.RGBA : gl.RGB, grey ? gl.LUMINANCE : alpha ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, pic);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      tex[f] = t; loaded++;
    };
    img.onerror = () => console.error("missing " + f);
    img.src = "land/" + f + ".webp";
  }
}
glCanvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); glx = null; });
glCanvas.addEventListener("webglcontextrestored", glStart);
const landReady = () => glx && loaded === files.length;

let cam = { z: 1, x: 0, y: 0 };
const faceAt = (n) => { const [x, y] = PLACES[n].f; return [cx + (x - PIC.w / 2) * G.k, G.hz + (y - PIC.hz) * G.k]; };
function drawScene() {
  if (!landReady()) return;
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(W * d), h = Math.round(H * d);
  if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h; }
  gl.viewport(0, 0, w, h);
  gl.useProgram(glx_p); gl.bindBuffer(gl.ARRAY_BUFFER, glx_b); gl.enableVertexAttribArray(glx_a); gl.vertexAttribPointer(glx_a, 2, gl.FLOAT, false, 0, 0);
  const z = 1 + S.far * ease(S.zoom), [fx, fy] = S.focus ?? faceAt(S.on), q0 = ease(S.zoom) * 0.82; // nearer, and towards it
  const tx = mix(fx, W / 2, q0), ty = mix(fy, H * 0.46, q0), CX = tx + (cx - fx) * z, CY = ty + (G.hz - fy) * z;
  cam = { z, x: tx - fx * z, y: ty - fy * z };
  const unit = ([x, y]) => [(x - cx) / U, (G.hz - y) / U], e = Math.cos((S.angle * Math.PI) / 180);
  // the two baked places on either side of the sun, and of the moon across from it
  const side = (deg) => { const a = Math.max(-90, Math.min(90, ((deg + 180) % 360 + 360) % 360 - 180)), q = Math.min(PIC.n - 1.001, (a + 90) / PIC.step), i = Math.floor(q); return [i, q - i]; };
  const [si, sf] = side(S.angle), [mi, mf] = side(S.angle + 180), n = (i) => String(i).padStart(2, "0");
  const use = ["a" + n(si), "a" + n(si + 1), "a" + n(mi), "a" + n(mi + 1), "s" + n(si), "s" + n(si + 1), "s" + n(mi), "s" + n(mi + 1), "asky", "ssky", "chroma", "depth", "s05", "plate", "plate_c"];
  use.forEach((f, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tex[f]); });
  gl.uniform2f(glx("res"), w, h); gl.uniform2f(glx("C"), CX * d, CY * d); gl.uniform1f(glx("K"), G.k * d * z); gl.uniform1f(glx("U"), U * d * z);
  gl.uniform3f(glx("look"), tx * d, ty * d, ease(S.zoom));
  gl.uniform1f(glx("time"), calm ? 0 : now % 1000); gl.uniform1f(glx("sunR"), G.sunR / U); gl.uniform1f(glx("elev"), e); gl.uniform1f(glx("span"), G.rx / U);
  gl.uniform2f(glx("sun"), ...unit(spot(S.angle))); gl.uniform2f(glx("moon"), ...unit(spot(S.angle + 180)));
  gl.uniform1f(glx("fs"), sf); gl.uniform1f(glx("fm"), mf); gl.uniform1f(glx("vs"), ease((e + 0.12) / 0.2)); gl.uniform1f(glx("vm"), ease((-e + 0.02) / 0.2));
  gl.uniform2fv(glx("fp[0]"), PLACES.flatMap((p) => p.f)); gl.uniform4f(glx("stage"), ...S.stage);
  gl.uniform4f(glx("lift"), ...S.stage.map((v, q) => (S.woke[q] ? 0.5 + 0.5 * Math.exp(-(now - S.wokeAt[q]) / 2.5) : Math.max(0, v - 2) * 0.8)));
  for (const k of ["T", "T2", "nf", "discs", "turn", "spin", "pole", "R", "scale"]) gl.uniform1f(glx(k), X[k] ?? (k === "scale" ? 1 : 0));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  drawGrains("human", X.T2, { d }); drawGrains("land", X.T, { d });
}

// ------------------------------------------------------------------ time
const away = (a, b) => ((a - b) % 360 + 540) % 360 - 180; // a - b, -180..180
function stepMountain(dt) {
  if (!landReady()) return;
  S.age += dt;
  if (S.done >= 0) return stepDone(dt);
  if (!S.grip) { // let go, it coasts to a stop
    S.speed *= Math.exp(-dt * 7);
    if (S.speed < 0.4) S.speed = 0;
    S.angle = (S.angle + S.speed * dt) % 360;
    S.idle += dt;
  } else if (performance.now() - S.grip.at > 120) S.speed *= Math.exp(-dt * 12);
  S.still = S.speed < 5 ? S.still + dt : 0;
  // a breath of movement, so it is seen that it can move
  if (!S.touched && S.age > 3 && !calm) { const q = (S.age - 3) % 6; S.angle = START + 5 * ease(q / 1.8) * (1 - ease((q - 2.4) / 2)); }
  let best = -1, near = 0;
  PLACES.forEach((p, n) => {
    const d = Math.abs(away(S.angle, p.at)), here = S.touched ? Math.max(0, 1 - d / HEAR) : 0, stopped = S.touched && d < STOP && S.still > 0.25;
    if (stopped && !S.woke[n]) {
      S.swell[n] = Math.min(1, S.swell[n] + dt / SWELL);
      if (S.swell[n] >= 1) { S.woke[n] = true; S.wokeAt[n] = now; score?.play("woke"); }
    } else if (!S.woke[n]) S.swell[n] = Math.max(0, S.swell[n] - dt / 0.9);
    // the rock: closed, then the mouth, then, held, all of it
    const to = S.woke[n] ? 3 : Math.max(2 * ease(here * 1.35) * (S.swell[n] > 0 ? 1 : 0.80 + 0.20 * Math.sin(now * 2.2)), S.swell[n] > 0 ? 2 + S.swell[n] : 0);
    S.stage[n] = mix(S.stage[n], to, 1 - Math.exp(-dt * (S.woke[n] ? 3 : 6)));
    if (here > near) { near = here; best = n; }
    // what lived in the rock flies out of it the first time it opens, so it can be seen with the sound off
    if (S.stage[n] > 0.55 && !S.woke[n] && now - S.flown[n] > 9) { S.flown[n] = now; flush(n); }
  });
  // nearer while one clears and a while after, then back
  const look = best >= 0 && !S.woke[best] && S.swell[best] > 0.12 ? best : S.woke.findIndex((v, n) => v && now - S.wokeAt[n] < 2.8);
  if (look >= 0 && S.zoom < 0.02) S.on = look;
  S.zoom = Math.max(0, Math.min(1, S.zoom + (look >= 0 && look === S.on ? dt / 2.6 : -dt / 1.8)));
  // one voice: faint as the place comes near, swelling when the sun is stopped in it
  const vol = best < 0 ? 0 : Math.max(0.2 * near * near, S.woke[best] ? near : S.swell[best] > 0 ? 0.2 + 0.8 * S.swell[best] : 0);
  S.vol = mix(S.vol, vol, 1 - Math.exp(-dt * 5));
  if (best >= 0) S.heard = best;
  if (S.heard >= 0) {
    if (best < 0 && S.vol < 0.008) { S.heard = -1; score?.hold(-1, 0); } else score?.hold(PLACES[S.heard].i, S.vol);
  }
  if (S.woke.every(Boolean) && now - Math.max(...S.wokeAt) > 3.4) { S.done = now; S.from = S.angle; S.heard = -1; score?.hold(-1, 0); score?.play("unfold"); }
}
// all four awake: the sun climbs to the top over all of them, and the world lets go of its shapes
function stepDone(dt) {
  const s = now - S.done;
  S.angle = (S.from + ((360 - S.from) % 360) * ease(s / 4)) % 360;
  S.stage = S.stage.map((v) => mix(v, 3, 1 - Math.exp(-dt * 3)));
  S.zoom = Math.max(0, S.zoom - dt / 1.8); S.leave = s > 5 ? 1 : 0;
}

// ------------------------------------------------------------------ over the picture: only a hint of the way round
// birds, and a little dust
const MOUTH = [[3, 24], [-3, 34], [16, 16], [10, 29]]; // the mouth, from the face's middle, in picture px
function flush(n) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    S.birds.push({ n, t: -Math.random() * 1.1, a, v: 26 + Math.random() * 30, turn: (Math.random() - 0.5) * 0.9, w: 7 + Math.random() * 4, size: 0.8 + Math.random() * 0.5, p: Math.random() * 6 });
  }
  for (let i = 0; i < 14; i++) S.birds.push({ n, dust: true, t: -Math.random() * 0.7, a: Math.PI / 2 + (Math.random() - 0.5) * 1.2, v: 8 + Math.random() * 12, size: 1 + Math.random() * 2.4 });
  score?.play("flush");
}
function drawBirds(dt) {
  const e = Math.cos((S.angle * Math.PI) / 180), dark = e > -0.05;
  S.birds = S.birds.filter((b) => b.t < (b.dust ? 2.6 : 7));
  for (const b of S.birds) {
    b.t += dt;
    if (b.t < 0) continue;
    const [fx, fy] = faceAt(b.n), m = MOUTH[b.n], k = G.k;
    b.x ??= 0; b.y ??= 0;
    if (!b.dust) b.a += b.turn * dt * Math.exp(-b.t * 0.4);
    b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt + (b.dust ? 14 * b.t * dt : 0);
    const x = (fx + (m[0] + b.x) * k) * cam.z + cam.x, y = (fy + (m[1] + b.y) * k) * cam.z + cam.y;
    if (b.dust) { ctx.globalAlpha = 0.28 * (1 - b.t / 2.6); ctx.fillStyle = dark ? "#d8cbb8" : "#59617a"; ctx.beginPath(); ctx.arc(x, y, b.size * k * cam.z * (1 + b.t), 0, 7); ctx.fill(); continue; }
    const s = Math.max(1.6, 4.2 * b.size * k) * cam.z, f = Math.sin(b.t * b.w * 2 + b.p) * 0.9;
    ctx.globalAlpha = Math.min(1, b.t * 3) * Math.min(1, (7 - b.t) / 2); ctx.strokeStyle = dark ? "#17141a" : "#aeb9d6"; ctx.lineWidth = Math.max(1, s * 0.24); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - s, y - s * f); ctx.quadraticCurveTo(x - s * 0.35, y - s * 0.12, x, y + s * 0.1); ctx.quadraticCurveTo(x + s * 0.35, y - s * 0.12, x + s, y - s * f); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawMountain() {
  if (!landReady()) { // until it is here, a point of light
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const b = calm ? 0.8 : 0.6 + 0.4 * Math.sin(now * 2.4);
    disc(cx, H * 0.4, 2.4, "#ffffff", b);
    ctx.globalAlpha = 0.5; ctx.strokeStyle = SKY; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, H * 0.4, 16, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI * loaded) / files.length); ctx.stroke(); ctx.globalAlpha = 1;
    return;
  }
  drawScene();
  drawBirds(frameDt);
  const hint = !S.touched ? ease((S.age - 2.5) / 1.5) : S.idle > 25 && S.done < 0 ? 0.5 : 0;
  if (hint > 0) for (let q = 1; q <= 8; q++) {
    const [x, y] = spot(S.angle + 5 + q * 3.4), f = calm ? 0.6 : 0.5 + 0.5 * Math.sin(now * 3 - q * 0.7);
    ctx.globalAlpha = hint * f * (1 - q / 9) * 0.55; ctx.fillStyle = "#fff6e0"; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ hands: the sun goes round clockwise, never back
const bearing = (x, y) => { const dx = (x - cx) / G.rx, dy = (G.hz - y) / (y < G.hz ? G.up : G.down); return (Math.atan2(dx, dy) * 180) / Math.PI; };
function mountainDown(e) {
  if (S.done >= 0 || !landReady()) return;
  S.grip = { a: bearing(e.clientX, e.clientY), at: performance.now() };
  canvas.setPointerCapture?.(e.pointerId);
}
function mountainMove(e) {
  if (!S.grip) return;
  const b = bearing(e.clientX, e.clientY), d = away(b, S.grip.a), ms = Math.max(1, performance.now() - S.grip.at);
  S.grip = { a: b, at: performance.now() };
  if (Math.hypot((e.clientX - cx) / G.rx, (e.clientY - G.hz) / G.up) < 0.12) return; // too near the middle to mean anything
  if (d > 0) { turnSun(d); S.speed = mix(S.speed, Math.min(400, (d / ms) * 1000), 0.5); } else S.speed *= 0.5;
}
function turnSun(d) {
  // near a place not yet found it goes a little heavier, for those who notice
  const close = Math.min(99, ...PLACES.filter((_, n) => !S.woke[n]).map((p) => Math.abs(away(S.angle, p.at))));
  if (!S.touched) { S.touched = true; score?.play("wander"); }
  S.idle = 0; S.angle = (S.angle + d * mix(0.5, 1, clamp(close / 9))) % 360;
}
function mountainUp() { if (S.grip && performance.now() - S.grip.at > 90) S.speed = 0; S.grip = null; }
function mountainKey(e) { // without a pointer: right or down turns the sun
  if (S.done >= 0 || !["ArrowRight", "ArrowDown", " "].includes(e.key)) return false;
  wake(); turnSun(e.shiftKey ? 6 : 2); S.speed = 6; return true;
}

resetMountain(); layoutMountain(); glStart();
