#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uWorld;
uniform vec2 uView, uOrigin, uPixel, uCover, uHalf;
uniform float uAim, uHover, uPress, uImpulse, uLobeX, uLobe;
uniform float uThickness, uRefraction, uTint, uIridescence, uTension, uWeight;
uniform vec3 uColor;

float bell(float x) { return exp(-x * x); }

float roundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
}

float smoothUnion(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.) / k;
    return min(a, b) - h * h * k * .25;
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
    float body = roundedBox(vec2(p.x + 1.9 * p.y / uHalf.y, p.y - center),
                            vec2(uHalf.x, halfHeight), halfHeight * .91);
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
    vec2 q = (gl_FragCoord.xy - vec2(.5)) * uPixel - uHalf - vec2(43., 39.);
    float d = field(q);
    vec2 slope = vec2(dFdx(d), dFdy(d)) / uPixel;
    float aa = max(.45, fwidth(d) * .66);
    float coverage = 1. - smoothstep(-aa, aa, d);
    float shadow = .29 * bell(max(d - 3., 0.) / 14.) *
                   mix(.38, 1., smoothstep(2., 17., -q.y - uHalf.y));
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
    vec3 n = normalize(vec3(slope * (rimSlope + crown), 1.));
    float cosView = n.z;
    float path = (3. + uThickness * curve) / mix(.74, 1., cosView);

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

    float alpha = coverage + (1. - coverage) * shadow;
    vec3 composite = (coverage * toSrgb(glass) +
                      (1. - coverage) * shadow * vec3(.016, .012, .044)) / alpha;
    outColor = vec4(clamp(composite, 0., 1.), alpha);
}
