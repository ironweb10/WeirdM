'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = id => Number($(id).value);

const text = {
  drop: ['Suelta aquí tu vídeo', 'Drop your video here'], drop2: ['o haz clic, o pégalo con Ctrl+V', 'or click, or paste it with Ctrl+V'],
  change: ['Cambiar vídeo', 'Change video'], download: ['Descargar WebM', 'Download WebM'], effect: ['Efecto', 'Effect'],
  strength: ['Intensidad', 'Strength'], speed: ['Velocidad', 'Speed'], width: ['Ancho', 'Width'], height: ['Alto', 'Height'],
  dice: ['Otro azar', 'Reshuffle'], limit: ['Peso máximo', 'Max size'], free: ['Sin límite', 'No limit'], more: ['Más opciones', 'More options'],
  res: ['Resolución máxima', 'Max resolution'], orig: ['Original', 'Original'], quality: ['Calidad', 'Quality'], extra: ['Audio adicional', 'Extra audio'],
  mixmode: ['Con ese audio', 'With that audio'], replace: ['Reemplazar', 'Replace'], mix: ['Mezclar', 'Mix'], volume: ['Volumen', 'Volume'],
  fade: ['Fundido final (s)', 'Fade out (s)'], cover: ['Imagen de portada', 'Cover image'], coversec: ['Segundos de portada', 'Cover seconds'],
  end: ['Imagen final', 'End image'], endsec: ['Segundos al final', 'End seconds'], name: ['Nombre', 'File name'],
  create: ['Crear WebM', 'Create WebM'], cancel: ['Cancelar', 'Cancel'], private: ['Todo ocurre en tu dispositivo. Ningún archivo se sube.', 'Everything happens on your device. Nothing is uploaded.'],
  bounce: ['Rebote', 'Bounce'], beat: ['Al ritmo', 'To the beat'], heart: ['Latido', 'Heartbeat'], random: ['Aleatorio', 'Random'], hide: ['Ocultar', 'Vanish'], trim: ['Recortar', 'Trim edges'],
  reading: ['Leyendo el audio…', 'Reading audio…'], frames: ['Creando fotogramas…', 'Rendering frames…'], done: ['Listo', 'Done'], stopped: ['Cancelado', 'Cancelled'],
  noaudio: ['Listo, pero sin audio: tu navegador no ha podido codificarlo o leerlo.', 'Done, but without audio: your browser could not read or encode it.'],
  bad: ['Tu navegador no puede abrir ese vídeo. Prueba con MP4 o WebM.', 'Your browser cannot open that video. Try MP4 or WebM.'],
  old: ['Este navegador no puede crear el vídeo. Usa Chrome, Edge o Firefox actualizados.', 'This browser cannot create the video. Use an up-to-date Chrome, Edge or Firefox.'],
  over: ['Supera el peso elegido: baja la resolución o los FPS.', 'Over the chosen size: lower the resolution or FPS.']
};
let lang = navigator.language.startsWith('es') ? 0 : 1;
const t = k => text[k][lang];

$('modes').insertAdjacentHTML('beforeend', ['bounce', 'beat', 'heart', 'random', 'hide', 'trim'].map((m, i) =>
  `<label><input type="radio" name="mode" value="${m}"${i ? '' : ' checked'}><span data-t="${m}"></span></label>`).join(''));

function translate() {
  document.documentElement.lang = lang ? 'en' : 'es';
  $('lang').value = lang;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
}

const source = document.createElement('video');
source.muted = source.playsInline = true;
source.preload = 'auto';
const view = $('view');
let file, url, outUrl, levels, seed = 1, job;
const mode = () => document.querySelector('[name=mode]:checked').value;
const noise = n => { const v = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };

function shape(time) {
  const m = mode(), k = num('strength') / 100, s = num('speed');
  if (m === 'trim') return [1, 1];
  if (m === 'hide') {
    const p = clamp((time - 1) * s / 8, 0, 1);
    return [1, 1 - p * p * (3 - 2 * p)];
  }
  let a, b;
  if (m === 'random') {
    const step = Math.floor(time * s);
    a = noise(step * 2); b = noise(step * 2 + 1);
  } else if (m === 'beat') {
    a = b = levels ? levels[Math.min(levels.length - 1, Math.floor(time * 30))] || 0 : 0.5;
  } else if (m === 'heart') {
    const p = time * s / 8 % 1;
    a = b = Math.min(1, Math.exp(-((p - 0.15) ** 2) * 300) + 0.7 * Math.exp(-((p - 0.4) ** 2) * 300));
  } else {
    a = b = (Math.cos(time * s) + 1) / 2;
  }
  return [$('axis-x').checked ? 1 - k + a * k : 1, $('axis-y').checked ? 1 - k + b * k : 1];
}

function fitted(width, height) {
  const max = num('size'), r = max ? Math.min(1, max / Math.min(width, height)) : 1;
  return [Math.max(2, Math.round(width * r / 2) * 2), Math.max(2, Math.round(height * r / 2) * 2)];
}

function paint() {
  if (!source.videoWidth) return;
  const [w, h] = fitted(source.videoWidth, source.videoHeight);
  const [x, y] = shape(source.currentTime);
  view.width = Math.max(2, w * x);
  view.height = Math.max(2, h * y);
  view.getContext('2d').drawImage(source, 0, 0, view.width, view.height);
  const box = $('stage').getBoundingClientRect(), r = Math.min(box.width / w, box.height / h);
  view.style.width = `${w * r * x}px`;
  view.style.height = `${h * r * y}px`;
  $('seek').value = source.currentTime / source.duration * 1000 || 0;
}

function loop() {
  paint();
  if (!source.paused) requestAnimationFrame(loop);
}

const once = (el, ok) => new Promise((resolve, reject) => {
  const clean = () => { el.removeEventListener(ok, good); el.removeEventListener('error', bad); };
  const good = () => { clean(); resolve(); };
  const bad = () => { clean(); reject(new Error(t('bad'))); };
  el.addEventListener(ok, good);
  el.addEventListener('error', bad);
});

async function seek(video, time) {
  const wait = once(video, 'seeked');
  video.currentTime = time;
  await wait;
}

async function open(video, blobUrl) {
  const wait = once(video, 'loadeddata');
  video.src = blobUrl;
  await wait;
  if (video.duration === Infinity) {
    await seek(video, 1e7);
    await seek(video, 0);
  }
}

async function load(f) {
  if (!f || job) return;
  try {
    if (url) URL.revokeObjectURL(url);
    file = f; levels = null;
    url = URL.createObjectURL(f);
    await open(source, url);
    view.hidden = $('player').hidden = false;
    $('empty').hidden = true;
    $('result').hidden = true;
    $('stage').classList.add('loaded');
    $('go').disabled = false;
    $('name').value = f.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'weirdm';
    $('status').textContent = '';
    paint();
    source.muted = false;
    if (mode() === 'beat') analyse();
  } catch (e) {
    $('status').textContent = e.message;
    $('go').disabled = true;
  }
}

async function decode(f) {
  if (!f) return null;
  try {
    return await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await f.arrayBuffer());
  } catch {
    return null;
  }
}

function loudness(buffer) {
  if (!buffer) return null;
  const data = buffer.getChannelData(0), step = 1600, out = new Float32Array(Math.ceil(data.length / step));
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let j = i * step; j < Math.min(data.length, (i + 1) * step); j++) sum += data[j] * data[j];
    out[i] = Math.sqrt(sum / step);
    peak = Math.max(peak, out[i]);
  }
  return out.map(v => peak ? v / peak : 0);
}

async function analyse() {
  const current = file;
  const found = loudness(await decode($('audio-file').files[0] || current));
  if (current === file) { levels = found; paint(); }
}

async function soundtrack(duration, offset) {
  const main = await decode(file), extra = await decode($('audio-file').files[0]);
  levels = loudness(extra || main);
  const tracks = [];
  if (main && (!extra || $('mix').value === '1')) tracks.push([main, offset]);
  if (extra) tracks.push([extra, 0]);
  if (!tracks.length || !num('volume')) return { buffer: null, missing: !!$('audio-file').files[0] && !extra };
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * 48000), 48000);
  const gain = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  const level = num('volume') / 100, fade = clamp(num('fade'), 0, Math.min(5, duration));
  gain.gain.value = level;
  if (fade) {
    gain.gain.setValueAtTime(level, duration - fade);
    gain.gain.linearRampToValueAtTime(0, duration);
  }
  limit.threshold.value = -2; limit.ratio.value = 20; limit.knee.value = 0; limit.attack.value = 0.003;
  gain.connect(limit).connect(ctx.destination);
  for (const [buffer, at] of tracks) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(gain);
    node.start(at);
  }
  return { buffer: await ctx.startRendering(), missing: !!$('audio-file').files[0] && !extra };
}

async function encodeAudio(buffer, chunks) {
  if (!buffer || !window.AudioEncoder) return null;
  const config = { codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 96000 };
  if (!(await AudioEncoder.isConfigSupported(config)).supported) return null;
  let failure;
  const encoder = new AudioEncoder({
    output: c => { const data = new Uint8Array(c.byteLength); c.copyTo(data); chunks.push({ track: 2, time: c.timestamp / 1000, key: true, data }); },
    error: e => failure = e
  });
  encoder.configure(config);
  for (let at = 0; at < buffer.length; at += 4800) {
    const n = Math.min(4800, buffer.length - at), planes = new Float32Array(n * 2);
    planes.set(buffer.getChannelData(0).subarray(at, at + n));
    planes.set(buffer.getChannelData(1).subarray(at, at + n), n);
    const frame = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(at / 48000 * 1e6), data: planes });
    encoder.encode(frame);
    frame.close();
  }
  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
  return config;
}

function trimBox(ctx, w, h) {
  const px = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer);
  const ref = px[0], limit = num('strength') * 0.6 - 6;
  const same = c => Math.abs((c & 255) - (ref & 255)) <= limit && Math.abs((c >> 8 & 255) - (ref >> 8 & 255)) <= limit && Math.abs((c >> 16 & 255) - (ref >> 16 & 255)) <= limit;
  const row = y => { for (let x = 0; x < w; x++) if (!same(px[y * w + x])) return false; return true; };
  const col = x => { for (let y = 0; y < h; y++) if (!same(px[y * w + x])) return false; return true; };
  let l = 0, r = w - 1, a = 0, b = h - 1;
  while (a < b && row(a)) a++;
  while (b > a && row(b)) b--;
  while (l < r && col(l)) l++;
  while (r > l && col(r)) r--;
  return [l, a, Math.max(2, (r - l + 1) & ~1), Math.max(2, (b - a + 1) & ~1)];
}

async function render(signal) {
  if (!window.VideoEncoder) throw new Error(t('old'));
  const video = document.createElement('video');
  video.muted = true; video.preload = 'auto';
  await open(video, url);
  const [w, h] = fitted(video.videoWidth, video.videoHeight);
  const fps = num('fps'), still = async id => $(id).files[0] ? createImageBitmap($(id).files[0]) : null;
  const cover = await still('cover'), end = await still('end');
  const before = cover ? clamp(num('cover-sec'), 0.5, 15) : 0, after = end ? clamp(num('end-sec'), 0.5, 15) : 0;
  const lead = Math.round(before * fps), body = Math.max(1, Math.round(video.duration * fps)), total = lead + body + Math.round(after * fps);
  const duration = total / fps;
  $('status').textContent = t('reading');
  const chunks = [], audio = await soundtrack(duration, lead / fps);
  const audioConfig = await encodeAudio(audio.buffer, chunks);
  const target = num('target') * 1e6;
  let bitrate = w * h * fps * num('quality') * 0.02;
  if (target) bitrate = Math.min(bitrate, target * 8 * 0.9 / duration - (audioConfig ? 96000 : 0));
  bitrate = Math.round(Math.max(60000, bitrate));

  let failure;
  const encoder = new VideoEncoder({
    output: c => { const data = new Uint8Array(c.byteLength); c.copyTo(data); chunks.push({ track: 1, time: c.timestamp / 1000, key: c.type === 'key', data }); },
    error: e => failure = e
  });
  const canvas = new OffscreenCanvas(w, h), ctx = canvas.getContext('2d', { alpha: false });
  const full = new OffscreenCanvas(w, h), fctx = full.getContext('2d', { alpha: false, willReadFrequently: true });
  const contain = image => {
    const r = Math.min(w / image.width, h / image.height);
    fctx.fillStyle = '#000';
    fctx.fillRect(0, 0, w, h);
    fctx.drawImage(image, (w - image.width * r) / 2, (h - image.height * r) / 2, image.width * r, image.height * r);
  };
  let size = '', lastKey = 0;
  $('status').textContent = t('frames');
  try {
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted();
      if (failure) throw failure;
      const inBody = i >= lead && i < lead + body, time = (i - lead) / fps;
      if (inBody) {
        await seek(video, Math.min(time + 0.5 / fps, video.duration - 0.001));
        fctx.drawImage(video, 0, 0, w, h);
      } else if (i === 0 || i === lead + body) {
        contain(i < lead ? cover : end);
      }
      const [x, y] = inBody && i ? shape(time) : [1, 1];
      let box = [0, 0, w, h], cw = Math.max(2, Math.round(w * x / 2) * 2), ch = Math.max(2, Math.round(h * y / 2) * 2);
      if (mode() === 'trim' && inBody) [, , cw, ch] = box = trimBox(fctx, w, h);
      const next = `${cw}x${ch}`, changed = next !== size;
      if (changed) {
        if (size) await encoder.flush();
        canvas.width = cw; canvas.height = ch;
        encoder.configure({ codec: 'vp8', width: cw, height: ch, bitrate, framerate: fps, latencyMode: 'quality', hardwareAcceleration: 'prefer-software' });
        size = next;
      }
      if (mode() === 'trim' && inBody) ctx.drawImage(full, ...box, 0, 0, cw, ch);
      else ctx.drawImage(full, 0, 0, cw, ch);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i / fps * 1e6), duration: Math.round(1e6 / fps) });
      const keyFrame = changed || i - lastKey >= fps * 2;
      if (keyFrame) lastKey = i;
      encoder.encode(frame, { keyFrame });
      frame.close();
      while (encoder.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 4));
      if (i % 5 === 0) $('progress').value = i / total;
    }
    await encoder.flush();
    if (failure) throw failure;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
    cover?.close(); end?.close();
    video.removeAttribute('src'); video.load();
  }
  const blob = mux(chunks, w, h, duration * 1000, !!audioConfig);
  return { blob, silent: audio.missing || (!!audio.buffer && !audioConfig), over: target && blob.size > target };
}

const bytes = (value, length) => Array.from({ length }, (_, i) => Math.floor(value / 256 ** (length - 1 - i)) % 256);
const concat = parts => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const el = (id, ...children) => {
  const body = concat(children);
  return concat([Uint8Array.from(bytes(id, id > 0xffffff ? 4 : id > 0xffff ? 3 : id > 0xff ? 2 : 1)), Uint8Array.from([1, ...bytes(body.length, 7)]), body]);
};
const uint = (id, v, n = 4) => el(id, Uint8Array.from(bytes(v, n)));
const str = (id, v) => el(id, new TextEncoder().encode(v));
const float = (id, v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return el(id, b); };

function mux(chunks, w, h, duration, hasAudio) {
  chunks.sort((a, b) => a.time - b.time || a.track - b.track);
  const info = el(0x1549a966, uint(0x2ad7b1, 1e6), float(0x4489, duration), str(0x4d80, 'WeirdM'), str(0x5741, 'WeirdM'));
  const entries = [el(0xae, uint(0xd7, 1), uint(0x73c5, 1), uint(0x83, 1), str(0x86, 'V_VP8'), el(0xe0, uint(0xb0, w), uint(0xba, h)))];
  if (hasAudio) {
    const head = Uint8Array.from([79, 112, 117, 115, 72, 101, 97, 100, 1, 2, 56, 1, 128, 187, 0, 0, 0, 0, 0]);
    entries.push(el(0xae, uint(0xd7, 2), uint(0x73c5, 2), uint(0x83, 2), str(0x86, 'A_OPUS'), el(0x63a2, head), uint(0x56aa, 6500000), uint(0x56bb, 80000000), el(0xe1, float(0xb5, 48000), uint(0x9f, 2))));
  }
  const tracks = el(0x1654ae6b, ...entries);
  const clusters = [];
  let group = null;
  for (const c of chunks) {
    const at = Math.round(c.time);
    if (!group || (c.track === 1 && c.key && at - group.at >= 1000) || at - group.at > 30000) clusters.push(group = { at, blocks: [] });
    group.blocks.push(el(0xa3, Uint8Array.from([0x80 | c.track, ...bytes(at - group.at, 2), c.key ? 0x80 : 0]), c.data));
  }
  const built = clusters.map(c => el(0x1f43b675, uint(0xe7, c.at), ...c.blocks));
  const cues = positions => el(0x1c53bb6b, ...clusters.map((c, i) => el(0xbb, uint(0xb3, c.at), el(0xb7, uint(0xf7, 1), uint(0xf1, positions[i], 6)))));
  let offset = info.length + tracks.length + cues(clusters.map(() => 0)).length;
  const positions = built.map(b => { const p = offset; offset += b.length; return p; });
  const header = el(0x1a45dfa3, uint(0x4286, 1), uint(0x42f7, 1), uint(0x42f2, 4), uint(0x42f3, 8), str(0x4282, 'webm'), uint(0x4287, 4), uint(0x4285, 2));
  return new Blob([header, el(0x18538067, info, tracks, cues(positions), ...built)], { type: 'video/webm' });
}

async function start() {
  if (job) return job.abort();
  if (!file) return;
  job = new AbortController();
  source.pause();
  $('go').textContent = t('cancel');
  $('progress').hidden = false;
  $('progress').value = 0;
  $('result').hidden = true;
  try {
    const { blob, silent, over } = await render(job.signal);
    if (outUrl) URL.revokeObjectURL(outUrl);
    outUrl = URL.createObjectURL(blob);
    $('output').src = $('download').href = outUrl;
    $('download').download = `${$('name').value.trim() || 'weirdm'}.webm`;
    $('info').textContent = `${(blob.size / 1e6).toFixed(2)} MB`;
    $('result').hidden = false;
    $('status').textContent = over ? t('over') : silent ? t('noaudio') : t('done');
    $('result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) {
    $('status').textContent = e.name === 'AbortError' ? t('stopped') : e.message;
  } finally {
    job = null;
    $('go').textContent = t('create');
    $('progress').hidden = true;
  }
}

$('video-file').onchange = e => load(e.target.files[0]);
$('go').onclick = start;
$('play').onclick = () => source.paused ? source.play() : source.pause();
source.onplay = () => { $('play').textContent = '❚❚'; loop(); };
source.onpause = () => $('play').textContent = '▶';
source.loop = true;
source.onseeked = paint;
$('seek').oninput = () => source.currentTime = num('seek') / 1000 * source.duration;
$('dice').onclick = () => { seed++; paint(); };
document.querySelector('.controls').addEventListener('input', paint);
$('modes').onchange = () => { if (mode() === 'beat' && file && !levels) analyse(); paint(); };
$('audio-file').onchange = () => { if (file) analyse(); };
$('lang').onchange = e => { lang = Number(e.target.value); translate(); };
addEventListener('resize', paint);
addEventListener('paste', e => load([...e.clipboardData.files].find(f => f.type.startsWith('video/'))));
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); load(e.dataTransfer.files[0]); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !job) start(); });
translate();
