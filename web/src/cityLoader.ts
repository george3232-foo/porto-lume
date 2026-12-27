import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The packed scene has three opaque sRGB PNGs. Decode one at a time and
// upload it directly instead of retaining every full-resolution CPU bitmap
// alongside its GPU mip chain. Keep the standard loader on other browsers.
export function cityLoader(renderer: T.WebGLRenderer) {
  const loader = new GLTFLoader();
  if (typeof createImageBitmap !== 'function') return loader;
  loader.register((parser) => {
    let pending: Promise<unknown> = Promise.resolve();
    return {
      name: 'PortoLumePaint',
      loadTexture(index) {
        const def = parser.json.images[parser.json.textures[index].source];
        if (def?.mimeType !== 'image/png' || def.bufferView === undefined) return null;
        const work = pending.then(async () => {
          const bytes = await parser.getDependency('bufferView', def.bufferView);
          const png = new Blob([bytes], { type: 'image/png' });
          const bitmap = await createImageBitmap(png, {
            colorSpaceConversion: 'none',
            premultiplyAlpha: 'none',
          });
          const tex = new T.Texture(bitmap);
          tex.name = def.name;
          tex.flipY = false;
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          tex.userData.pixels = [bitmap.width, bitmap.height];
          tex.needsUpdate = true;
          try {
            renderer.initTexture(tex);
          } finally {
            bitmap.close();
          }
          return tex;
        });
        pending = work;
        return work;
      },
    };
  });
  return loader;
}
