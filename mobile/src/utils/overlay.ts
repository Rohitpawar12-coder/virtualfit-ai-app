const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export function page(image: string | undefined, kind: string | undefined, front: boolean, dots: boolean) {
  const cfg = JSON.stringify({ image, kind, front, dots }).replace(/</g, '\\u003c');
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#000}canvas{width:100vw;height:100vh;object-fit:contain;${front ? 'transform:scaleX(-1)' : ''}}
button{position:fixed;bottom:12px;left:30%;width:40%;padding:14px;border:0;border-radius:24px;background:#b98a45;color:#fff;font-size:16px}</style>
<video id="v" playsinline muted style="display:none"></video><canvas id="c"></canvas><button id="b">Capture</button>
<script type="module">
const cfg = ${cfg};
const send = m => window.ReactNativeWebView.postMessage(m);
const v = document.getElementById('v'), c = document.getElementById('c'), g = c.getContext('2d');

// Remove a near-white background and crop to the garment
function cut(img) {
  const k = document.createElement('canvas'), s = Math.min(1, 700 / img.height);
  k.width = img.width * s; k.height = img.height * s;
  const x = k.getContext('2d'); x.drawImage(img, 0, 0, k.width, k.height);
  const d = x.getImageData(0, 0, k.width, k.height), p = d.data;
  let l = k.width, t = k.height, r = 0, b = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i] > 235 && p[i+1] > 235 && p[i+2] > 235) p[i+3] = 0;
    if (p[i+3] > 20) { const X = i / 4 % k.width, Y = Math.floor(i / 4 / k.width);
      l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); }
  }
  x.putImageData(d, 0, 0);
  return { k, l, t, w: r - l + 1, h: b - t + 1 };
}

try {
  const { PoseLandmarker, FilesetResolver } = await import('${CDN}/vision_bundle.mjs');
  const pose = await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('${CDN}/wasm'),
    { baseOptions: { modelAssetPath: '${MODEL}' }, runningMode: 'VIDEO' });
  let cloth;
  if (cfg.image) { const img = new Image(); img.src = cfg.image; await img.decode(); cloth = cut(img); }
  v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cfg.front ? 'user' : 'environment' } });
  await v.play();
  const loop = () => {
    c.width = v.videoWidth; c.height = v.videoHeight;
    g.drawImage(v, 0, 0);
    const p = pose.detectForVideo(v, performance.now()).landmarks[0];
    if (p) {
      const at = i => ({ x: p[i].x * c.width, y: p[i].y * c.height });
      const mid = (a, b) => ({ x: (at(a).x + at(b).x) / 2, y: (at(a).y + at(b).y) / 2 });
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const [a, b, end, wide] = cfg.kind === 'Jeans' ? [23, 24, [27, 28], 2.1]
        : cfg.kind === 'Dresses' ? [11, 12, [25, 26], 1.7] : [11, 12, [23, 24], 1.7];
      if (cloth && [a, b, ...end].every(i => p[i].visibility > 0.5)) {
        const top = mid(a, b), w = dist(at(a), at(b)) * wide, h = dist(top, mid(...end)) * 1.15;
        g.save(); g.translate(top.x, top.y);
        g.rotate(Math.atan2(at(a).y - at(b).y, at(a).x - at(b).x));
        g.globalAlpha = 0.92;
        g.drawImage(cloth.k, cloth.l, cloth.t, cloth.w, cloth.h, -w / 2, -h * 0.12, w, h);
        g.restore();
      }
      if (cfg.dots) { g.fillStyle = '#e8b86d';
        p.forEach((_, i) => { g.beginPath(); g.arc(at(i).x, at(i).y, 5, 0, 7); g.fill(); }); }
    }
    requestAnimationFrame(loop);
  };
  loop();
  document.getElementById('b').onclick = () => {
    const k = document.createElement('canvas'), s = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    k.width = v.videoWidth * s; k.height = v.videoHeight * s;
    k.getContext('2d').drawImage(v, 0, 0, k.width, k.height);
    send(k.toDataURL('image/jpeg', 0.85));
  };
} catch (e) { send(String(e.message || e)); }
</script>`;
}
