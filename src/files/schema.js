export const ALLOWED_CATEGORIES = new Set([
  'document',
  'image',
  'audio',
  'video',
  'archive',
  'data',
  'code',
  'report',
  'unknown',
]);

export const ALLOWED_STAGES = new Set([
  'inbound',
  'raw',
  'staged',
  'canonical',
  'processed',
  'approved',
  'published',
  'exported',
  'archived',
  'quarantine',
]);

export const ALLOWED_SOURCE_TYPES = new Set(['upload', 'telegram', 'openclaw', 'api', 'cli', 'connector', 'system']);

export function inferCategory(filename, mimeType = '') {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(lower)) return 'image';
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac)$/.test(lower)) return 'audio';
  if (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/.test(lower)) return 'video';
  if (/\.(zip|tar|tgz|gz|7z|rar)$/.test(lower)) return 'archive';
  if (/\.(json|csv|sqlite|db|xml|yaml|yml)$/.test(lower)) return 'data';
  if (/\.(js|ts|py|go|rs|java|cs|html|css|vue)$/.test(lower)) return 'code';
  if (/\.(pdf|docx?|txt|md|rtf|odt)$/.test(lower)) return 'document';
  return 'unknown';
}

export function validateRegisterInput(input) {
  const errors = [];
  const push = (path, message) => errors.push({ path, message });

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: [{ path: '$', message: 'registration input must be an object' }] };
  }

  if (typeof input.path !== 'string' || input.path.trim() === '') push('path', 'path is required');
  if (input.category !== undefined && !ALLOWED_CATEGORIES.has(input.category)) {
    push('category', `category must be one of: ${Array.from(ALLOWED_CATEGORIES).join(', ')}`);
  }
  if (input.lifecycle_stage !== undefined && !ALLOWED_STAGES.has(input.lifecycle_stage)) {
    push('lifecycle_stage', `lifecycle_stage must be one of: ${Array.from(ALLOWED_STAGES).join(', ')}`);
  }
  if (input.source_type !== undefined && !ALLOWED_SOURCE_TYPES.has(input.source_type)) {
    push('source_type', `source_type must be one of: ${Array.from(ALLOWED_SOURCE_TYPES).join(', ')}`);
  }
  if (input.tags !== undefined && (!Array.isArray(input.tags) || input.tags.some((tag) => typeof tag !== 'string' || tag.trim() === ''))) {
    push('tags', 'tags must be an array of non-empty strings');
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      path: input.path.trim(),
      category: input.category,
      lifecycle_stage: input.lifecycle_stage || 'raw',
      source_type: input.source_type || 'cli',
      source_ref: input.source_ref || null,
      mime_type: input.mime_type || 'application/octet-stream',
      retention_policy: input.retention_policy || 'standard',
      metadata: input.metadata && typeof input.metadata === 'object' && !Array.isArray(input.metadata) ? input.metadata : {},
      tags: input.tags ? Array.from(new Set(input.tags.map((tag) => tag.trim()))).sort() : [],
      copy: Boolean(input.copy),
    },
  };
}
