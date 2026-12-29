// Prepara una captura o foto para guardarla en Firestore, que admite hasta 1 MB por registro.
// Se guarda como texto (data URL) y queda también en el teléfono, así se puede ver sin señal.
const TOPE = 640000; // caracteres; deja margen de sobra bajo el límite

async function lee(archivo) {
  const u = URL.createObjectURL(archivo);
  try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 0); }
}
export async function comprime(archivo) {
  const i = await lee(archivo), w = i.naturalWidth, h = i.naturalHeight;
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
export const esImagen = d => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d || '');
