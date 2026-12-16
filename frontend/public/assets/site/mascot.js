// ตัวละคร PMN จากวิดีโอที่ตัดพื้นหลังออก: ครึ่งซ้ายของวิดีโอคือสี ครึ่งขวาคือความทึบ นำมารวมกันบน canvas
const FPS = 24, WIDE = 640;
// [ไฟล์ที่, เฟรมเริ่ม, เฟรมจบ] จาก scripts/6_smooth.py ทุกท่าเริ่มและจบที่เฟรมยืนนิ่งเฟรมเดียวกัน จึงต่อกันได้ทุกลำดับโดยไม่ต้องซ้อนภาพ
const PARTS = /*parts*/{ blink: [0, 240, 258], wai: [0, 0, 237], cheer: [1, 0, 255], wave: [1, 258, 398] }/*end*/;
// ช่วงรอ (rest): วิดีโอหยุดที่ท่ายืนนิ่ง ขยับเบา ๆ ตามลมหายใจ และกะพริบตาห่างกันไม่เท่ากัน ไม่มีท่าวนซ้ำ
const BREATH = { px: 3, ms: 3800 }, wait = () => Math.random() < .15 ? 260 : 2400 + Math.random() * 3200;
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// wide: canvas กว้างกว่ากรอบของวิดีโอแต่ละไฟล์กี่เท่า นอกกรอบวิดีโอเป็นที่ว่าง
const FS = `precision highp float;varying vec2 u;uniform sampler2D now;uniform float wide,air;
void main(){float y=u.y-air*(1.-smoothstep(.45,.84,u.y)),q=(u.x-.5)*(1.+air*1.2*smoothstep(.3,.5,u.y)*(1.-smoothstep(.6,.84,u.y)))*wide+.5;float x=clamp(q,.002,.998)*.5;float a=clamp((texture2D(now,vec2(x+.5,y)).g-.03)/.94,0.,1.)*step(0.,q)*step(q,1.)*step(0.,y);gl_FragColor=vec4(texture2D(now,vec2(x,y)).rgb*a,a);}`;

// โหลดทั้งไฟล์ก่อน จึงเลื่อนไปช่วงอื่นได้ทันทีแม้เซิร์ฟเวอร์ไม่รองรับการขอไฟล์เป็นช่วง ตัวละครสองจุดในหน้าใช้ไฟล์ที่โหลดแล้วร่วมกัน
const files = new Map();
const file = src => { if (!files.has(src)) files.set(src, fetch(src).then(r => { if (!r.ok) throw new Error('โหลดวิดีโอไม่ได้ ' + r.status); return r.arrayBuffer(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(e => { files.delete(src); throw e; })); return files.get(src); };

export async function mascot(box, { src, paused = false, start = 'wai' }) {
  const cv = box.querySelector('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error('ไม่มี WebGL');
  const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(gl.getUniformLocation(pr, 'now'), 0); const uWide = gl.getUniformLocation(pr, 'wide'), uAir = gl.getUniformLocation(pr, 'air');

  const clips = []; let v = null, state = start, seen = false, started = false, seeking = false, next = null, idle = false, air = 0, calm = 0, phase = 0, clock = 0, blinkAt = 0, last = -1, shown = false, size = '';
  const open = async (n, src) => {
    const url = await file(src), el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.setAttribute('muted', ''); el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1; el.preload = 'auto'; el.disablePictureInPicture = true;
    el.style.cssText = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none;left:50%;bottom:0'; box.append(el);
    el.src = url;
    await new Promise((ok, no) => { el.onloadeddata = ok; el.onerror = () => no(new Error('เล่นวิดีโอไม่ได้')); el.load(); });
    el.addEventListener('seeked', () => { if (el !== v) return; seeking = false; last = -1; run(); });
    el.addEventListener('ended', () => { if (el === v && !seeking) stand(); });
    clips[n] = el;
  };
  const upload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.uniform1f(uWide, WIDE / (v.videoWidth / 2)); };
  const draw = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h || last < 0) return;
    if (size !== w + 'x' + h) { size = w + 'x' + h; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform1f(uAir, air); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown) { shown = true; box.classList.add('is-live'); }
  };
  // ไปช่วงอื่น: ระหว่างที่เลื่อน ภาพบนจอค้างที่เฟรมล่าสุด ซึ่งเป็นท่าเดียวกับเฟรมแรกของช่วงใหม่
  const jump = (n, frame) => { seeking = true; if (clips[n] !== v) { v.pause(); v = clips[n]; } v.currentTime = (frame + .5) / FPS; };
  const go = name => { state = name; next = null; idle = false; air = calm = phase = 0; jump(PARTS[name][0], PARTS[name][1]); };
  const stand = () => { state = 'rest'; idle = true; blinkAt = performance.now() + wait(); v.pause(); jump(0, PARTS.blink[1]); };      // ถึงท่ายืนนิ่งแล้ว หยุดวิดีโอไว้ตรงนั้น
  const on = () => started && seen && !paused && !document.hidden;
  const run = () => { const play = on() && !idle; if (play && v.paused) v.play().catch(() => {}); else if (!play && !v.paused) v.pause(); };
  const tick = () => {
    requestAnimationFrame(tick); if (!seen && shown) return;
    const now = performance.now(), dt = Math.min(now - clock, 100); clock = now;
    if (!seeking && v.readyState >= 2) {
      const part = PARTS[state === 'rest' ? 'blink' : state], f = v.currentTime * FPS;
      if (v.currentTime !== last) { last = v.currentTime; upload(); }
      api.onframe?.(state, f - part[1]);
      if (!idle && f >= part[2]) stand();
      else if (idle && on()) { if (next) { if (air < .0003) go(next); } else if (now > blinkAt) { idle = false; run(); } }
    }
    if (state === 'rest' && on()) {          // มีท่าถัดไปรออยู่: ลมหายใจกลับมานิ่งก่อน แล้วจึงเริ่มท่า
      calm += ((next ? 0 : 1) - calm) * (1 - Math.exp(-dt / (next ? 90 : 900))); phase += dt / BREATH.ms;
      air = calm * (1 - Math.cos(phase * 2 * Math.PI)) / 2 * BREATH.px / 720;
    }
    draw();
  };
  const api = {
    act: name => { if (!started || state !== 'rest' || next || paused || !clips[PARTS[name][0]]) return false; next = name; return true; },
    more: src => open(1, src),
    pause: p => { paused = p; run(); },
    begin: () => { if (started) return; started = true; run(); },
    debug: () => ({ state, idle, air: +(air * 720).toFixed(2), clip: clips.indexOf(v), clips: clips.length, frame: +(v.currentTime * FPS).toFixed(1), playing: !v.paused, seen, w: v.videoWidth, h: v.videoHeight }),
  };
  await open(0, src); v = clips[0];
  if (state === 'rest') stand(); else if (PARTS[state][1]) go(state);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; run(); }, { rootMargin: '60px' }).observe(cv);
  addEventListener('visibilitychange', run); addEventListener('pointerdown', run, { passive: true });   // เครื่องที่ห้ามเล่นเอง เริ่มเมื่อแตะจอ
  requestAnimationFrame(tick);
  return api;
}
