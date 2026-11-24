// Export the existing vector brand mark at iPhone/manifest icon sizes.
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const source = await readFile(new URL('../public/vx-mark.svg', import.meta.url));
const directory = new URL('../public/icons/', import.meta.url);
await mkdir(directory, { recursive: true });
for (const size of [180, 192, 512]) {
  await sharp(source, { density: 768 }).resize(size, size)
    .flatten({ background: '#0a0d0f' }).removeAlpha().png()
    .toFile(new URL(`vinoryx-${size}.png`, directory).pathname);
}
