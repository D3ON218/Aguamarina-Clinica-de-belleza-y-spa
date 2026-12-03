/** Reduce una foto elegida por la administradora (máx. 900 px, JPEG 0.6) y la devuelve como data URI, para no pasar de ~650 KB. */
export function prepararFoto(archivo: File): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new window.Image();
    img.onload = () => {
      const escala = Math.min(1, 900 / img.width);
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.width * escala);
      lienzo.height = Math.round(img.height * escala);
      lienzo.getContext('2d')?.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      resolver(lienzo.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
}

/** Abre el selector de archivos del navegador y devuelve la foto ya reducida (o null si se cancela). */
export function elegirFoto(): Promise<string | null> {
  return new Promise((resolver, rechazar) => {
    const entrada = document.createElement('input');
    entrada.type = 'file';
    entrada.accept = 'image/jpeg,image/png,image/webp';
    entrada.onchange = () => {
      const archivo = entrada.files?.[0];
      if (!archivo) return resolver(null);
      prepararFoto(archivo).then(resolver, rechazar);
    };
    entrada.click();
  });
}

/** Selector de archivos del navegador: devuelve la imagen elegida tal cual (null si se cancela). El recorte lo hace EditorFoto. */
export function elegirImagen(): Promise<File | null> {
  return new Promise((resolver) => {
    const entrada = document.createElement('input');
    entrada.type = 'file';
    entrada.accept = 'image/jpeg,image/png,image/webp';
    entrada.onchange = () => resolver(entrada.files?.[0] ?? null);
    entrada.oncancel = () => resolver(null);
    entrada.click();
  });
}
