import type { BriefingReport } from '@/types';

export function buildBriefingMarkdown(briefing: BriefingReport): string {
  const lines: string[] = [];

  lines.push(`# Macro & Crypto Signal Desk — Research Briefing`);
  lines.push('');
  lines.push(`- **Generated At:** ${briefing.generatedAt}`);
  lines.push(`- **Mode:** ${briefing.mode.toUpperCase()}`);
  lines.push(`- **Question:** ${briefing.question}`);
  lines.push(`- **Synthesizer:** ${briefing.synthesizer}${briefing.modelName ? ` (${briefing.modelName})` : ''}`);
  lines.push(
    `- **Baseline:** ${
      briefing.deltas.baselineGeneratedAt
        ? `${briefing.deltas.baselineGeneratedAt} (ID: ${briefing.deltas.baselineId})`
        : 'None (initial baseline)'
    }`
  );
  lines.push(`- **Feed Snapshot Time:** ${briefing.signals.fetchedAt}`);
  lines.push('');

  lines.push(`## What Changed & Confidence Level (${briefing.confidence.level.toUpperCase()})`);
  lines.push('');
  lines.push(`> ${briefing.summary.headline}`);
  lines.push('');
  lines.push(`**Confidence Rationale:** ${briefing.confidence.rationale}`);
  lines.push('');

  lines.push('### Observed Changes (Verified Data)');
  for (const item of briefing.summary.observedChanges) {
    lines.push(`- ${item}`);
  }
  lines.push('');

  lines.push('### Interpretations (Analytical Hypotheses)');
  for (const item of briefing.summary.interpretations) {
    lines.push(`- ${item}`);
  }
  lines.push('');

  if (briefing.summary.competingHypotheses?.length) {
    lines.push('### Competing Hypotheses');
    for (const item of briefing.summary.competingHypotheses) {
      lines.push(`- ${item}`);
    }
    lines.push('');
  }

  if (briefing.summary.crossSignalNotes?.length) {
    lines.push('### Cross-Signal Agreement & Conflict');
    for (const item of briefing.summary.crossSignalNotes) {
      lines.push(`- ${item}`);
    }
    lines.push('');
  }

  lines.push('## Signal Columns');
  lines.push('');
  lines.push('### 1. Macro & Fed');
  for (const b of briefing.columns.macroFed) {
    lines.push(`- ${b}`);
  }
  lines.push('');

  lines.push('### 2. Crypto Watchlist');
  for (const b of briefing.columns.cryptoWatchlist) {
    lines.push(`- ${b}`);
  }
  lines.push('');

  lines.push('### 3. Prediction Odds (Polymarket)');
  for (const b of briefing.columns.predictionOdds) {
    lines.push(`- ${b}`);
  }
  lines.push('');

  lines.push('## Sources & Citations');
  for (const src of briefing.signals.sources) {
    lines.push(
      `- [${src.title}](${src.url}) — *${src.provider}* | Status: \`${src.status}\` | Observed: ${
        src.observedAt ?? 'N/A'
      }${src.note ? ` | Note: ${src.note}` : ''}`
    );
  }
  lines.push('');

  lines.push('## Caveats & Disclaimers');
  for (const note of briefing.summary.uncertaintyNotes) {
    lines.push(`- ${note}`);
  }
  lines.push(
    '- **Not financial advice.** Public feeds (Coinbase, Frankfurter/ECB daily reference FX, Fed RSS, Polymarket Gamma) are subject to upstream availability and reference-rate timing bounds.'
  );

  return lines.join('\n');
}

export function downloadBriefingMarkdown(briefing: BriefingReport): void {
  const md = buildBriefingMarkdown(briefing);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const datePart = briefing.generatedAt.slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `signal-desk-briefing-${datePart}-${briefing.mode}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
