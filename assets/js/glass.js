/*! Liquid Glass UI engine (https://github.com/bilalgursen/liquid-glass), bundled by tools/glass/build.sh.
MIT License

Copyright (c) 2026 Bilal Abdullah Gürşen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(()=>{function Fe(n,e,{omega:i,zeta:d},l){let b=n.x-e;if(d>.9995){let y=n.v+i*b,w=Math.exp(-i*l);n.x=e+(b+y*l)*w,n.v=(n.v-i*y*l)*w}else{let y=i*Math.sqrt(1-d*d),w=(n.v+d*i*b)/y,c=Math.exp(-d*i*l),m=Math.cos(y*l),T=Math.sin(y*l),k=(b*m+w*T)*c;n.x=e+k,n.v=c*y*(w*m-b*T)-d*i*k}let S=Math.max(1,Math.abs(e)),f=Math.abs(n.x-e)<5e-4*S&&Math.abs(n.v)<.005*S;return f&&(n.x=e,n.v=0),!f}var _t={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},te={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},Tn={..._t,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},_o={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},ro={..._t,stack:3.5,hold:.5},Ma={...Tn,stack:ro.stack,hold:ro.hold},Ae={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Ht={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},be={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},ot={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Ho(n){return ot.on?Math.min(Math.max(ot.reach*n,ot.reachMin),Math.max(ot.reachMin,ot.reachMax)):0}var En=new WeakSet;function so(n,e,i=.55){return e>0?Math.sign(n)*e*(1-1/(Math.abs(n)*i/e+1)):0}var de=(n,e,i)=>n+(e-n)*i,U=(n,e=0,i=1)=>Math.max(e,Math.min(i,n)),an=(n,e,i)=>{let d=U((i-n)/(e-n));return d*d*(3-2*d)};var Vo=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function sn(n){for(let e=n;e;e=e.parentElement){let i=getComputedStyle(e).backgroundColor;if(Vo(i))return i}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var $o=120,io=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Yo=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,qo=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,jo=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xD7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xD7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + \u03A3 r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  // (uRoom: what the canvas keeps at its sides and top for the glass alone. The shadow ends before it.)
  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function Ko(){let n=document.createElement("canvas"),e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e)return null;let i=(t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),r):null},d=i(e.VERTEX_SHADER,Yo),l=i(e.FRAGMENT_SHADER,jo),b=e.createProgram();if(!d||!l||!b)return null;if(e.attachShader(b,d),e.attachShader(b,l),e.linkProgram(b),!e.getProgramParameter(b,e.LINK_STATUS)){for(let t of[d,l])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(b),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let S=e.getAttribLocation(b,"a");e.enableVertexAttribArray(S),e.vertexAttribPointer(S,2,e.FLOAT,!1,0,0);let f=()=>{let t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},y=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},w=t=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),y(t),t&&e.generateMipmap(e.TEXTURE_2D),o},c=f(),m=(t,o,r,s)=>t.tex&&t.w===o&&t.h===r?(e.bindTexture(e.TEXTURE_2D,t.tex),!1):(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),y(s),e.texStorage2D(e.TEXTURE_2D,s?Math.floor(Math.log2(Math.max(o,r)))+1:1,e.RGBA8,o,r),t.w=o,t.h=r,!0),T=(t,o,r,s)=>{let g=o.width,u=o.height;if(m(t,g,u,r)&&(s=null),s&&c.ctx){let a=Math.min(g,Math.max(c.canvas.width,s.w)),R=Math.min(u,Math.max(c.canvas.height,s.h));(c.canvas.width!==a||c.canvas.height!==R)&&(c.canvas.width=a,c.canvas.height=R),s={x:Math.min(s.x,g-a),y:Math.min(s.y,u-R),w:a,h:R};let C=c.ctx;C.globalCompositeOperation="copy",C.imageSmoothingEnabled=!1,C.drawImage(o,s.x,s.y,s.w,s.h,0,0,s.w,s.h),e.texSubImage2D(e.TEXTURE_2D,0,s.x,u-s.y-s.h,e.RGBA,e.UNSIGNED_BYTE,c.canvas)}else s=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,o);return r&&e.generateMipmap(e.TEXTURE_2D),s??null},k=f(),B=f();if(!k.ctx||!B.ctx)return null;let D=12,H=new Map,j=0,W=(t,o)=>{let r=f();return r.canvas.width=t,r.canvas.height=o,r},v=(t,o,r,s)=>{let g=`${t}x${o}|${r}x${s}`,u=H.get(g);if(!u){if(H.size>=D){let a="",R=1/0;for(let[F,X]of H)X.used<R&&([a,R]=[F,X.used]);let C=H.get(a);for(let F of C?[C.back,C.front]:[])F&&(F.canvas.width=F.canvas.height=0);H.delete(a)}H.set(g,u={back:W(t,o),front:null,used:0})}return r&&!u.front&&(u.front=W(r,s)),u.used=++j,u},p={most:2},P=(t,o)=>{let r=t.refraction;if(!r||t.blob?.material||U(r.blurMix??1)<1)return 0;let s=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,t.tune?.frostEdge??1))*o;return s>0?U(Math.floor(Math.log2(s*.8)-.5),0,p.most):0},L=new Map,ne=f();if(!ne.ctx)return null;let Q=[],ee=new Map,ue=.5,ae=new Set,q=.25,re=2,se=document.createElement("canvas"),K=se.getContext("2d",{willReadFrequently:!0}),V=t=>{if(!K)return null;let o=Math.max(1,Math.round(t.width*q)),r=Math.max(1,Math.round(t.height*q));return(se.width<o||se.height<r)&&(se.width=Math.max(se.width,o),se.height=Math.max(se.height,r)),K.globalCompositeOperation="copy",K.imageSmoothingQuality="high",K.drawImage(t,0,0,t.width,t.height,0,0,o,r),K.getImageData(0,0,o,r).data},ye=(t,o)=>{if(t.length!==o.length)return!0;for(let r=0;r<t.length;r++)if(Math.abs(t[r]-o[r])>re)return!0;return!1},ie,oe=()=>{if(ie!==void 0)return ie;ie=null;let t=i(e.FRAGMENT_SHADER,qo),o=e.createProgram(),r=e.createFramebuffer();return!t||!o||!r||(e.attachShader(o,d),e.attachShader(o,t),e.bindAttribLocation(o,S,"a"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))?null:(e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uWas"),4),e.uniform1i(e.getUniformLocation(o,"uNext"),5),e.useProgram(b),ie={program:o,at:e.getUniformLocation(o,"uMix"),fbo:r,sure:!1})},le=t=>{[t.pic,t.next]=[t.next,t.pic],t.since=0},Pe=(t,o,r,s)=>{let g=oe();if(!g)return le(t);if(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,t.was.tex),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.next.tex),e.activeTexture(e.TEXTURE2),m(t.pic,t.w,t.h,!0),e.bindFramebuffer(e.FRAMEBUFFER,g.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.pic.tex,0),!g.sure&&(g.sure=!0,e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE))return e.bindFramebuffer(e.FRAMEBUFFER,null),ie=null,le(t);e.viewport(0,0,t.w,t.h),e.useProgram(g.program),e.uniform4f(g.at,t.dx,t.dy,o,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(b),e.viewport(0,0,r,s),e.generateMipmap(e.TEXTURE_2D)},Xe=400,He=2e3,Oe=!1,Ve=!1,et={back:w(!0),front:w(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,et.front),e.activeTexture(e.TEXTURE0);let Rt=120,Ie={reach:48,after:600};e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(b,"uBack"),0),e.uniform1i(e.getUniformLocation(b,"uFront"),1),e.uniform1i(e.getUniformLocation(b,"uAround"),2);let pt={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(b,"uFrostPic"),3);let ht=e.getUniformLocation(b,"uFrostPass"),bt=0,he={tex:null,fbo:null,w:0,h:0,broken:!1},wt=(t,o)=>{if(he.broken)return!1;if(he.tex&&he.w>=t&&he.h>=o)return!0;let r=Math.max(he.w,t),s=Math.max(he.h,o);return he.tex&&e.deleteTexture(he.tex),he.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,he.tex),y(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,r,s),he.fbo??=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,he.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,he.tex,0),he.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),he.w=r,he.h=s,!he.broken},xt=new Map,Yt=t=>(xt.has(t)||xt.set(t,e.getUniformLocation(b,t)),xt.get(t)??null),$e=[],rt=[],ft=[],E=(t,o,r,s,g)=>{rt.push(t),ft.push(r===void 0?1:s===void 0?2:g===void 0?3:4),$e.push(o,r??0,s??0,g??0)},vt=new Map,fn=()=>{for(let t=0;t<rt.length;t++){let o=t*4,r=$e[o],s=$e[o+1],g=$e[o+2],u=$e[o+3],a=vt.get(rt[t]);if(a&&a[0]===r&&a[1]===s&&a[2]===g&&a[3]===u)continue;a?[a[0],a[1],a[2],a[3]]=[r,s,g,u]:vt.set(rt[t],a=[r,s,g,u]);let R=Yt(rt[t]);ft[t]===1?e.uniform1f(R,r):ft[t]===2?e.uniform2f(R,r,s):ft[t]===3?e.uniform3f(R,r,s,g):e.uniform4f(R,r,s,g,u)}},qt=new WeakMap,Ye=new Set,mn=window.matchMedia("(prefers-reduced-motion: reduce)"),Gt=!1,M=document.createElement("canvas");M.width=M.height=1;let N=M.getContext("2d",{willReadFrequently:!0}),O=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,z=new Map,_=t=>{if(!N)return[1,1,1,1];let o=O.test(t)&&!/currentcolor/i.test(t),r=o?z.get(t):void 0;if(r)return[r[0],r[1],r[2],r[3]];let s=document.createElement("span");s.style.color=t,document.body.appendChild(s);let g=getComputedStyle(s).color;s.remove(),N.clearRect(0,0,1,1),N.fillStyle=g,N.fillRect(0,0,1,1);let[u,a,R,C]=N.getImageData(0,0,1,1).data;return o&&(z.size>400&&z.clear(),z.set(t,[u/255,a/255,R/255,C/255])),[u/255,a/255,R/255,C/255]},$={x:0,y:0,active:!1,moved:!1,mix:0},I={x:0,y:0,over:null,id:-1},fe=new Map,De=!1,we=t=>t.canvas.parentElement,ze=t=>!!t.blob&&Math.abs(I.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(I.y-(t.sy+t.blob.y))<=t.blob.hy,mt=(t,o)=>{if((Math.abs(I.x-o.sx)>o.hx||Math.abs(I.y-o.sy)>o.hy)&&!ze(o))return!1;if(o.free)return!0;let r=we(t);return!!r&&I.over instanceof Node&&r.contains(I.over)&&!r.matches(':disabled, [data-disabled], [aria-disabled="true"]')},kt=t=>{let o=we(t);for(let[r,s]of fe){let g=we(r);if(r!==t&&!s.free&&r.visible&&o&&g&&g!==o&&o.contains(g)&&mt(r,s))return!1}return!0},yt=(t,o,r)=>{let s=fe.get(t);if(!s)return!1;let g=s.press||s.key,u=Ae.on&&g?Ae.press:0;if(r){let a=s.glow.x!==u;return s.glow.x=u,s.glow.v=0,a}return Fe(s.glow,u,g?{omega:2*Math.PI/Math.max(Ae.rise,.01),zeta:U(1-Ae.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ae.fade,.01),zeta:1},o)},st=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",Le=new Map,qe=(t,o=!1)=>{if(o)return{...qe(t),..._o};if(t<=0)return _t;if(t>=1)return Tn;let r={..._t};for(let s of Object.keys(r))r[s]=de(_t[s],Tn[s],t);return r},We=(t,o,r,s,g,u=!1,a=!1)=>{let R=we(t);if(!R)return null;let C=Le.get(t);C||Le.set(t,C={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let F=R.getBoundingClientRect();C.glow.x<.08&&(C.spread.x=C.spread.v=0),C.x=o===void 0?0:U(o-(F.left+F.width/2),-F.width/2,F.width/2),C.y=r===void 0?0:U(r-(F.top+F.height/2),-F.height/2,F.height/2),C.choice=!!s,C.halo=u,C.brief=a,C.height=(s??g??R).offsetHeight,C.small=s?0:1-an(2,2.4,(g??R).offsetWidth/Math.max(C.height,1));let X=qe(C.small,C.brief);return C.level=Math.min(Math.max(C.glow.x,0)+(s?X.select:1),X.stack),C.hold=X.hold,pe(),C},Mt=(t,o,r)=>{let s=Le.get(t);if(!s)return!1;if(r){let F=s.glow.x!==0;return s.glow.x=s.glow.v=s.spread.x=s.spread.v=s.hold=0,F}let g=s.by!==-1||s.key||s.hold>0,u=s.hold>0;s.hold=Math.max(0,s.hold-o);let a=qe(s.small,s.brief),R=Fe(s.glow,g?s.level:0,{omega:g?a.riseSpeed:a.fadeSpeed,zeta:1},o),C=Fe(s.spread,g||s.glow.x>.004?1:0,{omega:a.spreadSpeed,zeta:1},o);return u||R||C&&s.glow.x>.004},Fn=t=>{let o=Le.get(t);if(!o||o.glow.x<=.004)return;let r=qe(o.small,o.brief),s=Math.max(.5,t.grow??1),g=U(o.spread.x),u=o.choice?r.selectReach+r.selectSpread*g:r.reach+r.spread*g;return{x:o.x/s,y:o.y/s,r:o.height*u,amount:Math.max(0,o.glow.x)*r.amount,blob:1,halo:o.halo?{around:"body",amount:r.halo}:void 0}},tt=new Map,Pn=t=>{let o=tt.get(t);return o||tt.set(t,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},Dn=(t,o)=>{let r=t.getBoundingClientRect();return{x:r.left+r.width/2-o.x.x,y:r.top+r.height/2-o.y.x}},Nn=(t,o)=>{o.by=null,t.held=!1},Ao=(t,o,r)=>{let s=tt.get(t);if(!s&&t.grow===void 0)return!1;let g=we(t);if(!g)return!1;let u=s??Pn(t);u.by&&(t.pull!==!0||!be.on)&&Nn(t,u);let a=1,R=1,C=!1;if(r)u.x.x=u.x.v=u.y.x=u.y.v=u.driftX=u.driftY=0;else if(u.by||u.x.x!==0||u.y.x!==0||u.x.v!==0||u.y.v!==0||u.driftX!==0||u.driftY!==0){let Me=Math.max(g.offsetWidth,1),ce=Math.max(g.offsetHeight,1),Ee=Math.max(Me,ce),Te=Ee<=be.smallUntil,Re=0,xe=0,Z=u.by;if(Z){let Se=Dn(g,u),Lt=Te?Z.nowX-Z.x-(Se.x-Z.cx):Z.nowX-U(Z.nowX,Se.x-Me/2,Se.x+Me/2),Bt=Te?Z.nowY-Z.y-(Se.y-Z.cy):Z.nowY-U(Z.nowY,Se.y-ce/2,Se.y+ce/2),Xt=Te?be.smallReach+be.smallReachPerPx*Ee:Math.min(be.reachMax,be.reach+be.reachPerPx*Ee);Re=so(Lt,Xt,be.resistance),xe=so(Bt,Xt,be.resistance),o>0&&(u.driftX+=((Se.x-Z.lastX)/o-u.driftX)*Math.min(1,o*be.driftIn),u.driftY+=((Se.y-Z.lastY)/o-u.driftY)*Math.min(1,o*be.driftIn)),Z.lastX=Se.x,Z.lastY=Se.y}else u.driftX=Math.abs(u.driftX)<1?0:u.driftX*Math.exp(-o*be.driftOut),u.driftY=Math.abs(u.driftY)<1?0:u.driftY*Math.exp(-o*be.driftOut);let Je=Z?{omega:2*Math.PI/(be.follow+be.followPerPx*Z.size),zeta:1}:{omega:2*Math.PI/be.release,zeta:1-be.releaseBounce},St=Fe(u.x,Re,Je,o),zt=Fe(u.y,xe,Je,o),nn=Te?be.smallStretchMax:be.stretchMax,Ne=(Se,Lt,Bt)=>Math.min(nn,be.stretch*Math.abs(Se.x)/Lt+be.stretchPerSpeed*Math.abs(Se.v)+be.stretchPerDrift*Math.abs(Bt)),it=Ne(u.x,Me,u.driftX),Ut=Ne(u.y,ce,u.driftY);a=(1+it)/Math.sqrt(1+Ut),R=(1+Ut)/Math.sqrt(1+it),C=!!Z||St||zt||u.driftX!==0||u.driftY!==0}let F=Math.abs(u.x.x)>.01||Math.abs(u.y.x)>.01,X=`${u.x.x.toFixed(3)}px`,Y=`${u.y.x.toFixed(3)}px`,h=F?u.own?`calc(${u.own[0]} + ${X}) calc(${u.own[1]??"0px"} + ${Y})`:`${X} ${Y}`:"",G=t.grow??1,J=Math.abs(a-1)<1e-4&&Math.abs(R-1)<1e-4,A=J?G===1?"":G.toFixed(4):`${(G*a).toFixed(5)} ${(G*R).toFixed(5)}`;(h!==u.moved||A!==u.scaled)&&(C=!0),h!==u.moved&&(g.style.translate=u.moved=h),A!==u.scaled&&(g.style.scale=u.scaled=A);let me=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return me.x=F?u.x.x:0,me.y=F?u.y.x:0,me.sx=J?1:a,me.sy=J?1:R,C},Gn=t=>{let o=$.x-t.screenX,r=$.y-t.screenY,s=Math.hypot(o,r),g=t.cursorLight?$.mix:0;return{aim:g>0&&s>.5?Math.round(Math.atan2(r,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:g}},On=(t,o)=>{let r=Ae.on&&o.pointerLight!==!1?U(t.glow.x):0;if(r<=0)return null;let s=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],g=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(o.hx,o.hy),u=U(Ae.size*2*g,Ae.sizeMin,Math.max(Ae.sizeMin,Ae.sizeMax));return[t.x,t.y,u,r*U(de(Ae.strengthDark,Ae.strength,an(.25,.6,s)))]},jt=4,In=Array.from({length:jt},(t,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(r=>`${r}[${o}]`)),Fo=Array.from({length:jt},(t,o)=>`uNearPair[${o}]`),Ct=In[0].length*4+2,gn=t=>t.refraction?t.strength*Math.max(0,t.tune?.mirror??1)*U((1-t.refraction.frost)/.4):0,Po=t=>{let o=t.reflection?U(t.reflection.height*te.reach,te.reachMin,Math.max(te.reachMin,te.reachMax)):0;return{deep:Math.max(.01,te.depth)*Math.max(1,Math.min(t.hx,t.hy,o||1/0)),reach:gn(t)>0&&t.reflection?o:0,soft:Math.max(0,te.soft)*o}},Ke=new Map,pn=new Set,Kt=!1,Do=(t,o)=>{let r=we(t);if(!r||!o||o.width<2||o.height<2)return null;let s=o.scale&&o.scale>0?o.scale:1,g=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),u=o.refraction?(o.band??0)*o.unit:0;return{v:t,m:o,host:r,g:s,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*s,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*s,hy:Math.max(o.hy,.5*o.unit)*s,r:g*s,fr:Math.min(Math.max(g,u),Math.max(0,Math.min(o.hx,o.hy)-.5))*s,rest:$o*o.unit*s,du:o.unit*s}},zn=t=>Number.parseInt(getComputedStyle(t).zIndex)||0,No=(t,o,r,s,g)=>{let u=1/t.du,a=o.m,R=a.refraction,C=a.border?Math.max(0,a.borderWidth??1):0,F=a.border??a.color;g.push((o.x-t.sx)*u,(o.y-t.sy)*u,o.hx*u,o.hy*u),g.push(o.r*u,o.fr*u,Math.max(r*u,.001),Math.max(a.bevel,2)*o.du*u),g.push(a.color[0],a.color[1],a.color[2],R?U(R.frost):0),g.push(F[0],F[1],F[2],C>0?U(a.borderAlpha??1):0),g.push((R?.refract??0)*o.du*u,R?1:0,C*o.g*u,Gn(a).aim),g.push(a.shadow*a.strength,a.shadowSoftness*o.du*u,a.shadowOffset*o.du*u,o.du*u);let X=Po(a),Y=gn(t.m);g.push(X.deep*o.g*u,X.reach*o.g*u,X.soft*o.g*u,Y>0?gn(a)/Y:0);let h=a.glow??Fn(o.v);h?g.push((o.sx+h.x*o.g-t.sx)*u,(o.sy+h.y*o.g-t.sy)*u,h.r*o.g*u,Math.max(0,h.amount)):g.push(0,0,1,0);let G=fe.get(o.v),J=G?On(G,a):null;J?g.push((o.sx+J[0]*o.g-t.sx)*u,(o.sy+J[1]*o.g-t.sy)*u,J[2]*o.g*u,J[3]):g.push(0,0,1,0);let[A,me]=[zn(t.host),zn(o.host)];g.push((A!==me?me>A:t.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,s)},Go=t=>{let o=[],r=new Set;for(let a of Ye){if(a.button!==!0||!a.visible)continue;r.add(a);let R=t.get(a);R===void 0&&t.set(a,R=a.lens(!1));let C=Do(a,R);C&&o.push(C)}pn=r;let s=new Set,g=new Set,u=new Set;for(let a of o){let R=[];for(let h of o){if(h===a||a.host.contains(h.host)||h.host.contains(a.host))continue;let G=Ho(Math.min(a.rest,h.rest));if(G<=0)continue;let J=Math.max(Math.abs(h.x-a.x)-a.hx-h.hx,Math.abs(h.y-a.y)-a.hy-h.hy),A=G*(1-an(.5,1,J/G));A>.05&&R.push({b:h,gap:J,k:A,join:(1-an(G/4,G/2,J))*U(ot.light)})}R.sort((h,G)=>h.gap-G.gap);let C=[],F=[];for(let{b:h,k:G,join:J}of R.slice(0,jt))No(a,h,G,J,C),F.push(h.host);let X=Ke.get(a.v);((X?.length??0)!==C.length||C.some((h,G)=>h!==X[G]))&&s.add(a.v),C.length?(Ke.set(a.v,C),u.add(a.v)):Ke.delete(a.v);let Y=a.v.near??[];(Y.length!==F.length||F.some(h=>!Y.includes(h)))&&(a.v.near=F.length?F:void 0,g.add(a.v))}for(let a of[...Ke.keys()])u.has(a)||(Ke.delete(a),s.add(a));return{changed:s,regrouped:g}},bn={grain:32,most:.85},Oo=(t,o,r,s,g,u)=>{let a=o.refraction;if(!a?.part||u||(a.blur??0)>0||(a.radial??0)>0||a.bezel&&a.bezel.depth>0||a.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||t.button===!0&&ot.on&&Ke.get(t)?.length)return null;let R=o.unit,C=a.magnify>=0?1:1/(1+a.magnify),F=Math.max(o.hx,R/2)+2,X=Math.max(o.hy,R/2)+2,Y=Math.abs(a.refract)*(1+.35*Math.abs(a.dispersion))*R,h=Math.max(a.blurCenter,a.blurEdge)+Math.log2(Math.max(R*r/2.27,.001)),G=2**(Math.ceil(Math.max(h,0))+2)+4,J=(Ee,Te,Re)=>{let xe=Math.max(0,Math.floor(U(Ee*r,0,Re)-G)),Z=Math.min(Re,Math.ceil(U(Te*r,0,Re)+G)),Je=Math.min(Re,Math.ceil((Z-xe)/bn.grain)*bn.grain);return[Math.max(0,Math.min(xe,Re-Je)),Je]},[A,me]=J(o.cx+Math.min(0,C*(o.bodyX-F))-Y,o.cx+Math.max(0,C*(o.bodyX+F))+Y,s),[Me,ce]=J(o.cy-C*X-Y,o.cy+C*X+Y,g);return me*ce<bn.most*s*g?{x:A,y:Me,w:me,h:ce}:null},Io=(t,o)=>!t||!!o&&t.x<=o.x&&t.y<=o.y&&t.x+t.w>=o.x+o.w&&t.y+t.h>=o.y+o.h,Ot={pad:3,most:.85},zo=(t,o,r,s,g,u)=>{if(g||u||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length)return null;let a=t.unit,R=Math.max(t.hx/a,.5),C=Math.max(t.hy/a,.5),F=R,X=C,Y=C;if(t.shadow*t.strength>0){let Ee=t.shadowSoftness,Te=t.shadowOffset;if(!(Ee>0)||!Number.isFinite(Te))return null;F=R+1.5*Ee,X=C+Math.max(0,Ee-Te,1.5*Ee-1.6*Te),Y=C+Math.max(0,Ee+Te,1.5*Ee+1.6*Te)}let h=a*o,G=(t.cx+t.bodyX)/a,J=t.cy/a,A=Math.max(0,Math.floor((G-F)*h)-Ot.pad),me=Math.min(r,Math.ceil((G+F)*h)+Ot.pad),Me=Math.max(0,Math.floor((J-X)*h)-Ot.pad),ce=Math.min(s,Math.ceil((J+Y)*h)+Ot.pad);return me>A&&ce>Me&&(me-A)*(ce-Me)<Ot.most*r*s?{x:A,y:Me,w:me-A,h:ce-Me}:null},wn=(t,o,r,s,g=!1,u=!1)=>{let a=s!==void 0?s:t.lens(o),R=qt.get(t);if(R||qt.set(t,R={sent:[],box:""}),!a||a.width<2||a.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),R.sent.length=0;return}let C=`${a.left}|${a.top}|${a.width}|${a.height}`;if(C!==R.box){R.box=C;let x=t.canvas.style;x.left=`${a.left}px`,x.top=`${a.top}px`,x.width=`${a.width}px`,x.height=`${a.height}px`}let F=Math.min(window.devicePixelRatio||1,2),X=Math.max(2,Math.round(a.width*F)),Y=Math.max(2,Math.round(a.height*F));(t.canvas.width!==X||t.canvas.height!==Y)&&(t.canvas.width=X,t.canvas.height=Y,R.sent.length=0);let h=a.unit,G=a.refraction,J=!0,A,me,Me=!!G&&G.paint.length>1,ce=P(a,F),Ee=G?.part?Oo(t,a,F,X,Y,ce):null;if(G){A=L.get(t),A||L.set(t,A={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});let x=performance.now(),Be=A.w===X&&A.h===Y&&A.skip===ce,Ce=Io(A.held,Ee);$.active&&Math.abs($.x-a.screenX)<=a.width/2+Ie.reach&&Math.abs($.y-a.screenY)<=a.height/2+Ie.reach&&(A.near=x);let Ue=u&&x-A.near>Ie.after;if(J=!r&&Be&&Ce&&(g||Ue||x-A.at<Rt),!J){let Qe=ce?Math.max(2,Math.ceil(X/2**ce)):X,Ze=ce?Math.max(2,Math.ceil(Y/2**ce)):Y,ve=v(Qe,Ze,Me?X:0,Me?Y:0);ve.back.ctx.setTransform(1,0,0,1,0,0),ve.back.ctx.clearRect(0,0,Qe,Ze),ce?ve.back.ctx.setTransform(Qe/a.width,0,0,Ze/a.height,0,0):ve.back.ctx.setTransform(F,0,0,F,0,0),Me&&ve.front&&(ve.front.ctx.setTransform(1,0,0,1,0,0),ve.front.ctx.clearRect(0,0,X,Y),ve.front.ctx.setTransform(F,0,0,F,0,0)),J=G.paint(ve.back.ctx,(ve.front??B).ctx)===!1&&Be&&Ce,J||(me=ve,A.w=X,A.h=Y,A.skip=ce,A.at=x)}}$e.length=rt.length=ft.length=0;let Te=G?U((1-G.frost)/.4):0,Re=a.strength*Math.max(0,a.tune?.mirror??1)*Te,xe=Re>.001?a.reflection:void 0;if(o&&a.reflection&&!xe){let x=ee.get(t);x&&(x.due=!0)}let Z,Je=!1,St,zt=-1;if(xe){let x=ee.get(t);x||(te.fade>0&&oe(),ee.set(t,x={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),St=x;let Be=x,Ce=U(xe.height*te.reach,te.reachMin,Math.max(te.reachMin,te.reachMax)),Ue=Math.max(2,Math.ceil((a.width+2*Ce)*ue)),Qe=Math.max(2,Math.ceil((a.height+2*Ce)*ue)),Ze=performance.now();if((o||xe.live&&r||x.w!==Ue||x.h!==Qe||x.reach!==Ce)&&(x.due=!0),!(x.due&&x.w&&t.around==="moving"&&!xe.live)){if(x.due&&x.w&&Oe&&!xe.live&&Ze-x.at<He)x.busy=!0;else if(x.due&&x.w&&Ze-x.at<Xe)x.timer||(x.timer=window.setTimeout(()=>{Be.timer=0,ee.get(t)===Be&&(t.repaint=!0,pe())},Xe-(Ze-x.at)));else if(x.due){x.due=!1,(ne.canvas.width!==Ue||ne.canvas.height!==Qe)&&(ne.canvas.width=Ue,ne.canvas.height=Qe);let ve=ne.ctx;ve.setTransform(1,0,0,1,0,0),ve.clearRect(0,0,Ue,Qe),ve.setTransform(ue,0,0,ue,Ce*ue,Ce*ue),xe.paint(ve,Ce),Z=x,x.since&&Ze-x.since>=x.over&&le(x);let oo=Math.max(0,xe.live?Math.min(te.fade,Xe):te.fade),ao=x.pic.tex!==null&&x.w===Ue&&x.h===Qe&&x.reach===Ce,Sn=oo>0?V(ne.canvas):null;ao&&Sn&&x.glance&&ye(Sn,x.glance)&&oe()?(Je=!0,x.since=Ze,x.over=oo,x.even=!!xe.live,x.dx=(a.left-x.left)*ue/Ue,x.dy=-(a.top-x.top)*ue/Qe):ao||(x.since=0),x.glance=Sn,x.w=Ue,x.h=Qe,x.at=Ze,x.left=a.left,x.top=a.top,x.reach=Ce,Q.push(x),J=!1}}if(x.since){J=!1;let ve=(Ze-x.since)/x.over;zt=ve>=1?1:x.even?ve:.5-.5*Math.cos(Math.PI*ve),ve<1&&ae.add(t)}E("uAroundBox",(x.left-a.left-x.reach)/h,(x.top-a.top-x.reach)/h,x.w/ue/h,x.h/ue/h),E("uAroundScale",ue*h),E("uReach",Ce/h)}else E("uAroundBox",0,0,1,1),E("uAroundScale",1),E("uReach",0);E("uTextured",G?1:0),E("uRefract",G?.refract??0),E("uMag",G?.magnify??0),E("uDisp",G?.dispersion??0),E("uBlurCenter",G?.blurCenter??0),E("uBlurEdge",G?.blurEdge??0),E("uBlurShift",Math.log2(Math.max(h*F/2.27,.001))),E("uFrost",G?.frost??0),E("uBackSkip",ce),E("uFrostBlur",Math.max(0,G?.blur??0)/h),E("uFrostMix",U(G?.blurMix??1));let nn=Math.max(0,G?.radial??0);E("uRadial",nn*window.innerWidth/h,nn*window.innerHeight/h);let Ne=G?.bezel&&G.bezel.depth>0?G.bezel:void 0;E("uBezel",Ne?Ne.depth/h:0,Ne?Ne.bend/h:0,Ne?U(Ne.zoom??1,.25,8):1,Ne?Math.max(0,Ne.split??0):0),E("uBezelShine",Ne?U(Ne.shine??0):0),E("uCssPx",1/h),E("uSize",X,Y),E("uRoom",Math.max(0,a.room?.x??0)*F,Math.max(0,a.room?.top??0)*F),E("uUnit",h*F),E("uDevicePx",1/(h*F)),E("uCenter",a.cx/h,a.cy/h),E("uHalf",Math.max(a.hx/h,.5),Math.max(a.hy/h,.5));let it=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)/h);E("uRadius",it);let Ut=G?Ne?Ne.depth/h:a.band??0:0;E("uBand",Ut);let Se=x=>Math.min(Math.max(x,Ut),Math.max(0,(Math.min(a.hx,a.hy)-.5)/h));E("uFieldRadius",Se(it));let[Lt,Bt,Xt,Kn]=a.corners?a.corners.map(x=>Math.max(0,Math.min(x,a.hx-.5,a.hy-.5)/h)):[it,it,it,it];E("uCorners",Lt,Bt,Xt,Kn),E("uFieldCorners",Se(Lt),Se(Bt),Se(Xt),Se(Kn)),E("uBodyX",a.bodyX/h),E("uDrop",(a.droplet?.x??0)/h,(a.droplet?.r??0)/h,(a.droplet?.k??0)/h);let At=a.droplets,Jn=At?Math.min(io.length,At.length):0;E("uDropCount",Jn);for(let x=0;x<Jn;x++)E(io[x],At[x].x/h,At[x].y/h,At[x].r/h,At[x].k/h);let ke=a.blob;E("uBlob",(ke?.x??0)/h,(ke?.y??0)/h,(ke?.hx??0)/h,(ke?.hy??0)/h),E("uBlobShape",(ke?.r??0)/h,(ke?.k??0)/h),E("uBlobNeck",(ke?.neck?.x??0)/h,(ke?.neck?.w??0)/h),E("uBlobFade",ke?.fade?.amount??0,ke?.fade?.reach??.5);let nt=ke?.material;E("uBlobMat",U(nt?.frost??0),Math.max(0,nt?.blur??0)/h,Math.max(.05,nt?.bendCurve??1.6),.35*Math.max(.05,nt?.bendDepth??1)),E("uBlobLine",Math.max(0,nt?.borderWidth??0)/h,U(nt?.borderAlpha??0),nt?1:0,U(nt?.borderShade??1));let vn=nt?.color??a.color;E("uBlobLook",vn[0],vn[1],vn[2],Math.max(0,nt?.saturation??a.tune?.saturation??1)),E("uBevel",Math.max(a.bevel,2));let je=a.tune??{};E("uRim",.55*a.strength*(je.rim??1)),E("uCaustic",.08*a.strength*(je.caustic??1)),E("uInner",.1*a.strength*(je.inner??1)),E("uTopRefl",.3*a.strength*(je.reflection??1)),E("uTopBase",.02*a.strength*(je.reflection??1)),E("uRimWidth",Math.max(.05,je.rimWidth??1)),E("uFresnel",.02*(je.fresnel??1));let Qn=a.reflection?U(a.reflection.height*te.reach,te.reachMin,Math.max(te.reachMin,te.reachMax)):0,Xo=Math.max(.01,te.depth)*Math.max(1,Math.min(a.hx,a.hy,Qn||1/0))/h;E("uMirror",U(te.line)*Re,te.band*Re,Xo,U(te.dim)),E("uSoft",Math.max(0,te.soft)*Qn/h);let yn=Math.max(te.near+te.mid+te.far,.001);E("uSeen",te.near/yn,te.mid/yn,te.far/yn,Math.max(0,te.gain)),E("uBounce",Math.max(0,te.bounce),U(te.tint)*Te),E("uFall",Math.max(.05,te.fall)),E("uUnder",Math.max(0,te.under),Math.max(te.under+.001,te.underFull)),E("uBendCurve",Math.max(.05,je.bendCurve??1.6)),E("uEdgeBand",.35*Math.max(.05,je.bendDepth??1)),E("uSaturation",Math.max(0,je.saturation??1)),E("uFrostEdge",Math.max(.05,je.frostEdge??1)),E("uShadow",a.shadow*a.strength),E("uShadowSoft",a.shadowSoftness),E("uShadowOffset",a.shadowOffset),E("uShadowFlush",a.shadowFlush?1:0),E("uSurface",...a.surface),E("uColor",...a.color),E("uEdgeClear",a.edgeClear),E("uBorder",...a.border??a.color);let Mn=a.outline&&a.outline.alpha>0?Math.max(0,a.outline.width):0;E("uBorderWidth",a.border?(Math.max(0,a.borderWidth??1)+Mn)/h:0),E("uOutline",...a.outline?.color??a.color,Mn?U(a.outline.alpha):0),E("uOutlineWidth",Mn/h),E("uBorderAlpha",U(a.borderAlpha??1));let{aim:Zn,mix:Wo}=Gn(a);E("uLightDir",Math.cos(Zn),Math.sin(Zn)),E("uLightMix",Wo);let lt=a.glow??Fn(t);E("uGlow",(lt?.x??0)/h,(lt?.y??0)/h,(lt?.r??0)/h,Math.max(0,lt?.amount??0)),E("uGlowHalo",lt?.halo?lt.halo.around==="blob"&&ke?2:1:0,U(lt?.halo?.amount??0)),E("uGlowBlob",U(lt?.blob??1));let ge=fe.get(t),Et=a.lightOf&&a.lightOf!==t?fe.get(a.lightOf):void 0;if(Et)ge={...Et,x:Et.x+Et.sx-Et.bodyX-a.screenX,y:Et.y+Et.sy-a.screenY};else if(Ae.on&&a.pointerLight!==!1){if(!ge){let Be=we(t);ge={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Be&&getComputedStyle(Be).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},fe.set(t,ge)}ge.sx=a.screenX+a.bodyX,ge.sy=a.screenY,ge.hx=a.hx,ge.hy=a.hy,ge.bodyX=a.bodyX,ge.blob=ke?{x:ke.x,y:ke.y,hx:ke.hx,hy:ke.hy}:null;let x=ge.press||I.id!==-1&&mt(t,ge)&&kt(t);x!==ge.press&&(De=!0,x&&(ge.x=I.x-a.screenX,ge.y=I.y-a.screenY,ge.onBlob=ze(ge)&&(Math.abs(I.x-ge.sx)>ge.hx||Math.abs(I.y-ge.sy)>ge.hy))),ge.press=x}let Wt=ge?On(ge,a):null;Wt?E("uLight",Wt[0]/h,Wt[1]/h,Wt[2]/h,Wt[3]):E("uLight",0,0,1,0);let gt=t.button===!0&&ot.on?Ke.get(t):void 0,on=gt?Math.min(jt,gt.length/Ct):0;E("uNearCount",on),on&&E("uNearFade",Math.max(.01,ot.lightFade));for(let x=0;x<on;x++){let Be=In[x];for(let Ce=0;Ce<Be.length;Ce++){let Ue=x*Ct+Ce*4;E(Be[Ce],gt[Ue],gt[Ue+1],gt[Ue+2],gt[Ue+3])}E(Fo[x],gt[x*Ct+Ct-2],gt[x*Ct+Ct-1])}if(J&&R.sent.length===$e.length&&$e.every((x,Be)=>x===R.sent[Be]))return;R.sent=$e.slice(),(n.width<X||n.height<Y)&&(n.width=Math.max(n.width,X),n.height=Math.max(n.height,Y)),e.viewport(0,0,X,Y),e.activeTexture(e.TEXTURE0),A&&me?A.held=T(A.back,me.back.canvas,!0,Ee):e.bindTexture(e.TEXTURE_2D,A?.back.tex??et.back),e.activeTexture(e.TEXTURE1),A&&me?.front&&Me?T(A.front,me.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,Me&&A?.front.tex||et.front),Z&&Je?([Z.pic,Z.was]=[Z.was,Z.pic],e.activeTexture(e.TEXTURE5),T(Z.next,ne.canvas,!0)):Z&&(e.activeTexture(Z.since?e.TEXTURE5:e.TEXTURE2),T(Z.since?Z.next:Z.pic,ne.canvas,!0)),St?.since&&(zt>=1?le(St):Pe(St,zt,X,Y)),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,St?.pic.tex||et.back),fn();let eo=G&&!ke?.material?Math.max(0,G.blur??0)*Math.min(1,Math.max(.05,je.frostEdge??1))*F:0,ut=eo>=pt.sigma&&4*a.hx*a.hy*F*F>=pt.area?Math.min(pt.most,Math.floor(eo/pt.texel)):0,to=ut>=2?Math.ceil(X/ut)+1:0,no=ut>=2?Math.ceil(Y/ut)+1:0;if(ut>=2&&wt(to,no)){let x=1/(ut*he.w),Be=1/(ut*he.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,et.front),e.bindFramebuffer(e.FRAMEBUFFER,he.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,to,no),e.uniform4f(ht,1,ut,x,Be),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,X,Y),e.bindTexture(e.TEXTURE_2D,he.tex),e.uniform4f(ht,2,ut,x,Be),bt=2}else bt&&(e.uniform4f(ht,0,1,0,0),bt=0);let Ge=zo(a,F,X,Y,on,!!lt?.halo);Ge&&(e.enable(e.SCISSOR_TEST),e.scissor(Ge.x,Y-Ge.y-Ge.h,Ge.w,Ge.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,X,Y),Ge?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(n,Ge.x,n.height-Y+Ge.y,Ge.w,Ge.h,Ge.x,Ge.y,Ge.w,Ge.h)):t.ctx.drawImage(n,0,n.height-Y,X,Y,0,0,X,Y),t.drawn?.()},It=new Set,Un=t=>{let o=!1;for(let r of[...It])r(t)?o=!0:It.delete(r);return o},Jt=!1,Qt=0,Xn=t=>{let o=Qt?Math.min((t-Qt)/1e3,.03333333333333333):.016666666666666666;Qt=t,Jt=Un(o),Jt?requestAnimationFrame(Xn):Qt=0},Wn=()=>{Jt||!It.size||(Jt=!0,requestAnimationFrame(Xn))},Zt=0,en=0,Uo=t=>{if(Zt=0,Gt)return;let o=en?Math.min((t-en)/1e3,1/30):1/60;en=t;let r=mn.matches,s=$.active&&!r?1:0,g=$.mix;$.mix+=(s-$.mix)*Math.min(1,o*6),Math.abs($.mix-s)<.002&&($.mix=s);let u=$.moved||$.mix!==g;$.moved=!1;let a=$.mix!==s;Oe=Ve||a,Un(o)&&(a=Oe=!0);let R=ot.on;if(!R&&Ke.size){for(let h of Ke.keys())h.near=void 0,h.dirty=!0;Ke.clear()}let C=[],F=!1,X=!1,Y=Kt;Kt=!1;for(let h of Ye){let G=h.step(o,r),J=Ao(h,o,r),A=G||J,me=yt(h,o,r),Me=Mt(h,o,r),ce=me||Me;(A||ce)&&(a=Oe=!0);let Ee=R&&h.button===!0;Ee&&h.visible!==pn.has(h)&&(Y=!0);let Te=ae.delete(h);if(!h.visible)continue;let Re=h.repaint===!0;if(h.around==="changed"){let xe=ee.get(h);xe&&F?X=!0:(h.around=void 0,xe&&(F=Te=xe.due=!0))}if(A||ce||h.dirty||Re||u||Te){let xe=!(A||ce||h.dirty||Re||u),Z=h.dirty;h.dirty=!1,h.repaint=!1;let Je=!(A||ce||Z||Re);Ee?C.push({v:h,refresh:Z,repaint:A||Z||Re,kept:xe,lightOnly:Je}):wn(h,Z,A||Z||Re,void 0,xe,Je)}}if(R&&(C.length||Y)){let h=new Map;for(let A of C)h.set(A.v,A.v.lens(A.refresh));let{changed:G,regrouped:J}=Go(h);for(let A of C)wn(A.v,A.refresh,A.repaint||J.has(A.v),h.get(A.v),A.kept,A.lightOnly&&!G.has(A.v)&&!J.has(A.v));for(let A of G)A.visible&&!C.some(me=>me.v===A)&&wn(A,!1,J.has(A),h.get(A))}if(De&&(a=!0),De=!1,a)for(let h of Q)h.busy=!0;if(Q.length=0,Ve=a,a)pe();else{Zt||(en=0);let h=!1;for(let[G,J]of ee)J.busy&&(J.busy=!1,J.due=!0,J.at=0,G.repaint=!0,h=!0);h&&pe()}(ae.size||X)&&pe()},pe=()=>{!Zt&&!Gt&&(Zt=requestAnimationFrame(Uo))},tn=()=>{for(let t of Ye)t.dirty=!0;pe()},_n=120,_e={at:0,timer:0,boxes:new Set,beside:new Set},Hn=()=>{let t=_n-(performance.now()-_e.at);if(t>1){_e.timer=window.setTimeout(Hn,t);return}_e.timer=0,_e.boxes.clear();let o=!1;for(let r of _e.beside)Ye.has(r)&&(r.around="changed",o=!0);_e.beside.clear(),o&&pe()};window.addEventListener("scroll",t=>{let o=t.target instanceof Element?t.target:null;if(!(!o||!ee.size)){if(!_e.boxes.has(o)){_e.boxes.add(o);let r;for(let[s,g]of ee){if(!s.visible||!g.w||_e.beside.has(s)||o.contains(s.canvas))continue;r??=o.getBoundingClientRect();let u=s.canvas.getBoundingClientRect();r.right>u.left-g.reach&&r.left<u.right+g.reach&&r.bottom>u.top-g.reach&&r.top<u.bottom+g.reach&&(_e.beside.add(s),s.around="moving")}}_e.at=t.timeStamp,_e.timer||(_e.timer=window.setTimeout(Hn,_n))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&($.x=t.clientX,$.y=t.clientY,$.active=!0,$.moved=!0,pe())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{$.active=!1,$.moved=!0,pe()}),window.addEventListener("pointerdown",t=>{if(!be.on||t.button!==0||mn.matches||!(t.target instanceof Node)||En.has(t))return;let o=null,r=null;for(let u of Ye){let a=we(u);if(!(u.pull!==!0||!a||!a.contains(t.target)||a.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(tt.get(u)?.by)return;(!r||r.contains(a))&&(o=u,r=a)}}if(!o||!r)return;let s=Pn(o);if(!s.moved){let u=getComputedStyle(r).translate;s.own=!u||u==="none"?null:u.split(" ")}let g=Dn(r,s);s.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:g.x,cy:g.y,lastX:g.x,lastY:g.y,size:Math.max(r.offsetWidth,r.offsetHeight)},s.driftX=s.driftY=0,o.held=!0,pe()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{for(let o of tt.values())o.by?.id===t.pointerId&&(o.by.nowX=t.clientX,o.by.nowY=t.clientY,pe())},{passive:!0,capture:!0});let Vn=t=>{for(let[o,r]of tt)r.by?.id===t.pointerId&&(Nn(o,r),pe())};window.addEventListener("pointerup",Vn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Vn,{passive:!0,capture:!0});let xn=()=>{$.moved=!0,pe()};window.addEventListener("pointermove",t=>{!Ae.on||t.pointerId!==I.id||(I.x=t.clientX,I.y=t.clientY,I.over=t.target,xn())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{!Ae.on||t.button!==0||En.has(t)||(I.x=t.clientX,I.y=t.clientY,I.over=t.target,I.id=t.pointerId,xn())},{passive:!0,capture:!0});let $n=t=>{if(t.pointerId===I.id){I.id=-1;for(let o of fe.values())o.press=!1;xn()}};window.addEventListener("pointerup",$n,{passive:!0,capture:!0}),window.addEventListener("pointercancel",$n,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||En.has(t)||!(t.target instanceof Node))return;let o=t.target instanceof Element?t.target.closest(st):null,r=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,s=null,g=null;for(let a of Ye){let R=we(a);!R||R.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(a.button===!0?!(a.pressArea??R).contains(t.target):!r||a.choices===!1||!a.visible||!R.contains(r))||(!g||g.contains(R))&&(s=a,g=R)}let u=s&&We(s,t.clientX,t.clientY,s.button===!0?void 0:r??void 0);u&&(u.by=t.pointerId)},{passive:!0,capture:!0});let Yn=t=>{for(let o of Le.values())o.by===t.pointerId&&(o.by=-1,pe())};window.addEventListener("pointerup",Yn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Yn,{passive:!0,capture:!0});let qn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&t.repeat)return;if(!o){for(let R of Le.values())R.key=!1;return pe()}let r=document.activeElement;if(!r)return;let s=r.closest(st),g=s&&!s.matches('[data-disabled], [aria-disabled="true"]')?s:null,u=null,a=null;for(let R of Ye){let C=we(R);if(!(!C||C.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(R.button===!0){if(!r.contains(R.canvas))continue;let F=We(R);F&&(F.key=!0)}else g&&R.choices!==!1&&R.visible&&C.contains(g)&&(!a||a.contains(C))&&(u=R,a=C)}if(u&&g){let R=g.getBoundingClientRect(),C=We(u,R.left+R.width/2,R.top+R.height/2,g);C&&(C.key=!0)}pe()};window.addEventListener("keydown",qn,!0),window.addEventListener("keyup",qn,!0),window.addEventListener("focusout",()=>{for(let t of Le.values())t.key=!1;pe()},!0);let jn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&(!Ae.on||t.repeat))return;let r=document.activeElement;for(let[s,g]of fe){let u=o&&!g.free&&!!r&&r.contains(s.canvas);u&&!g.key&&!g.press&&(g.x=g.bodyX,g.y=0),g.key=u}pe()};return window.addEventListener("keydown",jn,!0),window.addEventListener("keyup",jn,!0),window.addEventListener("focusout",()=>{for(let t of fe.values())t.key=!1;pe()},!0),new MutationObserver(tn).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(tn).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",tn),window.addEventListener("resize",tn,{passive:!0}),n.addEventListener("webglcontextlost",()=>{Gt=!0;for(let t of Ye)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(let[t,o]of tt){let r=we(t);t.held=!1,r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}tt.clear(),Wn(),rn=void 0}),{add:t=>{Ye.add(t),Kt=!0,pe()},remove:t=>{Ye.delete(t),fe.delete(t),Le.delete(t),t.button===!0&&(Kt=!0,pe()),Ke.delete(t),pn.delete(t),t.near=void 0;let o=tt.get(t);if(o){tt.delete(t),t.held=!1;let g=we(t);g&&o.moved&&(g.style.translate=""),g&&o.scaled&&(g.style.scale="")}let r=ee.get(t);r&&(ee.delete(t),ae.delete(t),clearTimeout(r.timer),e.deleteTexture(r.pic.tex),e.deleteTexture(r.was.tex),e.deleteTexture(r.next.tex));let s=L.get(t);s&&(L.delete(t),e.deleteTexture(s.back.tex),e.deleteTexture(s.front.tex))},wake:pe,light:(t,o)=>{t.button===!0||o?.press?We(t,void 0,void 0,void 0,o?.on,o?.press===!0&&t.button!==!0,o?.brief):We(t,void 0,void 0,o?.on??we(t)??void 0,void 0,!1,o?.brief)},lit:t=>(Le.get(t)?.glow.x??0)>.004||(fe.get(t)?.glow.x??0)>.004,drive:t=>(It.add(t),Gt?Wn():pe(),()=>void It.delete(t)),resolveColor:_}}var rn;function ln(){return typeof window>"u"?null:(rn===void 0&&(rn=Ko()),rn)}var Vt=.235,lo={w:245,h:120},un={w:111,h:64},Jo=22,Ft=6,at={x:24,top:22,bottom:40},Qo={omega:16,zeta:.6},Zo={omega:30,zeta:1};function uo(n){let e=ln(),i=document.createElement("canvas"),d=i.getContext("2d"),l=n.parentElement;if(!e||!d||!l)return!1;i.className="glass-canvas",i.setAttribute("aria-hidden","true"),l.append(i),n.classList.add("has-glass");let b=matchMedia("(prefers-reduced-motion: reduce)"),S=!1,f=!1,y=0,w=[1,1,1],c="",m="",T={x:0,v:0},k={x:0,v:0},B=()=>{let p=+n.min||0,P=(+n.max||100)-p;return P>0?U((n.valueAsNumber-p)/P):0},D=p=>{let P=un.w*Vt;return P/2+p*(n.clientWidth-P)},H=()=>{let p=e.resolveColor(sn(l));w=[p[0],p[1],p[2]];let P=getComputedStyle(n);c=P.getPropertyValue("--fill-2").trim(),m=P.getPropertyValue("--brand-fill").trim()},j=()=>{S=!1,k.x=k.v=y=0,delete n.dataset.glassMoving,W.dirty=!0},W={canvas:i,ctx:d,dirty:!1,visible:!1,step:(p,P)=>{if(!S)return!1;if(P)return j(),!1;let L=Fe(T,B(),Zo,p),ne=Fe(k,f?1:0,Qo,p),Q=U(T.v*n.clientWidth*22e-5,-.12,.12);y+=(Q-y)*Math.min(1,p*18);let ee=L||ne||Math.abs(y)>.001;return!ee&&!f&&!e.lit(W)&&j(),ee},lens:()=>{if(!S)return null;let p=U(k.x,-.12,1.15),P=U(k.x),L=1-P,ne=n.clientWidth,Q=n.clientHeight,ee=de(un.w/2,lo.w/2,p)*Vt*(1+Math.abs(y)),ue=de(un.h/2,lo.h/2,p)*Vt*(1-Math.abs(y)*.45),ae=ee*(1-.44*P),q=U(D(T.x)-Jo*Vt*P,ae,ne-ae),re=n.getBoundingClientRect(),se=Q/2;return{left:n.offsetLeft-at.x,top:n.offsetTop-at.top,width:ne+2*at.x,height:Q+at.top+at.bottom,unit:Vt,cx:at.x+q,cy:at.top+se,hx:ee,hy:ue,radius:999,bodyX:0,bevel:de(un.h*.42,62,P),shadow:.12*de(.55,1,P),shadowSoftness:34*de(.6,1,P),shadowOffset:22*de(.5,1,P),strength:P,color:[1,1,1],surface:w,edgeClear:0,refraction:{paint:K=>{let V=at.top+se-Ft/2;K.beginPath(),K.roundRect(at.x,V,ne,Ft,Ft/2),K.fillStyle=c,K.fill(),K.beginPath(),K.roundRect(at.x,V,Math.max(Ft,D(T.x)),Ft,Ft/2),K.fillStyle=m,K.fill()},refract:de(6,37,P)*de(.06,1,P),magnify:0,dispersion:.12*P,blurCenter:de(.35,4,L),blurEdge:de(2.2,4,L),frost:L},cursorLight:!0,pointerLight:!0,screenX:re.left+q,screenY:re.top+se}},drawn:()=>{S&&!("glassMoving"in n.dataset)&&(n.dataset.glassMoving="")},lost:()=>{f=!1,j()}},v=()=>{f&&(f=!1,e.wake())};n.addEventListener("pointerdown",p=>{p.button!==0||!p.isPrimary||b.matches||!W.visible||(H(),S||(T.x=B(),T.v=0),S=f=!0,e.wake())}),n.addEventListener("input",()=>S&&e.wake());for(let p of["pointerup","pointercancel","lostpointercapture"])n.addEventListener(p,v);return new IntersectionObserver(([p])=>{W.visible=p.isIntersecting}).observe(n),e.add(W),!0}var ea=["TopLeft","TopRight","BottomRight","BottomLeft"];function co(n,e,i){let d=n.borderRadius;if(d&&!d.includes("%")&&!d.includes(" ")&&!d.includes("/"))return Math.min(parseFloat(d)||0,e/2,i/2);let l=n.borderTopLeftRadius;return!l.includes("%")&&!l.includes(" ")&&l===n.borderTopRightRadius&&l===n.borderBottomRightRadius&&l===n.borderBottomLeftRadius?Math.min(parseFloat(l)||0,e/2,i/2):ea.map(b=>{let[S="0",f=S]=n[`border${b}Radius`].split(" ");return{x:Math.max(0,Tt(S,e)),y:Math.max(0,Tt(f,i))}})}var vo=n=>typeof n=="number"?n>0:n.some(e=>e.x>0&&e.y>0),ta=(n,e)=>typeof n=="number"?Math.max(0,n-e):n.map(i=>({x:Math.max(0,i.x-e),y:Math.max(0,i.y-e)})),$t=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function dt(n,e){let i=[],d=0,l=0;for(let b=0;b<n.length;b++){let S=n[b];S==="("?d++:S===")"?d--:S===e&&d===0&&(i.push(n.slice(l,b)),l=b+1)}return i.push(n.slice(l)),i.map(b=>b.trim()).filter(Boolean)}var Tt=(n,e)=>n.endsWith("%")?e*parseFloat(n)/100:parseFloat(n)||0;function Pt(n,e){if(!n)return e/2;let i=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return i?e*Number(i[1])/100+(i[2]==="-"?-1:1)*Number(i[3]):/^-?[\d.]/.test(n)?Tt(n,e):n==="left"||n==="top"?0:n==="right"||n==="bottom"?e:e/2}function Ln(n,e,i){let[d,l,b,S]=dt(n," ");return S?[d==="right"?e-Pt(l,e):Pt(l,e),b==="bottom"?i-Pt(S,i):Pt(S,i)]:((d==="top"||d==="bottom"||l==="left"||l==="right")&&([d,l]=[l,d]),[Pt(d,e),Pt(l,i)])}var ho=new WeakMap;function Nt(n,e=""){let i=ho.get(n);if(i&&i.key===e)return i.ok;let d=!1;try{let l=document.createElement("canvas");l.width=l.height=1;let b=l.getContext("2d",{willReadFrequently:!0});b&&(b.drawImage(n,0,0,1,1),b.getImageData(0,0,1,1),d=!0)}catch{}return ho.set(n,{key:e,ok:d}),d}var Rn=new WeakMap;function Bn(n,e){if(n.complete)return n.naturalWidth>0;if(!e)return!1;let i=Rn.get(n);if(!i){let d=i=new Set;Rn.set(n,d),n.addEventListener("load",()=>{Rn.delete(n),d.forEach(l=>l())},{once:!0})}return i.add(e),!1}var na=n=>{try{let e=new URL(n,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},cn=new Map;function yo(n){let e=cn.get(n);return e||(cn.size>200&&cn.clear(),e=new Image,na(n)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=n,cn.set(n,e)),e}function fo(n,e,i,d,l,b,S){let f=S.objectFit,y=l.w,w=l.h;if(f!=="fill"){let k=Math.min(l.w/i,l.h/d),B=f==="cover"?Math.max(l.w/i,l.h/d):f==="none"?1:f==="scale-down"?Math.min(1,k):k;y=i*B,w=d*B}let[c,m]=Ln(S.objectPosition,l.w-y,l.h-w),T=vo(b)||y>l.w+.5||w>l.h+.5;T&&(n.save(),n.beginPath(),n.roundRect(l.x,l.y,l.w,l.h,b),n.clip()),n.drawImage(e,l.x+c,l.y+m,y,w),T&&n.restore()}var mo=new WeakMap,go=!1;function oa(n,e,i,d,l,b){if(go)return;let S=`${i}|${b}|${Math.round(d.w)}x${Math.round(d.h)}`,f=mo.get(e);if(!f||f.key!==S){let y=e.cloneNode(!0),w=[e,...e.querySelectorAll("*")],c=[y,...y.querySelectorAll("*")];w.forEach((T,k)=>{let B=getComputedStyle(T),D=c[k];D.removeAttribute("class"),D.style.fill=B.fill,D.style.stroke=B.stroke,D.style.animation="none"}),y.setAttribute("xmlns","http://www.w3.org/2000/svg"),y.setAttribute("width",String(d.w)),y.setAttribute("height",String(d.h)),y.style.color=i;let m=new Image;m.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(y))}`,f={key:S,image:m},mo.set(e,f)}Bn(f.image,l)&&(Nt(f.image)?n.drawImage(f.image,d.x,d.y,d.w,d.h):go=!0)}function po(n,e){let i=[];for(let d of n){let l=dt(d," "),b=[];for(;l.length&&/^-?[\d.]+(%|px)$/.test(l[l.length-1]);)b.unshift(l.pop());if(!l.length)continue;let S=l.join(" ").replace(/currentcolor/gi,e);b.length||i.push({color:S,at:null,px:!1});for(let f of b)i.push({color:S,at:parseFloat(f),px:f.endsWith("px")})}return i.length>1?i:null}function Mo(n,e){let i=/^url\((['"]?)(.*)\1\)$/.exec(n);if(i)return{kind:"url",src:i[2]};let d=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!d)return null;let l=!!d[1],b=dt(d[3],","),S=b[0]??"",f=S.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),y=f===""&&S!=="";if(d[2]==="linear"){let B=Math.PI,D="",H=y;if(/^to\s/.test(f)){let W=/top/.test(f)?"t":/bottom/.test(f)?"b":"",v=/left/.test(f)?"l":/right/.test(f)?"r":"";W&&v?D=W+v:B={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[W||v]??Math.PI,H=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(f)){let W=parseFloat(f);B=f.endsWith("turn")?W*Math.PI*2:f.endsWith("grad")?W*Math.PI/200:f.endsWith("rad")?W:W*Math.PI/180,H=!0}let j=po(H?b.slice(1):b,e);return j&&{kind:"linear",repeating:l,stops:j,angle:B,corner:D}}let w=y||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(f),[c="",m="center"]=w?f.split(/\s*\bat\s+/):[],T=c.match(/-?[\d.]+(px|%)/g)??[],k=po(w?b.slice(1):b,e);return k&&{kind:"radial",repeating:l,stops:k,circle:/circle/.test(c)||T.length===1,extent:/(closest|farthest)-(side|corner)/.exec(c)?.[0]??"farthest-corner",size:T,at:m}}var dn=new Map;function aa(n){let e=n.backgroundImage,i=/currentcolor/i.test(e)?`${e}|${n.color}`:e,d=dn.get(i);return d||(dn.size>300&&dn.clear(),d=dt(e,",").map(l=>Mo(l,n.color)),dn.set(i,d)),d}function bo(n){let e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;let i=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return i?`${i[1]} / 0)`:n}function wo(n,e,i,d=1){let l=n.map(c=>c.at===null?null:c.px?c.at/Math.max(e,1e-6):c.at/100);l[0]===null&&(l[0]=0),l[l.length-1]===null&&(l[l.length-1]=1);for(let c=1;c<l.length;c++){if(l[c]===null){let m=c;for(;l[m]===null;)m++;let T=l[c-1],k=Math.max(l[m],T);for(let B=c;B<m;B++)l[B]=T+(k-T)*(B-c+1)/(m-c+1)}l[c]=Math.max(l[c],l[c-1])}let b=[];n.forEach((c,m)=>{let T=l[m],k=n[m-1],B=n[m+1],D=!$t(c.color),H=D&&!!k&&$t(k.color),j=D&&!!B&&$t(B.color);H&&b.push([T,bo(k.color)]),j&&b.push([T,bo(B.color)]),!H&&!j&&b.push([T,c.color])});let S=b[0][0],f=b[b.length-1][0],y=f-S;if(i&&y>1e-4){let c=Math.floor(-S/y),m=Math.ceil((d-S)/y)-c;if(m>200)return null;let T=b;b=[];for(let k=c;k<c+m;k++)for(let[B,D]of T)b.push([B+k*y,D]);S+=c*y,f=S+m*y}let w=Math.max(f-S,.02/Math.max(e,1e-6));return{from:S,to:S+w,stops:b.map(([c,m])=>[Math.min(1,Math.max(0,(c-S)/w)),m])}}function So(n,e,i,d){if(e.kind==="linear"){let B=e.angle;if(e.corner){let L=Math.atan2(d,i);B={tr:L,br:Math.PI-L,bl:Math.PI+L,tl:-L}[e.corner]??L}let D=Math.sin(B),H=Math.cos(B),j=Math.abs(i*D)+Math.abs(d*H),W=wo(e.stops,j,e.repeating);if(!W)return;let v=L=>i/2+D*j*(L-.5),p=L=>d/2-H*j*(L-.5),P=n.createLinearGradient(v(W.from),p(W.from),v(W.to),p(W.to));for(let[L,ne]of W.stops)P.addColorStop(L,ne);n.fillStyle=P,n.fillRect(0,0,i,d);return}let[l,b]=Ln(e.at,i,d),S=[Math.abs(l),Math.abs(i-l)],f=[Math.abs(b),Math.abs(d-b)],y=e.extent.startsWith("closest")?Math.min:Math.max,w=y(...S),c=y(...f);if(e.size.length?(w=Tt(e.size[0],i),c=e.size[1]?Tt(e.size[1],d):w):e.circle?w=c=e.extent.endsWith("corner")?Math.hypot(w,c):y(w,c):e.extent.endsWith("corner")&&(w*=Math.SQRT2,c*=Math.SQRT2),w<.01||c<.01)return;let m=wo(e.stops,w,e.repeating,Math.hypot(Math.max(...S)/w,Math.max(...f)/c));if(!m)return;let T=Math.max(0,w*m.from),k=n.createRadialGradient(0,0,T,0,0,Math.max(w*m.to,T+.001));for(let[B,D]of m.stops)k.addColorStop(B,D);n.save(),n.translate(l,b),n.scale(1,c/w),n.fillStyle=k,n.fillRect(-l,-b*w/c,i,d*w/c),n.restore()}function ra(n,e,i,d,l){let b=aa(e),S=dt(e.backgroundSize,","),f=dt(e.backgroundPosition,","),y=dt(e.backgroundRepeat,",");for(let w=b.length-1;w>=0;w--){let c=b[w];if(!c)continue;let m=null,T=i.w,k=i.h;if(c.kind==="url"){if(m=yo(c.src),!Bn(m,l)||!Nt(m))continue;T=m.naturalWidth,k=m.naturalHeight}let B=S[w%S.length]??"auto";if(B==="cover"||B==="contain"){let q=(B==="cover"?Math.max:Math.min)(i.w/T,i.h/k);T*=q,k*=q}else{let[q="auto",re="auto"]=dt(B," "),se=T/k;q!=="auto"&&(T=Tt(q,i.w)),re!=="auto"&&(k=Tt(re,i.h)),m&&q!=="auto"&&re==="auto"&&(k=T/se),m&&q==="auto"&&re!=="auto"&&(T=k*se)}if(!(T>=.5&&k>=.5))continue;let[D,H]=Ln(f[w%f.length]??"0% 0%",i.w-T,i.h-k),j=y[w%y.length]??"repeat",[W,v=W]=j.split(" "),p=j!=="repeat-y"&&W!=="no-repeat",P=j!=="repeat-x"&&v!=="no-repeat",L=i.x+D,ne=i.y+H,Q=p?Math.floor((d.x-L)/T):0,ee=p?Math.floor((d.x+d.w-L-.01)/T):0,ue=P?Math.floor((d.y-ne)/k):0,ae=P?Math.floor((d.y+d.h-ne-.01)/k):0;if(!((ee-Q+1)*(ae-ue+1)>400))try{for(let q=ue;q<=ae;q++)for(let re=Q;re<=ee;re++)n.save(),n.translate(L+re*T,ne+q*k),m?n.drawImage(m,0,0,T,k):So(n,c,T,k),n.restore()}catch{n.restore()}}}function sa(n,e,i,d,l,b,S,f){let y=e.textContent??"",w=y.replace(/\s+/g," ").trim();if(!w)return;f.selectNodeContents(e);let c=[...f.getClientRects()].filter(v=>v.width>.5);if(!c.some(S))return;let m=i.textTransform;m==="uppercase"?w=w.toLocaleUpperCase(b):m==="lowercase"?w=w.toLocaleLowerCase(b):m==="capitalize"&&(w=w.replace(/(^|\s)(\S)/g,(v,p,P)=>p+P.toUpperCase()));let T=i.direction==="rtl";n.font=`${i.fontStyle} ${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=i.letterSpacing==="normal"?"0px":i.letterSpacing),n.direction=T?"rtl":"ltr",n.textAlign="left",n.fillStyle=i.color,n.textBaseline="alphabetic";let k=n.measureText("Hg\u0130\u015F"),B=k.fontBoundingBoxAscent,D=k.fontBoundingBoxDescent,H=n.measureText(" ").width,j=w.split(" "),W=0;c.forEach((v,p)=>{let P="";if(p===c.length-1)P=j.slice(W).join(" ");else for(;W<j.length;){let Q=P?`${P} ${j[W]}`:j[W];if(P&&n.measureText(Q).width>v.width+1)break;P=Q,W++}if(!P||!S(v))return;let L=p===0&&!T&&/^\s/.test(y)&&v.width-n.measureText(P).width>H*.5?H:0,ne=v.top-l+(v.height-(B+D))/2+B;n.fillText(P,v.left-d+L,ne)})}var ct;function ia(n,e,i,d){let l=n.getTransform(),b=l.a,S=l.d,f=Math.max(0,Math.floor(e.x*b+l.e)),y=Math.max(0,Math.floor(e.y*S+l.f)),w=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*b+l.e))-f,c=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*S+l.f))-y;if(w<1||c<1)return;let m=Math.ceil(d*b*3);ct??=document.createElement("canvas"),ct.width=w+2*m,ct.height=c+2*m;let T=ct.getContext("2d");T&&(T.imageSmoothingEnabled=!1,T.drawImage(n.canvas,f,y,w,c,m,m,w,c),T.drawImage(ct,m,m,1,c,0,m,m,c),T.drawImage(ct,m+w-1,m,1,c,m+w,m,m,c),T.drawImage(ct,0,m,w+2*m,1,0,0,w+2*m,m),T.drawImage(ct,0,m+c-1,w+2*m,1,0,m+c,w+2*m,m),n.save(),n.beginPath(),n.roundRect(e.x,e.y,e.w,e.h,i),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(f,y,w,c),n.filter=`blur(${d*b}px)`,n.drawImage(ct,f-m,y-m),n.restore())}function la(n,e){let i=n.maskImage||n.webkitMaskImage;if(!i||i==="none"||!i.includes("gradient(")||dt(i,",").length!==1)return null;let d=n.maskSize||"auto",l=n.maskPosition||"0% 0%";if(d!=="auto"&&d!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(l))return null;let S=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(i)?e.w:e.h,f=i.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(w,c,m,T)=>`${S*Number(c)/100+(m==="-"?-1:1)*Number(T)}px`);if(f.includes("calc("))return null;let y=Mo(f,n.color);return y&&y.kind!=="url"?y:null}var ua=[],kn=0;function ca(n,e,i,d){let l=n.getTransform(),b=Math.max(0,Math.floor(e.x*l.a+l.e)),S=Math.max(0,Math.floor(e.y*l.d+l.f)),f=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*l.a+l.e))-b,y=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*l.d+l.f))-S;if(f<1||y<1)return;let w=ua[kn]??=[document.createElement("canvas"),document.createElement("canvas")],c=w.map(k=>(k.width=f,k.height=y,k.getContext("2d"))),[m,T]=c;if(!m||!T)return void d();m.drawImage(n.canvas,b,S,f,y,0,0,f,y),n.save(),n.beginPath(),n.rect(e.x,e.y,e.w,e.h),n.clip(),kn++;try{d()}finally{kn--,n.restore()}T.drawImage(n.canvas,b,S,f,y,0,0,f,y);try{for(let[k,B]of[[m,"destination-out"],[T,"destination-in"]])k.globalCompositeOperation=B,k.setTransform(l.a,0,0,l.d,l.e-b+e.x*l.a,l.f-S+e.y*l.d),So(k,i,e.w,e.h),k.setTransform(1,0,0,1,0,0),k.globalCompositeOperation="source-over"}catch{return}n.save(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.filter="none",n.clearRect(b,S,f,y),n.drawImage(w[0],b,S),n.globalCompositeOperation="lighter",n.drawImage(w[1],b,S),n.restore()}function da(n,e){let i=n.position!=="static",d=(i||e)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return d?[d<0?0:3,d]:[i||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function ha(n,e){if(!n||n==="none")return null;let i=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(i){let D=new Path2D;return D.addPath(new Path2D(i[1]),new DOMMatrix().translate(e.x,e.y)),D}let d=/^inset\((.*)\)$/s.exec(n);if(!d)return null;let[l,b=""]=d[1].split(/\s+round\s+/),S=(D,H)=>D.endsWith("%")?parseFloat(D)/100*H:parseFloat(D)||0,f=l.trim().split(/\s+/),y=S(f[0],e.h),w=S(f[1]??f[0],e.w),c=S(f[2]??f[0],e.h),m=S(f[3]??f[1]??f[0],e.w),T=Math.max(0,e.w-m-w),k=Math.max(0,e.h-y-c),B=new Path2D;return B.roundRect(e.x+m,e.y+y,T,k,Math.min(b?S(b.trim().split(/\s+/)[0],Math.min(T,k)):0,T/2,k/2)),B}var fa=["Top","Right","Bottom","Left"],Dt=(n,e)=>[2*n[0]-e[0],2*n[1]-e[1]],xo=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,Cn;function ma(n){if(Cn?.of===n)return Cn.is;let e;try{e=Intl.getCanonicalLocales(n)[0]}catch{}return Cn={of:n,is:e},e}function ga(n,e,i){let{origin:d,region:l,pinnedIn:b,skip:S,onStale:f,cacheKey:y=document.documentElement.className,found:w}=i,c=d.left,m=d.top,T=[],k=v=>!l||v.right>l.left&&v.left<l.right&&v.bottom>l.top&&v.top<l.bottom,B=ma(document.documentElement.lang),D=document.createRange(),H=(v,p,P=!1,L=getComputedStyle(v),ne)=>{if(S?.(v))return;let Q=L.display;if(Q==="none"||L.visibility==="hidden")return;let ee=p*Number(L.opacity);if(ee<.01)return;let ue=P||v===e?"":L.position;if(ue==="fixed"||ue==="sticky"){T.push({element:v,opacity:p}),w?.pinned.push(v);return}let ae=()=>{let K=/flex|grid/.test(Q),V=[];if(L.contentVisibility==="hidden")return;let ye=v instanceof HTMLDetailsElement&&!v.open?v.querySelector(":scope > summary"):void 0;for(let ie of v.childNodes){if(ye!==void 0&&ie!==ye)continue;if(!(ie instanceof Element)){V.push({node:ie,childStyle:null,layer:1,z:0});continue}let oe=getComputedStyle(ie),le,Pe=oe.position;if(Pe!=="fixed"&&Pe!=="sticky"&&oe.display!=="contents"&&(le=ie.getBoundingClientRect(),xo(le)||!k(le)))continue;let[Xe,He]=da(oe,K);V.push({node:ie,childStyle:oe,layer:Xe,z:He,rect:le})}V.sort((ie,oe)=>ie.layer-oe.layer||ie.z-oe.z);for(let{node:ie,childStyle:oe,rect:le}of V)oe?H(ie,ee,!1,oe,le):ie.nodeType===Node.TEXT_NODE&&(n.globalAlpha=ee,sa(n,ie,L,c,m,B,k,D))};if(Q==="contents"){ae();return}let q=ne??v.getBoundingClientRect();if(xo(q)||!k(q))return;if(w){if(P)w.touched=!0;else if(!w.loose){let K=v.style;w.loose=L.animationName!=="none"||L.backgroundImage!=="none"&&L.backgroundAttachment.includes("fixed")||!!K&&!!(K.transform||K.translate||K.rotate||K.scale)}}let re={x:q.left-c,y:q.top-m,w:q.width,h:q.height},se=ha(L.clipPath,re);se&&(n.save(),n.clip(se));try{let K=la(L,re);K?ca(n,re,K,()=>W(v,L,q,re,ee,ae,Q==="inline")):W(v,L,q,re,ee,ae,Q==="inline")}finally{se&&n.restore()}},j=(v,p,P)=>{let L=v.backgroundClip!=="text",ne=L?v.backgroundColor:"";if(L&&$t(ne)&&(n.beginPath(),n.roundRect(p.x,p.y,p.w,p.h,P()),n.fillStyle=ne,n.fill()),L&&v.backgroundImage!=="none"){let Q={...p};l&&(Q.x=Math.max(p.x,l.left-c),Q.y=Math.max(p.y,l.top-m),Q.w=Math.min(p.x+p.w,l.right-c)-Q.x,Q.h=Math.min(p.y+p.h,l.bottom-m)-Q.y);let ee=v.backgroundAttachment.includes("fixed")?{x:-c,y:-m,w:innerWidth,h:innerHeight}:p;n.save(),n.beginPath(),n.roundRect(p.x,p.y,p.w,p.h,P()),n.clip(),ra(n,v,ee,Q,f),n.restore()}if(v.borderWidth!=="0px"){let Q=fa.map(V=>({width:parseFloat(v[`border${V}Width`])||0,line:v[`border${V}Style`],color:v[`border${V}Color`]})),[ee,ue,ae,q]=Q.map(V=>V.width),re=Q.every(V=>V.width===ee&&V.line===Q[0].line&&V.color===Q[0].color),se=[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]],K=[[p.x+q,p.y+ee],[p.x+p.w-ue,p.y+ee],[p.x+p.w-ue,p.y+p.h-ae],[p.x+q,p.y+p.h-ae]];Q.forEach(({width:V,line:ye,color:ie},oe)=>{if(!(!(V>0)||ye==="none"||!$t(ie)||re&&oe>0)){if(n.save(),n.beginPath(),re)n.roundRect(p.x+V/2,p.y+V/2,p.w-V,p.h-V,ta(P(),V/2));else{let[le,Pe,Xe,He]=[se[oe],se[(oe+1)%4],K[(oe+1)%4],K[oe]];vo(P())&&(n.roundRect(p.x,p.y,p.w,p.h,P()),n.clip(),n.beginPath());for(let[et,Rt]of[Dt(le,He),Dt(Pe,Xe),Dt(Xe,Pe),Dt(He,le)])n.lineTo(et,Rt);n.clip(),n.beginPath();let Oe=[(le[0]+He[0])/2,(le[1]+He[1])/2],Ve=[(Pe[0]+Xe[0])/2,(Pe[1]+Xe[1])/2];n.moveTo(...Dt(Oe,Ve)),n.lineTo(...Dt(Ve,Oe))}n.lineWidth=V,n.strokeStyle=ie,n.setLineDash(ye==="dashed"?[4,3]:[]),n.stroke(),n.restore()}})}},W=(v,p,P,L,ne,Q,ee)=>{let ue,ae=()=>ue??=co(p,P.width,P.height),q=/blur\(([\d.]+)px\)/.exec(p.backdropFilter);q&&ia(n,L,ae(),Number(q[1])),n.globalAlpha=ne;let re=ee?v.getClientRects():void 0;if(re&&re.length>1){let K=(p.boxDecorationBreak||p.getPropertyValue("-webkit-box-decoration-break"))==="clone",V=p.direction==="rtl",ye=0;for(let oe of re)ye+=oe.width;let ie=0;for(let oe of re){let le={x:oe.left-c,y:oe.top-m,w:oe.width,h:oe.height};n.save(),n.beginPath(),n.rect(le.x,le.y,le.w,le.h),n.clip(),K||(le.x-=V?ye-ie-oe.width:ie,le.w=ye),ie+=oe.width;let Pe;j(p,le,()=>Pe??=co(p,le.w,le.h)),n.restore()}}else j(p,L,ae);if(v instanceof SVGSVGElement){oa(n,v,p.color,L,f,y);return}if(v instanceof HTMLCanvasElement){v.width&&v.height&&Nt(v)&&n.drawImage(v,L.x,L.y,L.w,L.h);return}if(v instanceof HTMLImageElement){let K=v.currentSrc||v.src;if(!K)return;let V=v.complete&&v.naturalWidth&&Nt(v,K)?v:yo(K);Bn(V,f)&&Nt(V,K)&&fo(n,V,V.naturalWidth,V.naturalHeight,L,ae(),p);return}if(v instanceof HTMLVideoElement){v.readyState>=2&&v.videoWidth&&Nt(v,v.currentSrc)&&fo(n,v,v.videoWidth,v.videoHeight,L,ae(),p);return}let se=v!==e&&p.overflow!=="visible"&&v!==document.body&&v!==document.documentElement;se&&(n.save(),n.beginPath(),n.roundRect(L.x,L.y,L.w,L.h,ae()),n.clip()),Q(),se&&n.restore()};H(e,1);for(let v=0;v<T.length;v++){if(b){let p=T[v].element.getBoundingClientRect();if(!(p.right>b.left&&p.left<b.right&&p.bottom>b.top&&p.top<b.bottom))continue}H(T[v].element,T[v].opacity,!0)}n.globalAlpha=1}function Eo(n,e,i,d,l){ga(n,e,{...l,origin:i,region:{left:i.left-d,top:i.top-d,right:i.left+i.width+d,bottom:i.top+i.height+d}})}var An=80,hn=An*1.35/120,pa=.12,ba=.35,wa={omega:8,zeta:.9},xa=100,va=80;function To(n,e,i){let d=getComputedStyle(n).borderTopLeftRadius;return d.endsWith("%")?Math.min(e,i)*parseFloat(d)/100:parseFloat(d)||0}var Ro=new WeakMap;function ko(n,e,i,d,l,b,S,f){let y=Ro.get(e);y||Ro.set(e,y=new Map);let w=y.get(i);if(!w){let c=e.cloneNode(!0);c.removeAttribute("class"),c.setAttribute("xmlns","http://www.w3.org/2000/svg"),c.setAttribute("width",String(b)),c.setAttribute("height",String(S)),c.style.color=i,w=new Image,w.onload=f,w.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(c))}`,y.set(i,w)}w.complete&&w.naturalWidth&&n.drawImage(w,d,l,b,S)}var Co=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function ya(n,e,i,d,l,b){let S=i.getBoundingClientRect(),f;try{f=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let y=w=>{if(w instanceof HTMLCanvasElement||w.hasAttribute("data-glass-highlight"))return;let c=getComputedStyle(w);if(c.display==="none"||c.visibility==="hidden")return;let m=w.getBoundingClientRect(),T=m.left-S.left,k=m.top-S.top;if(w instanceof SVGSVGElement){if(m.width<1||m.height<1)return;ko(n,w,l(c.color),T,k,m.width,m.height,b),ko(e,w,d,T,k,m.width,m.height,b);return}if(c.display!=="contents"&&m.width>1&&m.height>1){let B=Math.min(parseFloat(c.borderTopLeftRadius)||0,m.width/2,m.height/2);Co(c.backgroundColor)&&(n.beginPath(),n.roundRect(T,k,m.width,m.height,B),n.fillStyle=c.backgroundColor,n.fill());let D=parseFloat(c.borderTopWidth)||0;D>0&&c.borderTopStyle!=="none"&&Co(c.borderTopColor)&&(n.beginPath(),n.roundRect(T+D/2,k+D/2,m.width-D,m.height-D,Math.max(0,B-D/2)),n.lineWidth=D,n.strokeStyle=c.borderTopColor,n.stroke())}for(let B of w.childNodes)if(B instanceof Element)y(B);else if(B.nodeType===Node.TEXT_NODE&&B.textContent?.trim()){let D=document.createRange();D.selectNodeContents(B);let H=D.getBoundingClientRect();if(H.width<1)continue;let j=B.textContent.trim(),W=c.textTransform==="uppercase"?j.toLocaleUpperCase(f):c.textTransform==="lowercase"?j.toLocaleLowerCase(f):j;for(let[v,p]of[[n,l(c.color)],[e,d]]){v.font=`${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,v.letterSpacing=c.letterSpacing==="normal"?"0px":c.letterSpacing,v.textAlign="left",v.textBaseline="alphabetic";let P=v.measureText(W);v.fillStyle=p,v.fillText(W,H.left-S.left,H.top-S.top+(H.height-P.fontBoundingBoxAscent-P.fontBoundingBoxDescent)/2+P.fontBoundingBoxAscent)}}};y(i)}var Lo="button";function Bo(n){let e=ln(),i=document.createElement("canvas"),d=i.getContext("2d");if(!e||!d)return null;i.className="glass-canvas",i.setAttribute("aria-hidden","true"),n.prepend(i),n.classList.add("has-glass");let l=document.createElement("span");l.className="glass-highlight",l.setAttribute("aria-hidden","true"),l.dataset.glassHighlight="";let b="horizontal",S=window.matchMedia("(prefers-reduced-motion: reduce)"),f=null,y=!1,w=!1,c=!1,m=-1,T=!1,k=null,B=null,D=!1,H=!1,j=0,W=0,v=null,p=[0,0,0],P=[1,1,1],L="white",ne=[1,1,1],Q=M=>{let[N,O,z]=M.map(_=>_<=.04045?_/12.92:((_+.055)/1.055)**2.4);return .2126*N+.7152*O+.0722*z},ee=M=>{let N=e.resolveColor(M),O=Q([0,1,2].map(_=>de(ne[_],N[_],N[3]))),z=Q(ne);return(Math.max(O,z)+.05)/(Math.min(O,z)+.05)},ue=M=>ee(L)>=ee(M)?L:M,ae={x:0,v:0},q={x:0,v:0},re={x:0,v:0},se={x:0,v:0},K={x:0,v:0},V={x:0,v:0},ye={x:1,v:0},ie=M=>{ae.x=M.x,q.x=M.y,re.x=M.w,se.x=M.h,K.x=M.r??Math.min(M.w,M.h)/2,ae.v=q.v=re.v=se.v=K.v=0},oe=()=>[...n.querySelectorAll(Lo)].map(M=>{let N=n.getBoundingClientRect(),O=M.getBoundingClientRect();return{el:M,x:O.left-N.left+O.width/2,y:O.top-N.top+O.height/2,w:O.width,h:O.height}}),le=M=>M.length>=2&&Math.min(...M.map(N=>N.x+N.w/2))>Math.max(...M.map(N=>N.x-N.w/2))&&Math.max(...M.map(N=>N.y))-Math.min(...M.map(N=>N.y))>.5,Pe=()=>{if(b==="vertical"||b==="horizontal")w=b==="vertical";else{let M=n.getAttribute("aria-orientation")??n.getAttribute("data-orientation");w=M==="vertical"||M==="horizontal"?M==="vertical":le(oe())}n.style.touchAction=w?"pan-x":"pan-y"},Xe=(M,N,O,z,_)=>{if(w){let I=O.map(fe=>fe.y);return{x:z.x,y:U(N,Math.min(...I),Math.max(...I)),w:z.w,h:z.h,r:_}}let $=O.map(I=>I.x);return{x:U(M,Math.min(...$),Math.max(...$)),y:z.y,w:z.w,h:z.h,r:_}},He=(M,N,O=oe())=>{let z=w&&le(O),_=null,$=1/0;for(let I of O){let fe=w?Math.abs(I.y-N)+(z?0:Math.max(0,Math.abs(I.x-M)-I.w/2)*4):Math.abs(I.x-M)+Math.abs(I.y-N)*4;fe<$&&($=fe,_=I)}return _},Oe=()=>{y=Ve=!1,V.x=V.v=0,D=H=!1,ye.x=1,ye.v=0,v?.cancel(),v=null,f&&ie(f),delete n.dataset.glassMoving,delete n.dataset.glassTraveling,Ie.dirty=!0,setTimeout(()=>{let M=n.querySelector("[data-glass-highlight]")?.parentElement;!y&&M&&(L=getComputedStyle(M).color)},400)},Ve=!1,et=!1,Rt=()=>{y||!f||(ie(f),y=!0)},Ie={canvas:i,ctx:d,dirty:!1,visible:!1,step:(M,N)=>{if(!y||!f)return!1;if(N)return Oe(),!1;let O=f,z=k!==null||B!==null;if(z){let Le=oe(),qe=k??ae.x,We=B??q.x,Mt=He(qe,We,Le);Mt&&Le.length&&(O=Xe(qe,We,Le,Mt,f.r))}else D&&(O={x:ae.x,y:q.x,w:re.x,h:se.x,r:f.r});let _=z?Ht.drag:Ve?Ht.slide:wa,$=Fe(ae,O.x,_,M),I=Fe(q,O.y,_,M),fe=Fe(re,O.w,_,M),De=Fe(se,O.h,_,M),we=O.r!==null&&Fe(K,O.r,_,M),ze=!z&&Math.hypot(ae.x-O.x,q.x-O.y)>(w?f.h:f.w)*.06;Ve&&et&&!ze&&!c&&!D&&!H&&e.light(Ie,{brief:!0}),et=ze;let mt=c||D||Ve&&ze;!(mt||ze)||H?delete n.dataset.glassTraveling:"glassMoving"in n.dataset&&(n.dataset.glassTraveling="");let kt=Fe(V,mt?1:0,Ht.press,M),yt=Fe(ye,H?0:1,Ht.press,M);if(H&&ye.x<.02)return Oe(),!1;let st=$||I||fe||De||kt||we||yt;return!st&&!c&&!D&&!e.lit(Ie)&&Oe(),st},lens:()=>{if(!y||!f)return null;let M=U(ye.x,0,1.15);if(M<.02)return null;let N=U(V.x,-.12,1.15),O=U(V.x),z=1-O,_=16,$=Math.max(f.h,se.x),I=Math.round($*.3+6),fe=Math.round($*1.1+8),De=n.getBoundingClientRect(),we=se.x/An*M,ze=1+ba*N,mt=re.x/2*(1+pa*N)*M,kt=se.x/2*ze*M,yt=de(An*.42,62*hn,O),st=f.r===null,Le=st?999:Math.min(K.x*ze*M,mt,kt);return{left:-_,top:-I,width:n.offsetWidth+2*_,height:n.offsetHeight+I+fe,unit:we,cx:_+ae.x,cy:I+q.x,hx:mt,hy:kt,radius:Le,bodyX:0,bevel:st?yt:Math.min(yt,Le/we*1.2),band:st?void 0:yt*.35,shadow:.12*de(.55,1,O),shadowSoftness:34*hn*de(.6,1,O),shadowOffset:22*hn*de(.5,1,O),strength:O,color:p,surface:P,edgeClear:0,refraction:{paint:(qe,We)=>{qe.translate(_,I),We.translate(_,I),ya(qe,We,n,L,ue,()=>{Ie.dirty=!0,e.wake()})},refract:de(6,37,O)*hn*de(.06,1,O),magnify:.12*O,dispersion:.12*O,blurCenter:de(.35,4,z),blurEdge:de(2.2,4,z),frost:z},cursorLight:!0,pointerLight:!0,reflection:{height:$,paint:(qe,We)=>{Eo(qe,document.body,{left:De.left-_,top:De.top-I,width:n.offsetWidth+2*_,height:n.offsetHeight+I+fe},We,{skip:Mt=>Mt===i||Mt.hasAttribute("data-glass-skip"),onStale:()=>{Ie.dirty=!0,e.wake()}})}},screenX:De.left+ae.x,screenY:De.top+q.x}},drawn:()=>{!y||"glassMoving"in n.dataset||(n.dataset.glassMoving="",n.dataset.glassTraveling="")},lost:()=>{clearTimeout(j),clearTimeout(W),c=!1,m=-1,k=B=null,Oe()}},pt=()=>{let M=n.querySelector("[data-glass-highlight]"),N=M?.parentElement;if(!M||!N)return null;let O=n.getBoundingClientRect(),z=N.getBoundingClientRect();if(z.width<2||z.height<2)return null;let _=e.resolveColor(getComputedStyle(M).backgroundColor);p=[_[0],_[1],_[2]];let $=e.resolveColor(sn(n.parentElement));P=[$[0],$[1],$[2]];let I=e.resolveColor(getComputedStyle(n).backgroundColor);ne=[de($[0],I[0],I[3]),de($[1],I[1],I[3]),de($[2],I[2],I[3])];let fe=getComputedStyle(N);y||(L=fe.color);let De=To(M,z.width,z.height);(fe.overflowX!=="visible"||fe.overflowY!=="visible")&&(De=Math.max(De,To(N,z.width,z.height)));let we=z.width,ze=z.height;return{x:z.left-O.left+we/2,y:z.top-O.top+ze/2,w:we,h:ze,r:De>=Math.min(we,ze)/2-.5?null:De}},ht=M=>{let N=n.querySelector("button.on");N&&l.parentElement!==N&&N.prepend(l);let O=L,z=f,_=pt();if(!(_&&z&&Math.abs(_.x-z.x)<.5&&Math.abs(_.y-z.y)<.5&&Math.abs(_.w-z.w)<.5&&Math.abs(_.h-z.h)<.5&&_.r===z.r)){if(D&&(D=H=!1,clearTimeout(W),v?.cancel(),v=null),!M||T||!_||!z||!Ie.visible||S.matches){f=_,y&&!c&&Oe();return}L=O,Rt(),f=_,e.wake()}};ht(!1);let bt=0,he=0,wt=!1,xt=!1,Yt=M=>M.clientX-n.getBoundingClientRect().left,$e=M=>M.clientY-n.getBoundingClientRect().top,rt=()=>{if(j=0,!c||y||!f||!Ie.visible)return;let M=oe();if(!M.length)return;let N=k??bt,O=B??he,z=He(N,O,M);if(!z)return;ie(Xe(N,O,M,z,f.r)),ye.x=ye.v=0,V.x=1,V.v=0,D=y=!0,k=N,B=O;let _=n.querySelector("[data-glass-highlight]");v=_?.animate([{opacity:getComputedStyle(_).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,e.wake()},ft=()=>{W=0,!(!D||c)&&(H=!0,v?.reverse(),e.wake())},E=M=>{if(M.pointerId!==m)return;let N=Yt(M),O=$e(M);!wt&&Math.abs(w?O-he:N-bt)<4||(wt=!0,w?B=O:k=N,j&&(clearTimeout(j),rt()),e.wake())},vt=M=>{if(M.pointerId===m){if(m=-1,removeEventListener("pointermove",E),removeEventListener("pointerup",vt),removeEventListener("pointercancel",vt),clearTimeout(j),j=0,c=!1,wt&&(Ve=!0,xt=!0,setTimeout(()=>xt=!1)),wt&&(k!==null||B!==null)&&M.type==="pointerup"){let N=He(k??ae.x,B??q.x);N&&!N.el.querySelector("[data-glass-highlight]")?(N.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),N.el.click()):D=!1}D&&(M.type==="pointercancel"?ft():W=window.setTimeout(ft,va)),k=B=null,e.wake()}},fn=M=>{if(T=!1,M.button!==0||m!==-1||S.matches||!f||!Ie.visible)return;let N=M.target instanceof Element?M.target.closest(Lo):null;if(!N)return;clearTimeout(j),clearTimeout(W),H&&Oe(),Pe(),y||(f=pt()??f),c=!0,Ve=!1,m=M.pointerId,wt=!1,bt=Yt(M),he=$e(M),!y&&!N.querySelector("[data-glass-highlight]")&&!N.matches(':disabled, [aria-disabled="true"], [data-disabled]')?j=window.setTimeout(rt,xa):Rt(),addEventListener("pointermove",E),addEventListener("pointerup",vt),addEventListener("pointercancel",vt),e.wake()},qt=()=>{T=!0},Ye=M=>{m!==-1&&M.preventDefault()};return n.addEventListener("click",M=>xt&&M.isTrusted&&M.stopPropagation(),{capture:!0}),n.addEventListener("pointerdown",fn),n.addEventListener("keydown",qt,{capture:!0}),n.addEventListener("dragstart",Ye),Pe(),new IntersectionObserver(([M])=>{Ie.visible=M.isIntersecting}).observe(n),new ResizeObserver(()=>{Pe(),y||ht(!1)}).observe(n),e.add(Ie),document.fonts?.ready.then(()=>!y&&ht(!1)),()=>ht(!0)}window.Glass={segmentedLens:Bo,rangeLens:uo};})();
