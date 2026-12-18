import type { BriefingReport } from '@/types';

export const MAX_BRIEFING_BYTES = 64 * 1024; // 64KB

export interface ValidationResult {
  valid: boolean;
  error?: string;
  byteSize?: number;
}

export function validateBriefingPayload(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Briefing payload must be a JSON object.' };
  }

  const doc = payload as Partial<BriefingReport>;

  if (typeof doc.id !== 'string' || doc.id.trim().length === 0) {
    return { valid: false, error: 'Missing or invalid string field: id.' };
  }
  if (typeof doc.generatedAt !== 'string' || Number.isNaN(Date.parse(doc.generatedAt))) {
    return { valid: false, error: 'Missing or invalid ISO timestamp: generatedAt.' };
  }
  if (doc.mode !== 'quick' && doc.mode !== 'deep') {
    return { valid: false, error: 'Invalid mode: must be "quick" or "deep".' };
  }
  if (typeof doc.question !== 'string') {
    return { valid: false, error: 'Missing or invalid string field: question.' };
  }
  if (
    !doc.confidence ||
    typeof doc.confidence !== 'object' ||
    !['low', 'medium', 'high'].includes(doc.confidence.level)
  ) {
    return { valid: false, error: 'Missing or invalid confidence object.' };
  }
  if (
    !doc.summary ||
    typeof doc.summary !== 'object' ||
    typeof doc.summary.headline !== 'string' ||
    !Array.isArray(doc.summary.observedChanges) ||
    !Array.isArray(doc.summary.interpretations)
  ) {
    return { valid: false, error: 'Missing or invalid summary structure.' };
  }
  if (
    !doc.columns ||
    typeof doc.columns !== 'object' ||
    !Array.isArray(doc.columns.macroFed) ||
    !Array.isArray(doc.columns.cryptoWatchlist) ||
    !Array.isArray(doc.columns.predictionOdds)
  ) {
    return { valid: false, error: 'Missing or invalid columns structure.' };
  }
  if (!doc.signals || typeof doc.signals !== 'object') {
    return { valid: false, error: 'Missing or invalid signals snapshot.' };
  }
  if (!doc.deltas || typeof doc.deltas !== 'object') {
    return { valid: false, error: 'Missing or invalid deltas object.' };
  }

  const serialized = JSON.stringify(doc);
  const byteSize = Buffer.byteLength(serialized, 'utf8');

  if (byteSize > MAX_BRIEFING_BYTES) {
    return {
      valid: false,
      error: `Briefing exceeds 64KB size guard (${byteSize} bytes > ${MAX_BRIEFING_BYTES} bytes).`,
      byteSize,
    };
  }

  return { valid: true, byteSize };
}
