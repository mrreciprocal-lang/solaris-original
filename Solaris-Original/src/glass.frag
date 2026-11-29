#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uWorld;
uniform vec2 uView, uOrigin, uPixel, uCover, uHalf;
uniform float uAim, uHover, uPress, uImpulse, uLobeX, uLobe;
uniform float uThickness, uRefraction, uTint, uIridescence, uTension, uWeight;
uniform vec3 uColor;
uniform float uPlop;
uniform vec4 uPlopShape, uPlopExtra;

float bell(float x) { return exp(-x * x); }

float roundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
}

float smoothUnion(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.) / k;
    return min(a, b) - h * h * k * .25;
}

float daughterField(vec2 p) {
        vec2 a = uPlopShape.xy;
        vec2 r = max(uPlopShape.zw, vec2(1.));
        vec2 q = p - a;
        // Slight lopsided crown; the final body is a broad bean, not a flat rectangle.
        q.y += uPlopExtra.w * r.y * sin(q.x / r.x * 3.3 + .6);
        float wide=smoothstep(1.4,2.2,r.x/r.y);
        q.y += wide*9.*bell(q.x/(r.x*.37))*smoothstep(-.1,.55,q.y/r.y);
        // Smooth superellipse, fuller shoulders and flatter landing heel.
        float exponent=mix(2.,2.35,smoothstep(1.5,2.7,r.x/r.y));
        vec2 a0=abs(q/r);
        float k=pow(pow(a0.x,exponent)+pow(a0.y,exponent),1./exponent);
        vec2 grad=pow(max(a0,vec2(.0001)),vec2(exponent-1.))/r;
        float blob=(k-1.)*pow(max(k,.001),exponent-1.)/max(length(grad),.0001);
        if(k<.02) blob=-min(r.x,r.y);
        blob=-smoothUnion(-blob, q.y+r.y*.94, 3.);
    return blob;
}
float field(vec2 p) {
    float x = p.x / uHalf.x;
    float distanceToAim = p.x - uAim;
    float gather = bell(distanceToAim / mix(59., 41., uTension));
    float returnFlow = bell(distanceToAim / 104.);
    float local = 11. * uHover - 14. * uPress + 8. * uImpulse;
    float amount = clamp(uLobe, 0., 1.12);
    float draw = smoothstep(0., .38, amount);
    float drain = draw * (2.8 + 4. * bell((p.x - uLobeX) / 84.));
    float widthBias = 3.7 * sin(3.2 * x + .55) + 2.3 * cos(7. * x - .65);
    float center = 2.7 * sin(4.6 * x - .9) - (4. + 3. * uWeight) * (1. - x * x);
    center += local * gather * .56;
    float halfHeight = uHalf.y + widthBias + local * (gather - .48 * returnFlow) * .46 - drain;
    if(uPlop>.5) {
      float near=bell((p.x-uPlopExtra.x)/46.);
      float shoulders=bell((abs(p.x-uPlopExtra.x)-65.)/35.);
      halfHeight += uPlopExtra.z*(-.27*near + .12*shoulders);
      center += uPlopExtra.z*.08*near;
    }
    float body = roundedBox(vec2(p.x + 1.9 * p.y / uHalf.y, p.y - center),
                            vec2(uHalf.x, halfHeight), halfHeight * .91);
    if(uPlop > .5) {
        vec2 a=uPlopShape.xy;
        float blob=daughterField(p);
        // Neck is a tapered capsule extending from the originating material.
        float neckR = uPlopExtra.y;
        if(neckR>.05) {
            vec2 start=vec2(uPlopExtra.x,0.);
            vec2 v=a-start;
            float h=clamp(dot(p-start,v)/max(dot(v,v),.01),0.,1.);
            float neck=length(p-start-h*v)-mix(neckR,neckR*.65,h);
            blob=smoothUnion(blob,neck,max(2.,neckR*.6));
            return smoothUnion(body,blob,max(1.,neckR*.55));
        }
        return min(body,blob);
    }
    if (draw < .001) return body;

    float lift = smoothstep(.03, .99, amount);
    float radius = 31. * sqrt(draw);
    float rise = mix(19., 81., lift) + 38. * max(amount - 1., 0.);
    vec2 q = p - vec2(uLobeX + 13. * lift, rise);
    q.x -= q.y * (.12 + .14 * (1. - lift));
    q *= vec2(mix(.85, 1.02, lift), mix(1.09, .94, lift));
    float drop = length(q) - radius;
    float neck = mix(32., 13., lift) * mix(1.35, .84, uTension);
    return mix(body, smoothUnion(body, drop, neck), draw);
}

vec3 scene(vec2 p, float lod) {
    vec2 uv = (p / uView - .5) * uCover + .5;
    return textureLod(uWorld, uv, lod).rgb;
}

vec3 toSrgb(vec3 color) {
    color = max(color, 0.);
    return mix(12.92 * color, 1.055 * pow(color, vec3(1. / 2.4)) - .055,
               step(vec3(.0031308), color));
}

void main() {
    vec2 p = gl_FragCoord.xy * uPixel + uOrigin;
    vec2 q = (gl_FragCoord.xy - vec2(.5)) * uPixel - uHalf - vec2(43., 64.);
    float d = field(q);
    float separateD=daughterField(q);
    vec2 slope = vec2(dFdx(d), dFdy(d)) / uPixel;
    vec2 frontSlope=vec2(dFdx(separateD),dFdy(separateD))/uPixel;
    float aa = max(.45, fwidth(d) * .66);
    float coverage = 1. - smoothstep(-aa, aa, d);
    // Projected daughter is in FRONT of the parent even if their silhouettes overlap.
    // Keep its independent optical shoulder instead of erasing it via a union.
    float front=(uPlop>.5&&uPlopExtra.y<.1)?1.-smoothstep(-1.,1.,separateD):0.;
    d=mix(d,separateD,front);
    slope=mix(slope,frontSlope,front);
    float shadow = .29 * bell(max(d - 3., 0.) / 14.) *
                   mix(.38, 1., smoothstep(2., 17., -q.y - uHalf.y));
    if(uPlop>.5 && uPlopExtra.y<.1) {
        float ground=-64.*min(min(1.,uHalf.x/265.),(uOrigin.y+uHalf.y+64.-12.)/64.);
        float height=max(0.,uPlopShape.y-uPlopShape.w-ground);
        float contact=bell((q.x-uPlopShape.x)/(uPlopShape.z*.85+2.))*bell((q.y-ground)/(5.+height*.15));
        shadow=max(shadow,contact*.48*exp(-height/120.));
    }
    if (coverage <= 0.) {
        outColor = vec4(.016, .012, .044, shadow);
        return;
    }

    // Circular shoulder blended into a shallow lens. The shaded path stays in CSS pixels.
    float inset = max(-d, .16);
    float shoulder = 9. + uThickness * .69;
    float arc = clamp(1. - inset / shoulder, 0., 1.);
    float curve = sqrt(max(1. - arc * arc, .024));
    float rimSlope = (uThickness / shoulder) * arc / curve;
    float crown = .16 * exp(-inset / 26.);
    float daughter=0.;
    vec2 rel=(q-uPlopShape.xy)/max(uPlopShape.zw,vec2(1.));
    if(uPlop>.5) daughter=1.-smoothstep(-3.,1.,separateD);
    vec2 bulge=rel*.95;
    float radial=min(length(rel),.995);
    vec3 solidN=normalize(vec3(bulge,sqrt(max(.014,1.-radial*radial))));
    vec3 n = normalize(mix(vec3(slope * (rimSlope + crown), 1.),solidN,daughter*.91));
    float cosView = n.z;
    float path = (3. + uThickness * curve + daughter*24.*sqrt(max(0.,1.-radial*radial))) / mix(.74, 1., cosView);

    vec3 sight = vec3(0., 0., -1.);
    vec3 ray = refract(sight, n, 1. / 1.49);
    vec2 bend = ray.xy / max(.4, -ray.z) * (path + 22.) * uRefraction;
    float spread = (.029 + .052 * uIridescence) * (1. - cosView);
    float scatter = uTint * smoothstep(.06, .92, curve) * .8;
    vec2 projected = p + bend;
    vec3 straight = scene(projected, scatter);
    vec3 transmitted = vec3(scene(projected + bend * spread, scatter).r, straight.g,
                            scene(projected - bend * spread, scatter).b);
    vec3 extinction = vec3(.36, .23, .27) + 2.0 * uTint * (1.08 - uColor);
    vec3 glass = transmitted * exp(-extinction * path / 28.);

    // Internal reflection, colored by the actual scene and two broad directional sources.
    float fresnel = .041 + .959 * pow(1. - cosView, 5.);
    vec2 reflected = reflect(sight, n).xy;
    vec3 environment = scene(p + reflected * 82. + vec2(-9., 54.), 3.2);
    float west = bell((q.x + uHalf.x * .52) / (uHalf.x * .40));
    float east = bell((q.x - uHalf.x * .55) / (uHalf.x * .46));
    float top = max(n.y, 0.);
    float bottom = max(-n.y, 0.);
    float light = max(dot(n, normalize(vec3(-.37, .64, .71))), 0.);
    float counter = max(dot(n, normalize(vec3(.48, -.64, .64))), 0.);
    float pearl = .5 + .5 * sin(3.2 * n.y - 4.5 * n.x + inset * .14 + q.x * .013);
    vec3 warm = mix(vec3(1., .84, .65), vec3(1., .38, .62), pearl * uIridescence);
    vec3 cool = mix(vec3(.53, .88, 1.), vec3(.36, .41, 1.), pearl * uIridescence);
    glass = glass * (1. - fresnel * .76) + environment * (fresnel * .82 + .055);
    glass += pow(light, 49.) * (.08 + .70 * west) * warm;
    glass += pow(counter, 44.) * (.06 + .49 * east) * cool;

    // Bright internal folds are offset from the crest so the edge reads as thick glass.
    float crease = bell((inset - 2.7) / 1.8);
    float ribbon = bell((inset - 7.5 - 2.7 * sin(q.x * .028)) / 2.9);
    float crest = bell((inset - .75) / .95);
    vec3 caustic = top * warm * (.12 + .46 * east) + bottom * cool * (.12 + .47 * west);
    glass *= 1. - crease * .26;
    glass += ribbon * caustic * (.38 + .62 * uIridescence);
    float shoulderLight = bell((q.x + uHalf.x * .25) / (uHalf.x * .19));
    float heelLight = bell((q.x - uHalf.x * .46) / (uHalf.x * .23));
    float gatherLight = bell((q.x - uAim) / 44.) * max(0., uHover - .6 * uPress);
    glass += crest * (.019 + .37 * top * shoulderLight + .40 * bottom * heelLight +
                      .24 * top * gatherLight) * mix(warm, cool, bottom);
    glass += pow(light, 22.) * .25 * top * (heelLight + gatherLight) * warm;
    glass += pow(counter, 25.) * .23 * bottom * shoulderLight * cool;
    glass += pow(max(dot(n, normalize(vec3(-.67, .34, .66))), 0.), 57.) *
             .31 * bell((q.x + uHalf.x * .82) / (uHalf.x * .18)) * vec3(.59, .86, 1.);
    glass += uColor * (.006 + .017 * uTint) * curve;
    if(uPlop>.5) {
      // Local spectral fullness; no uniform neon outline.
      float glow=exp(-dot(rel-vec2(.02,-.64),rel-vec2(.02,-.64))*6.);
      // A warm heel and cool sky reflection give the mass a three-dimensional interior.
      vec3 bodyTint=vec3(.37,.07,.31)*(.45+.55*uIridescence);
      float rim=pow(1.-cosView,2.4);
      float shoulder=pow(max(dot(n,normalize(vec3(-.38,.55,.75))),0.),32.);
      float lower=pow(max(dot(n,normalize(vec3(.10,-.62,.77))),0.),22.);
      glass = mix(glass,glass*.32+bodyTint*.65,daughter*.82);
      float rimLight=bell((max(-separateD,0.)-3.0)/2.0);
      float upper=smoothstep(-.1,.7,rel.y);
      glass += daughter*rimLight*mix(vec3(.62,.09,.29),vec3(.06,.42,.80),upper)*.85;
      glass += daughter*(glow*vec3(.75,.15,.035)+shoulder*vec3(.22,.67,1.)+lower*vec3(1.,.42,.20)+rim*vec3(.14,.055,.24));
    }

    float alpha = coverage + (1. - coverage) * shadow;
    vec3 composite = (coverage * toSrgb(glass) +
                      (1. - coverage) * shadow * vec3(.016, .012, .044)) / alpha;
    outColor = vec4(clamp(composite, 0., 1.), alpha);
}
