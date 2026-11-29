import {spring, clamp} from './physics.mjs';
import {plopPose, PLOP_DURATION} from './plop.mjs';

const byId = id => document.getElementById(id);
const canvas = byId('scene');
const backdrop = byId('backdrop');
const dock = byId('dock');
const status = byId('status');
const worldPicker = byId('world');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const defaults = {
  thickness: 29, refraction: 1.22, tint: .32, iridescence: .72,
  tension: .62, weight: .67, bounce: .71,
};
const settings = {...defaults};
const materialUniforms = ['Thickness', 'Refraction', 'Tint', 'Iridescence', 'Tension', 'Weight'];
const controls = [
  ['thickness', 'Glass thickness', 6, 42, 1],
  ['refraction', 'Refraction', 0, 3, .01],
  ['tint', 'Tint / absorption', 0, 1, .01],
  ['iridescence', 'Iridescence', 0, 1, .01],
  ['tension', 'Surface tension', 0, 1, .01],
  ['weight', 'Weight', 0, 1, .01],
  ['bounce', 'Rebound', 0, 1, .01],
];
const worlds = {
  aurora: [.95, .98, .87], radiance: [.59, 1, .92],
  euphoria: [.71, .87, 1], nocturne: [.61, .73, 1], grid: [.91, .96, 1],
};
const icons = [
  ['Start', '#69e7d6', `<rect x="6" y="6" width="13" height="13" rx="3"/>
    <rect x="21" y="6" width="13" height="13" rx="3"/>
    <rect x="6" y="21" width="13" height="13" rx="3"/>
    <rect x="21" y="21" width="13" height="13" rx="3"/>`],
  ['Files', '#ffd56c', `<path d="M4 11Q4 8 7 8h10l4 4h12q3 0 3 3v17q0 3-3 3H7q-3 0-3-3z"/>`],
  ['Network', '#58c9fb', `<circle cx="20" cy="20" r="15"/>
    <ellipse cx="20" cy="20" rx="7" ry="15" fill="none" stroke="#e8ffff"/>
    <path d="M5 20h30M8 12h24M8 28h24" stroke="#e8ffff" fill="none"/>`],
  ['Music', '#f0a3ff', `<path d="M15 12v16c-9-3-12 7-3 8 5 0 7-3 7-6V16l11-4v11c-9-2-12 7-3 8 5 0 7-3 7-6V4z"/>`],
  ['Media', '#a99bff', `<rect x="4" y="6" width="32" height="28" rx="7"/>
    <path d="M16 13l12 7-12 7z" fill="#fff"/>`],
  ['Games', '#d0c9ff', `<path d="M10 11h20c5 0 9 13 7 20-1 5-8 0-12-6H15c-4 6-11 11-12 6-2-7 2-20 7-20z"/>
    <path d="M8 19h10m-5-5v10" stroke="#26324a" stroke-width="2"/>`],
  ['Settings', '#c3cfff', `<path d="M17 3h6l2 5 5 2 5-1 3 6-4 4v4l4 4-3 6-5-1-5 2-2 4h-6l-2-4-5-2-5 1-3-6 4-4v-4l-4-4 3-6 5 1 5-2z"/>
    <circle cx="20" cy="20" r="7" fill="#27384c"/>`],
];

const oscillator = () => ({x: 0, v: 0});
const hover = oscillator();
const press = oscillator();
const impulse = oscillator();
const lift = oscillator();
const aim = oscillator();
let reduced = motionPreference.matches;
let motionOverride = false;
let lifted = false;
let lastAnchor = 3;
let lobeAnchor = 3;
let pointerX = null;
let keyboardButton = null;
let activeButton = null;
let heldPointer = null;
let drag = null;
let dragOffset = 0;
let geometry;
let layoutDirty = true;
let dirty = true;
let frameId = 0;
let lastFrame = 0;
let draws = 0;
let callbacks = 0;
let surfacePixels = 0;
let plop = null;
let plopTime = 0;
let pose = null;
const stage = document.createElement('div');
stage.id = 'plop-face';
stage.setAttribute('aria-hidden','true');
document.body.append(stage);
function clearPlop() {
  plop=null; pose=null; plopTime=0; stage.replaceChildren();
  for(const b of buttons) { b.classList.remove('plop-origin'); b.style.removeProperty('--neighbor'); b.style.removeProperty('--squish'); }
}
function beginPlop(i) {
  if(reduced || !renderer?.ready) return;
  if(plop===i && plopTime>=.89) { clearPlop(); invalidate(); return; }
  clearPlop(); plop=i; plopTime=0;
  const b=buttons[i]; stage.innerHTML=b.innerHTML.replaceAll(`icon${i}`,`plopIcon${i}`);
  stage.style.setProperty('--icon-color', b.style.getPropertyValue('--icon-color'));
  b.classList.add('plop-origin');
  invalidate();
}
function applyPose() {
  if(plop===null || !pose) return;
  const [dx,y,rx,ry,neck,push,asym]=pose;
  const scale=Math.min(1,geometry.half[0]/265,(geometry.origin[1]+geometry.half[1]+64-12)/64);
  const anchor=geometry.anchors[plop];
  const sx=clamp(dx*scale,-geometry.half[0]+rx*scale-anchor,geometry.half[0]-rx*scale-anchor);
  pose=[sx,y*scale,rx*scale,ry*scale,neck*scale,push*scale,asym];
  stage.style.left=`${geometry.centerX+anchor+sx}px`;
  stage.style.top=`${innerHeight-geometry.origin[1]-geometry.half[1]-64-pose[1]}px`;
  stage.style.transform=`translate(-50%,-50%) scale(${clamp(ry*scale/27,.74,1.22)})`;
  for(let i=0;i<buttons.length;i++) {
    const d=i-plop; const shift=d===0?0:Math.sign(d)*pose[5]*Math.exp(-Math.max(0,Math.abs(d)-1)*.85);
    buttons[i].style.setProperty('--neighbor',`${shift}px`);
    buttons[i].style.setProperty('--squish',String(d===0?1:1-Math.min(.24,Math.abs(shift)/180)));
  }
}

const buttons = icons.map(([name, color, paths], i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dock-control';
  button.setAttribute('aria-label', name);
  button.style.setProperty('--icon-color', color);
  button.innerHTML = `<span class="glyph"><svg viewBox="0 0 40 40" aria-hidden="true">
    <defs><linearGradient id="icon${i}" x1="16%" y1="0%" x2="68%" y2="100%">
      <stop stop-color="#fff"/><stop offset=".35" stop-color="${color}"/>
      <stop offset="1" stop-color="${color}" stop-opacity=".72"/>
    </linearGradient></defs>
    <g fill="url(#icon${i})" stroke="#fff" stroke-opacity=".46" stroke-width=".7">${paths}</g>
    </svg></span><span class="dock-label">${name}</span>`;
  button.addEventListener('click', () => {
    lastAnchor = i;
    byId('message').textContent = `${name} selected`;
    if (!reduced) { impulse.v = Math.min(33, impulse.v + 30); beginPlop(i); }
    invalidate();
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) keyboardButton = button;
    invalidate();
  });
  button.addEventListener('blur', () => {
    if (keyboardButton === button) keyboardButton = null;
    if (activeButton === button && heldPointer === null) setPressed(null);
    invalidate();
  });
  button.addEventListener('keydown', event => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      keyboardButton = button;
      setPressed(button);
    }
  });
  button.addEventListener('keyup', event => {
    if (event.key === ' ' || event.key === 'Enter') setPressed(null);
  });
  dock.append(button);
  return button;
});

for (const [key, label, min, max, step] of controls) {
  const row = document.createElement('label');
  row.innerHTML = `<span>${label}</span><output for="${key}">${settings[key]}</output>
    <input id="${key}" aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}" value="${settings[key]}">`;
  const input = row.querySelector('input');
  const output = row.querySelector('output');
  input.oninput = () => {
    settings[key] = Number(input.value);
    output.value = input.value;
    invalidate();
  };
  byId('sliders').append(row);
}

function invalidate(layout = false) {
  layoutDirty ||= layout;
  dirty = true;
  wake();
}

function wake() {
  if (!frameId && !document.hidden && renderer?.ready) frameId = requestAnimationFrame(frame);
}

function setPressed(button) {
  activeButton?.classList.remove('depressed');
  activeButton = button;
  activeButton?.classList.add('depressed');
  invalidate();
}

function setReduced(value) {
  reduced = value;
  if(value) clearPlop();
  document.body.classList.toggle('reduce-motion', value);
  byId('pause').setAttribute('aria-pressed', String(value));
  invalidate();
}

function setLift(value) {
  if(value) clearPlop();
  if (value && lift.x < .015) lobeAnchor = lastAnchor;
  lifted = value;
  byId('merge').setAttribute('aria-pressed', String(value));
  byId('merge').textContent = value ? 'Return lobe' : 'Lift lobe';
  invalidate();
}

byId('pause').onclick = () => {
  motionOverride = true;
  setReduced(!reduced);
};
motionPreference.addEventListener('change', event => {
  if (!motionOverride) setReduced(event.matches);
});
byId('merge').onclick = () => setLift(!lifted);
byId('reset').onclick = () => {
  for (const [key] of controls) {
    const input = byId(key);
    input.value = defaults[key];
    input.oninput();
  }
  clearPlop();
  dragOffset = 0;
  dock.style.setProperty('--drag-x', '0px');
  setLift(false);
  invalidate(true);
};

function offsetLimit() {
  return Math.max(0, (innerWidth - dock.offsetWidth) / 2 - 12);
}

dock.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'touch') {
    pointerX = event.clientX;
    invalidate();
  }
});
dock.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' && heldPointer !== event.pointerId) return;
  pointerX = event.clientX;
  if (drag?.id === event.pointerId) {
    dragOffset = clamp(event.clientX - drag.start, -drag.limit, drag.limit);
    dock.style.setProperty('--drag-x', `${dragOffset}px`);
    invalidate(true);
    return;
  }
  invalidate();
});
dock.addEventListener('pointerleave', () => {
  if (drag) return;
  pointerX = null;
  invalidate();
});
dock.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || heldPointer !== null) return;
  const button = event.target.closest('.dock-control');
  heldPointer = event.pointerId;
  pointerX = event.clientX;
  if (button) {
    lastAnchor = buttons.indexOf(button);
    setPressed(button);
  } else {
    drag = {id: event.pointerId, start: event.clientX - dragOffset, limit: offsetLimit()};
    dock.setPointerCapture(event.pointerId);
    dock.classList.add('dragging');
    invalidate();
  }
});

function releasePointer(event) {
  if (event.pointerId !== heldPointer) return;
  heldPointer = null;
  drag = null;
  dock.classList.remove('dragging');
  const inside = document.elementFromPoint(event.clientX, event.clientY)?.closest('#dock');
  if (!inside || event.pointerType === 'touch' || event.type === 'pointercancel') pointerX = null;
  setPressed(null);
}
window.addEventListener('pointerup', releasePointer);
window.addEventListener('pointercancel', releasePointer);
dock.addEventListener('lostpointercapture', releasePointer);
window.addEventListener('blur', () => {
  heldPointer = null;
  pointerX = null;
  drag = null;
  dock.classList.remove('dragging');
  setPressed(null);
});
function resize() {
  const limit = offsetLimit();
  dragOffset = clamp(dragOffset, -limit, limit);
  if (drag) drag.limit = limit;
  dock.style.setProperty('--drag-x', `${dragOffset}px`);
  invalidate(true);
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(dock);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frameId);
    frameId = lastFrame = 0;
  } else {
    invalidate(true);
  }
});

const vertex = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

let renderer;
let gl;
let fragmentSource;
let sceneRequest = 0;
let sceneData;
let contextLost = false;

function shader(type, source) {
  const handle = gl.createShader(type);
  gl.shaderSource(handle, source);
  gl.compileShader(handle);
  if (!gl.getShaderParameter(handle, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(handle);
    gl.deleteShader(handle);
    throw new Error(log);
  }
  return handle;
}

function initialize() {
  const program = gl.createProgram();
  let vs, fs;
  try {
    vs = shader(gl.VERTEX_SHADER, vertex);
    fs = shader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const locations = {};
  for (const key of [
    'World', 'View', 'Origin', 'Pixel', 'Cover', 'Half', 'Aim', 'Hover', 'Press',
    'Impulse', 'LobeX', 'Lobe', 'Thickness', 'Refraction', 'Tint', 'Iridescence',
    'Tension', 'Weight', 'Color', 'Plop', 'PlopShape', 'PlopExtra',
  ]) locations[key] = gl.getUniformLocation(program, 'u' + key);
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(locations.World, 0);
  renderer = {texture, locations, ready: false};
  if (sceneData) uploadScene();
}

function fallback(message, error) {
  if (error) console.error(error);
  renderer = null;
  cancelAnimationFrame(frameId);
  frameId = lastFrame = 0;
  document.body.classList.add('fallback');
  status.textContent = message;
}

function uploadScene() {
  gl.bindTexture(gl.TEXTURE_2D, renderer.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, sceneData.image);
  gl.generateMipmap(gl.TEXTURE_2D);
  const error = gl.getError();
  if (error) throw Error(`Texture upload failed (WebGL error ${error})`);
  renderer.ready = true;
  status.textContent = 'WebGL2 ready';
  invalidate(true);
}

function makeGrid() {
  const grid = document.createElement('canvas');
  grid.width = 1440;
  grid.height = 900;
  const ctx = grid.getContext('2d');
  ctx.fillStyle = '#151f32';
  ctx.fillRect(0, 0, grid.width, grid.height);
  for (let y = 0; y < grid.height; y += 24) {
    for (let x = 0; x < grid.width; x += 24) {
      ctx.fillStyle = ((x + y) / 24) % 2 ? '#233249' : '#344968';
      ctx.fillRect(x + .5, y + .5, 23, 23);
    }
  }
  for (let x = 48; x < grid.width; x += 96) {
    ctx.fillStyle = x % 192 === 48 ? '#83dfd1' : '#dd9cb8';
    ctx.fillRect(x, 0, 2, grid.height);
  }
  return grid.toDataURL();
}

let gridUrl;
async function loadWorld(name) {
  const request = ++sceneRequest;
  const src = name === 'grid' ? gridUrl ??= makeGrid() : `assets/worlds/${name}.jpg`;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    if (request !== sceneRequest) return;
    sceneData = {name, image};
    backdrop.style.backgroundImage = `url("${src}")`;
    if (renderer) uploadScene();
  } catch (error) {
    if (request !== sceneRequest) return;
    console.error(error);
    worldPicker.value = sceneData?.name ?? 'euphoria';
    byId('message').textContent = 'Could not load the selected backdrop';
    if (renderer && sceneData) {
      try {
        uploadScene();
      } catch (uploadError) {
        fallback('Static fallback', uploadError);
      }
    }
  }
}

worldPicker.onchange = () => loadWorld(worldPicker.value);
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  contextLost = true;
  fallback('Context lost · restoring');
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  if (!fragmentSource) return;
  try {
    initialize();
  } catch (error) {
    fallback('Static fallback', error);
  }
});

function layout() {
  const r = dock.getBoundingClientRect();
  const half = [r.width * .5 + 8, r.height * .5 + 4];
  const centerX = r.left + r.width * .5;
  const centerY = r.top + r.height * .5;
  const left = centerX - half[0] - 43;
  const bottom = centerY + half[1] + 64;
  const width = Math.ceil(2 * half[0] + 86);
  const height = Math.ceil(half[1] + 209);
  const dpr = Math.min(devicePixelRatio, 1.75);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  canvas.style.transform = `translate(${left}px,${bottom - height}px)`;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const {image} = sceneData;
  const ratio = innerWidth / innerHeight;
  const imageRatio = image.naturalWidth / image.naturalHeight;
  geometry = {
    half, centerX,
    origin: [left, innerHeight - bottom],
    pixel: [width / pixelWidth, height / pixelHeight],
    cover: [Math.min(1, ratio / imageRatio), Math.min(1, imageRatio / ratio)],
    anchors: buttons.map(button => {
      const box = button.getBoundingClientRect();
      return box.left + box.width * .5 - centerX;
    }),
  };
  layoutDirty = false;
}

function step(state, target, dt, options, positionEpsilon = .001, velocityEpsilon = .03) {
  if (!reduced) spring(state, target, dt, options);
  if (reduced || (Math.abs(state.x - target) < positionEpsilon && Math.abs(state.v) < velocityEpsilon)) {
    state.x = target;
    state.v = 0;
    return false;
  }
  return true;
}

function draw(amount) {
  const {locations} = renderer;
  const float = (key, value) => gl.uniform1f(locations[key], value);
  const vector = (key, x, y) => gl.uniform2f(locations[key], x, y);
  const rows = canvas.height;
  gl.viewport(0, 0, canvas.width, canvas.height);
  // Clear previously occupied pixels even when the lobe has moved back into the dock.
  gl.disable(gl.SCISSOR_TEST);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, 0, canvas.width, rows);
  vector('View', innerWidth, innerHeight);
  vector('Origin', ...geometry.origin);
  vector('Pixel', ...geometry.pixel);
  vector('Cover', ...geometry.cover);
  vector('Half', ...geometry.half);
  float('Aim', aim.x);
  float('Hover', clamp(hover.x, -.12, 1.15));
  float('Press', clamp(press.x, -.13, 1.12));
  float('Impulse', clamp(impulse.x, -.28, .68));
  float('Lobe', amount);
  float('LobeX', geometry.anchors[lobeAnchor]);
  float('Plop', plop===null?0:1);
  const v=pose??[0,0,0,0,0,0,0];
  gl.uniform4f(locations.PlopShape, (plop===null?0:geometry.anchors[plop])+v[0],v[1],v[2],v[3]);
  gl.uniform4f(locations.PlopExtra, plop===null?0:geometry.anchors[plop],v[4],v[5],v[6]);
  for (const key of materialUniforms) float(key, settings[key.toLowerCase()]);
  gl.uniform3fv(locations.Color, worlds[sceneData.name]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  surfacePixels = canvas.width * rows;
  draws++;
  document.body.classList.remove('fallback');
}

function frame(now) {
  frameId = 0;
  if (!renderer?.ready || document.hidden) return;
  callbacks++;
  if (layoutDirty) layout();
  const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, .05) : 1 / 120;
  lastFrame = now;
  const response = {frequency: 7.9 - settings.weight * 3.1, damping: 1.02 - settings.bounce * .50};
  const target = pointerX === null
    ? geometry.anchors[buttons.indexOf(keyboardButton)]
    : clamp(pointerX - geometry.centerX, -geometry.half[0] + 16, geometry.half[0] - 16);
  const active = target !== undefined;
  if (active && hover.x === 0 && !hover.v && !press.x) aim.x = target;
  const scrolling = step(aim, target ?? aim.x, dt, {frequency: 12, damping: .9}, .12, 2);
  const hovering = step(hover, active ? 1 : 0, dt, response);
  const pressing = step(press, activeButton ? 1 : 0, dt, {frequency: 10, damping: .77});
  const pulsing = step(impulse, 0, dt, {frequency: 6.5, damping: .59});
  const lifting = step(lift, lifted ? 1 : 0, dt, {
    frequency: response.frequency * .66, damping: response.damping + .05,
  });
  if(plop!==null) {
    plopTime=Math.min(PLOP_DURATION,plopTime+dt);
    pose=plopPose(plopTime,settings.bounce,settings.weight);
    applyPose();
  }
  draw(clamp(lift.x, 0, 1.12));
  dirty = false;
  if (scrolling || hovering || pressing || pulsing || lifting || (plop!==null && plopTime<PLOP_DURATION)) wake();
  else lastFrame = 0;
}

window.__solarisDiagnostics = Object.freeze({
  snapshot: () => ({draws, callbacks, surfacePixels, pending: Boolean(frameId), dirty,
    hover: hover.x, press: press.x, lift: lift.x, plop, plopTime, pose, ready: Boolean(renderer?.ready)}),
});

document.body.classList.add('fallback');
setReduced(reduced);
void loadWorld(worldPicker.value);
try {
  gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: false, antialias: false, depth: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw Error('WebGL2 unavailable');
  const response = await fetch('src/glass.frag');
  if (!response.ok) throw Error(`Shader fetch failed (${response.status})`);
  fragmentSource = await response.text();
  if (!contextLost) initialize();
} catch (error) {
  fallback('Static fallback', error);
}
