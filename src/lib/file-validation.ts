type MagicSignature = {
  offset: number;
  bytes: number[];
};

const MAGIC_BYTES: Record<string, MagicSignature[][]> = {
  "image/jpeg": [[{ offset: 0, bytes: [0xff, 0xd8, 0xff] }]],
  "image/png": [[{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47] }]],
  "image/gif": [[{ offset: 0, bytes: [0x47, 0x49, 0x46, 0x38] }]],
  "image/webp": [
    [
      { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
      { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
    ],
  ],

  "video/mp4": [[{ offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] }]],
  "video/webm": [[{ offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] }]],
  "video/ogg": [[{ offset: 0, bytes: [0x4f, 0x67, 0x67, 0x53] }]],

  "audio/mpeg": [
    [{ offset: 0, bytes: [0xff, 0xfb] }],
    [{ offset: 0, bytes: [0x49, 0x44, 0x33] }],
  ],
  "audio/wav": [
    [
      { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
      { offset: 8, bytes: [0x57, 0x41, 0x56, 0x45] },
    ],
  ],
  "audio/ogg": [[{ offset: 0, bytes: [0x4f, 0x67, 0x67, 0x53] }]],
  "audio/webm": [[{ offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] }]],
  "audio/mp4": [[{ offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] }]],

  "application/pdf": [[{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }]],
};

const SAFE_EXTENSIONS = new Set([
  ".jpg", ".jpeg", ".png", ".gif", ".webp",
  ".mp4", ".webm", ".ogg",
  ".mp3", ".wav",
  ".pdf",
]);

const DANGEROUS_PATTERNS = [
  /<script[\s\S]*?>/i,
  /javascript:/i,
  /vbscript:/i,
  /on\w+\s*=/i,
  /<iframe/i,
  /eval\s*\(/i,
  /document\.cookie/i,
];

function matchesSignature(buffer: Buffer, signature: MagicSignature[]): boolean {
  return signature.every(
      ({ offset, bytes }) => bytes.every((byte, i) => buffer[offset + i] === byte),
  );
}

function matchesMagicBytes(buffer: Buffer, signatures: MagicSignature[][]): boolean {
  return signatures.some((sig) => matchesSignature(buffer, sig));
}

export async function performBasicMalwareCheck(
    buffer: Buffer,
    filename: string,
): Promise<{ safe: boolean; error?: string }> {
  if (!buffer || buffer.length === 0) return { safe: false, error: "Empty file" };
  if (buffer.length > 100 * 1024 * 1024) {
    return { safe: false, error: "File too large for security check" };
  }

  const lower = filename.toLowerCase();
  const ext = lower.slice(lower.lastIndexOf("."));
  if (ext && !SAFE_EXTENSIONS.has(ext)) {
    return { safe: false, error: "File extension not permitted" };
  }

  const sample = buffer.slice(0, Math.min(buffer.length, 4096)).toString("utf8");
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(sample)) {
      return { safe: false, error: "File contains potentially dangerous content" };
    }
  }
  return { safe: true };
}

export function validateMimeType(buffer: Buffer, declaredMime: string): boolean {
  const signatures = MAGIC_BYTES[declaredMime];
  if (!signatures) return false;
  return matchesMagicBytes(buffer, signatures);
}