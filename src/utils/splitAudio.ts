/**
 * Splits a single batched TTS AudioBuffer (multiple lines separated by short pauses)
 * into individual per-clip AudioBuffers using RMS silence-gap detection aligned to
 * each line's proportional character length. Eliminates N-per-clip API calls!
 */
export function splitAudioBufferByLines(
  ctx: AudioContext,
  source: AudioBuffer,
  lines: string[]
): AudioBuffer[] {
  const count = lines.length;
  if (count <= 0) return [];
  if (count === 1) return [source];

  const sampleRate = source.sampleRate;
  const totalSamples = source.length;
  const channelData = source.getChannelData(0);

  // Compute expected split fractions from character counts
  const weights = lines.map((l) => Math.max(4, l.replace(/\s+/g, ' ').trim().length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const expectedSplits: number[] = [];
  let acc = 0;
  for (let i = 0; i < count - 1; i += 1) {
    acc += weights[i];
    expectedSplits.push(Math.round((acc / totalWeight) * totalSamples));
  }

  // Analyze 20ms RMS windows to detect quiet silence gaps
  const windowSize = Math.max(256, Math.round(sampleRate * 0.02));
  const numWindows = Math.floor(totalSamples / windowSize);
  const rms = new Float32Array(numWindows);
  let maxRms = 0.0001;
  for (let w = 0; w < numWindows; w += 1) {
    const start = w * windowSize;
    let sumSq = 0;
    for (let s = 0; s < windowSize; s += 1) {
      const v = channelData[start + s];
      sumSq += v * v;
    }
    const r = Math.sqrt(sumSq / windowSize);
    rms[w] = r;
    if (r > maxRms) maxRms = r;
  }

  // Find candidate quiet gaps (>= 120ms below 9% of peak RMS)
  const silenceThreshold = Math.max(0.008, maxRms * 0.09);
  const minGapWindows = 6; // ~120ms
  const gaps: { center: number; length: number }[] = [];
  let gStart = -1;
  for (let w = 0; w < numWindows; w += 1) {
    if (rms[w] < silenceThreshold) {
      if (gStart === -1) gStart = w;
    } else if (gStart !== -1) {
      const len = w - gStart;
      if (len >= minGapWindows && gStart > 4 && w < numWindows - 4) {
        gaps.push({
          center: Math.round(((gStart + w) / 2) * windowSize),
          length: len,
        });
      }
      gStart = -1;
    }
  }

  // Pick the best silence gap near each expected proportional split point
  const used = new Set<number>();
  const splitPoints: number[] = [];
  let minSample = Math.round(sampleRate * 0.25);

  for (let i = 0; i < count - 1; i += 1) {
    const expected = expectedSplits[i];
    const searchRadius = Math.max(sampleRate * 2.2, totalSamples * 0.22);

    let bestGapIdx = -1;
    let bestScore = Infinity;

    for (let g = 0; g < gaps.length; g += 1) {
      if (used.has(g)) continue;
      const gap = gaps[g];
      if (gap.center <= minSample + sampleRate * 0.25) continue;
      if (gap.center >= totalSamples - sampleRate * 0.25) continue;
      const dist = Math.abs(gap.center - expected);
      if (dist > searchRadius) continue;
      // Favor longer pauses closer to the expected character ratio
      const score = dist - gap.length * windowSize * 0.65;
      if (score < bestScore) {
        bestScore = score;
        bestGapIdx = g;
      }
    }

    if (bestGapIdx !== -1) {
      used.add(bestGapIdx);
      const chosen = gaps[bestGapIdx].center;
      splitPoints.push(chosen);
      minSample = chosen;
    } else {
      const fallback = Math.max(minSample + Math.round(sampleRate * 0.35), expected);
      const clamped = Math.min(totalSamples - Math.round(sampleRate * 0.25), fallback);
      splitPoints.push(clamped);
      minSample = clamped;
    }
  }

  // Slice into clean AudioBuffers with subtle 15ms fade in/out to avoid clicks
  const boundaries = [0, ...splitPoints, totalSamples];
  const fadeSamples = Math.round(sampleRate * 0.015);
  const results: AudioBuffer[] = [];

  for (let i = 0; i < count; i += 1) {
    const start = Math.max(0, boundaries[i]);
    const end = Math.min(totalSamples, boundaries[i + 1]);
    const len = Math.max(1, end - start);
    const seg = ctx.createBuffer(source.numberOfChannels, len, sampleRate);

    for (let ch = 0; ch < source.numberOfChannels; ch += 1) {
      const srcData = source.getChannelData(ch);
      const dstData = seg.getChannelData(ch);
      dstData.set(srcData.subarray(start, start + len));
      const f = Math.min(fadeSamples, Math.floor(len / 3));
      for (let k = 0; k < f; k += 1) {
        const gain = k / f;
        dstData[k] *= gain;
        dstData[len - 1 - k] *= gain;
      }
    }
    results.push(seg);
  }

  return results;
}
