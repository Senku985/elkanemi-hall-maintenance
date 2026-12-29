export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const SIGNATURES = [
  {
    type: "image/jpeg",
    extension: "jpg",
    matches: (b: Uint8Array) => startsWith(b, [0xff, 0xd8, 0xff]),
  },
  {
    type: "image/png",
    extension: "png",
    matches: (b: Uint8Array) => startsWith(b, [0x89, 0x50, 0x4e, 0x47]),
  },
  {
    type: "image/webp",
    extension: "webp",
    matches: (b: Uint8Array) => text(b, 0, 4) === "RIFF" && text(b, 8, 12) === "WEBP",
  },
];

/**
 * Works out an image's real type from its first bytes. A file's name and
 * declared type are chosen by the sender, so they cannot be trusted.
 */
export function detectImageType(bytes: Uint8Array) {
  const found = SIGNATURES.find((signature) => signature.matches(bytes));
  return found ? { type: found.type, extension: found.extension } : null;
}

function startsWith(bytes: Uint8Array, prefix: number[]) {
  return prefix.every((byte, index) => bytes[index] === byte);
}

function text(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.slice(start, end));
}
