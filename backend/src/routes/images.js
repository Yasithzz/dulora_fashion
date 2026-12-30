import { Router } from 'express';
import { HttpError } from '../middleware/error.js';
import { Image } from '../models/Image.js';

const router = Router();

// Atlas can be far away, so photos already read are kept in memory, up to 60 MB. The oldest goes first.
const MAX_BYTES = 60 * 1024 * 1024;
const kept = new Map();
let bytes = 0;

async function readPhoto(id) {
  if (kept.has(id)) return kept.get(id);
  const image = await Image.findById(id).select('data contentType');
  if (!image) return null;
  const photo = { data: image.data, contentType: image.contentType };
  if (!kept.has(id)) {
    kept.set(id, photo);
    bytes += photo.data.length;
  }
  for (const [old, { data }] of kept) {
    if (bytes <= MAX_BYTES) break;
    kept.delete(old);
    bytes -= data.length;
  }
  return photo;
}

router.get('/:id', async (req, res) => {
  const image = await readPhoto(req.params.id);
  if (!image) throw new HttpError(404, 'Photo not found.');
  res.set({
    'Content-Type': image.contentType,
    // A photo never changes under the same id, so browsers and Vercel's network may keep it.
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    // The shop is on another address than the API.
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  res.send(image.data);
});

export default router;
