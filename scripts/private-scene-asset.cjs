'use strict';

// This location is excluded from Git. Only the owner's exact approved WebP
// may be copied here for private historical review. Never use a stock asset.
const fs = require('node:fs');
const path = require('node:path');

const SCENIC_URL = '/presentation/mountain-stage-r51025.webp';
const SCENIC_RELATIVE = 'presentation/mountain-stage-r51025.webp';

function findApprovedScenicAsset(root) {
  const source = path.join(root, '.vinoryx-private-recovery', SCENIC_RELATIVE);
  try {
    const info = fs.lstatSync(source);
    if (!info.isFile() || info.isSymbolicLink() ||
        info.size < 16 || info.size > 32 * 1024 * 1024) return null;
    const fd = fs.openSync(source, 'r');
    const header = Buffer.alloc(16);
    try { fs.readSync(fd, header, 0, header.length, 0); }
    finally { fs.closeSync(fd); }
    if (header.toString('ascii', 0, 4) !== 'RIFF' ||
        header.toString('ascii', 8, 12) !== 'WEBP' ||
        !['VP8 ', 'VP8L', 'VP8X'].includes(header.toString('ascii', 12, 16))) return null;
    return source;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

module.exports = { SCENIC_URL, SCENIC_RELATIVE, findApprovedScenicAsset };
