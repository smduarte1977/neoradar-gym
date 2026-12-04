/* Fotos guardadas só no aparelho (IndexedDB). Chaves: "eq:<exercicio>" (foto do aparelho) e "corpo:<id>" (antes/depois). */
(function () {
  let dbp;
  function db() {
    if (!dbp) dbp = new Promise((ok, err) => {
      const r = indexedDB.open('neoradar-gym', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => err(r.error);
    });
    return dbp;
  }
  async function tx(modo, fn) {
    const d = await db();
    return new Promise((ok, err) => {
      const t = d.transaction('fotos', modo); const st = t.objectStore('fotos');
      const req = fn(st);
      t.oncomplete = () => ok(req && req.result);
      t.onerror = () => err(t.error);
    });
  }
  // Reduz a foto para no máximo `max` px, em JPEG, para caber bem no aparelho
  async function reduzir(file, max = 1280) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) return file;
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.85));
  }
  const urls = {};
  window.FotoDB = {
    reduzir,
    put: (k, blob) => { delete urls[k]; return tx('readwrite', (s) => s.put(blob, k)); },
    get: (k) => tx('readonly', (s) => s.get(k)),
    del: (k) => { if (urls[k]) URL.revokeObjectURL(urls[k]); delete urls[k]; return tx('readwrite', (s) => s.delete(k)); },
    async url(k) {
      if (urls[k]) return urls[k];
      const b = await this.get(k).catch(() => null);
      return b ? (urls[k] = URL.createObjectURL(b)) : null;
    }
  };
})();
