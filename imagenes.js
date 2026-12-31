// Prepara una captura o foto para guardarla en Firestore, que admite hasta 1 MB por registro.
// Se guarda como texto (data URL) y queda también en el teléfono, así se puede ver sin señal.
const TOPE = 640000; // caracteres; deja margen de sobra bajo el límite

async function lee(archivo) {
  const u = URL.createObjectURL(archivo);
  try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 0); }
}
function reduce(i, w, h) { // i: imagen o lienzo de w x h
  if (!w || !h) throw new Error('imagen vacía');
  let k = Math.min(1, 1400 / Math.min(w, h), 3200 / Math.max(w, h));
  const c = document.createElement('canvas'), x = c.getContext('2d');
  for (let n = 0; n < 8; n++, k *= 0.8) {
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.74]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= TOPE) { c.width = c.height = 0; return d; } }
  }
  throw new Error('imagen muy grande');
}

// Un PDF se guarda como una imagen por página: así cabe gratis y se ve sin señal en el mismo visor.
// El lector de PDF (pdf.js, de Mozilla) solo se descarga la primera vez que alguien sube uno.
export const PAGINAS = 6;
async function paginas(archivo) {
  const url = r => new URL('./vendor/pdf/' + r, import.meta.url).href, pdf = await import('./vendor/pdf/pdf.js');
  pdf.GlobalWorkerOptions.workerSrc = url('pdf.worker.js');
  const tarea = pdf.getDocument({ data: await archivo.arrayBuffer(), standardFontDataUrl: url('fuentes/'), isEvalSupported: false });
  try {
    const doc = await tarea.promise, l = [];
    for (let n = 1; n <= Math.min(PAGINAS, doc.numPages); n++) {
      const p = await doc.getPage(n), a = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(1400 / Math.min(a.width, a.height), 3200 / Math.max(a.width, a.height)) });
      const c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
      await p.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise;
      l.push(reduce(c, c.width, c.height)); c.width = c.height = 0; p.cleanup();
    }
    return { l, faltan: doc.numPages - l.length };
  } finally { tarea.destroy(); }
}

// Devuelve { l: [imágenes], faltan: páginas que no se guardaron }
export async function prepara(archivo) {
  if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) return paginas(archivo);
  const i = await lee(archivo); return { l: [reduce(i, i.naturalWidth, i.naturalHeight)], faltan: 0 };
}
export const esImagen = d => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d || '');
