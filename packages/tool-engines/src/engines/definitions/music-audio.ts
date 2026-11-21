/**
 * Music, Audio Production & Creative Design Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. BPM Tapper & Delay / Reverb Millisecond Calculator
export const bpmDelayCalculatorTool = defineTool({
  id: 'bpm-tapper-delay-reverb-millisecond-calculator',
  slug: 'bpm-tapper-delay-reverb-millisecond-calculator',
  title: 'BPM to Delay & Reverb Millisecond Calculator',
  summary: 'Convert song tempo (BPM) into exact delay times (1/4, 1/8 dotted, 1/16 triplet) and reverb pre-delay/decay milliseconds.',
  category: 'Music & Creative Audio',
  categoryId: 'music-audio-production-creative-studios',
  status: 'ready',
  inputs: [
    { id: 'bpm', label: 'Song Tempo (BPM)', type: 'number', defaultValue: 120, min: 20, max: 300, unit: 'BPM', required: true }
  ],
  examples: [
    { label: '120 BPM standard delay timings', values: { bpm: 120 } },
    { label: '140 BPM EDM / Trap tempo', values: { bpm: 140 } }
  ],
  run(inputs) {
    const bpm = Number(inputs.bpm ?? 120);
    const quarterMs = 60000 / bpm;

    const quarter = Math.round(quarterMs);
    const eighth = Math.round(quarterMs / 2);
    const sixteenth = Math.round(quarterMs / 4);
    const dottedEighth = Math.round((quarterMs / 2) * 1.5);
    const tripletEighth = Math.round((quarterMs / 2) * (2 / 3));

    // Reverb pre-delay (1/64 or 1/128)
    const preDelayMs = Math.round(quarterMs / 16);
    const reverbDecaySec = Number(((quarterMs * 4) / 1000).toFixed(2));

    return {
      bpm,
      quarter,
      eighth,
      sixteenth,
      dottedEighth,
      tripletEighth,
      preDelayMs,
      reverbDecaySec
    };
  },
  present(output) {
    return {
      headline: `1/4 Note = ${output.quarter} ms • Dotted 1/8 = ${output.dottedEighth} ms`,
      subheadline: `Reverb Pre-Delay: ${output.preDelayMs} ms • 1-Bar Decay: ${output.reverbDecaySec}s @ ${output.bpm} BPM`,
      badge: `${output.bpm} BPM`,
      details: [
        { label: 'Quarter Note (1/4)', value: `${output.quarter} ms` },
        { label: 'Dotted Eighth (1/8d)', value: `${output.dottedEighth} ms` },
        { label: 'Straight Eighth (1/8)', value: `${output.eighth} ms` },
        { label: 'Triplet Eighth (1/8t)', value: `${output.tripletEighth} ms` },
        { label: 'Sixteenth Note (1/16)', value: `${output.sixteenth} ms` },
        { label: 'Recommended Reverb Pre-Delay', value: `${output.preDelayMs} ms` }
      ],
      copyText: `120 BPM: 1/4 = ${output.quarter}ms, 1/8d = ${output.dottedEighth}ms, Reverb Pre-Delay = ${output.preDelayMs}ms`
    };
  }
});

// 2. Circle of Fifths & Scale/Chord Explorer
export const circleOfFifthsTool = defineTool({
  id: 'circle-of-fifths-scale-chord-explorer',
  slug: 'circle-of-fifths-scale-chord-explorer',
  title: 'Circle of Fifths & Musical Scale Explorer',
  summary: 'Lookup key signatures, sharps/flats count, relative minor, and diatonic chords (I, ii, iii, IV, V, vi, vii°) for any major key.',
  category: 'Music & Creative Audio',
  categoryId: 'music-audio-production-creative-studios',
  status: 'ready',
  inputs: [
    {
      id: 'key',
      label: 'Major Key',
      type: 'select',
      defaultValue: 'C',
      options: [
        { label: 'C Major (0 sharps/flats)', value: 'C' },
        { label: 'G Major (1 sharp: F#)', value: 'G' },
        { label: 'D Major (2 sharps: F#, C#)', value: 'D' },
        { label: 'A Major (3 sharps)', value: 'A' },
        { label: 'E Major (4 sharps)', value: 'E' },
        { label: 'F Major (1 flat: Bb)', value: 'F' },
        { label: 'Bb Major (2 flats)', value: 'Bb' }
      ]
    }
  ],
  examples: [
    { label: 'C Major Diatonic Chords', values: { key: 'C' } },
    { label: 'G Major Diatonic Chords', values: { key: 'G' } }
  ],
  run(inputs) {
    const k = String(inputs.key || 'C');

    const keyData: Record<string, { relativeMinor: string; accidentals: string; chords: string[] }> = {
      C: { relativeMinor: 'A minor', accidentals: 'Natural (No sharps or flats)', chords: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'] },
      G: { relativeMinor: 'E minor', accidentals: '1 Sharp (F#)', chords: ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim'] },
      D: { relativeMinor: 'B minor', accidentals: '2 Sharps (F#, C#)', chords: ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#dim'] },
      A: { relativeMinor: 'F# minor', accidentals: '3 Sharps (F#, C#, G#)', chords: ['A', 'Bm', 'C#m', 'D', 'E', 'F#m', 'G#dim'] },
      E: { relativeMinor: 'C# minor', accidentals: '4 Sharps (F#, C#, G#, D#)', chords: ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#dim'] },
      F: { relativeMinor: 'D minor', accidentals: '1 Flat (Bb)', chords: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'Edim'] },
      Bb: { relativeMinor: 'G minor', accidentals: '2 Flats (Bb, Eb)', chords: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'Adim'] }
    };

    const data = keyData[k] || keyData.C;

    return {
      key: `${k} Major`,
      relativeMinor: data.relativeMinor,
      accidentals: data.accidentals,
      chords: data.chords.join(' - ')
    };
  },
  present(output) {
    return {
      headline: `${output.key} (Relative: ${output.relativeMinor})`,
      subheadline: `Diatonic Chords: ${output.chords}`,
      badge: output.key,
      details: [
        { label: 'Tonic Key', value: output.key },
        { label: 'Relative Minor', value: output.relativeMinor },
        { label: 'Key Signature', value: output.accidentals },
        { label: 'I - ii - iii - IV - V - vi - vii°', value: output.chords }
      ],
      copyText: `${output.key}: ${output.chords} (Relative: ${output.relativeMinor})`
    };
  }
});

// 3. Interactive Metronome with Tap Tempo
export const metronomeTool = defineTool({
  id: 'interactive-metronome-with-tap-tempo',
  slug: 'interactive-metronome-with-tap-tempo',
  title: 'Interactive Metronome & Tap Tempo',
  summary: 'Measure musical tempo in Beats Per Minute and classical tempo markings (Adagio, Andante, Moderato, Allegro, Presto).',
  category: 'Music & Creative Audio',
  categoryId: 'music-audio-production-creative-studios',
  status: 'ready',
  inputs: [
    { id: 'bpm', label: 'Beats Per Minute (BPM)', type: 'number', defaultValue: 120, min: 30, max: 280, unit: 'BPM', required: true }
  ],
  examples: [
    { label: 'Moderato 108 BPM', values: { bpm: 108 } },
    { label: 'Allegro 132 BPM', values: { bpm: 132 } }
  ],
  run(inputs) {
    const bpm = Number(inputs.bpm ?? 120);

    let marking = 'Moderato';
    if (bpm < 60) marking = 'Largo / Lento (Slow & Broad)';
    else if (bpm < 76) marking = 'Adagio (Slow & Stately)';
    else if (bpm < 108) marking = 'Andante (Walking Pace)';
    else if (bpm < 120) marking = 'Moderato (Moderate)';
    else if (bpm < 168) marking = 'Allegro (Fast & Bright)';
    else marking = 'Presto (Very Fast)';

    const beatIntervalMs = Math.round(60000 / bpm);

    return {
      bpm,
      marking,
      beatIntervalMs
    };
  },
  present(output) {
    return {
      headline: `${output.bpm} BPM (${output.marking})`,
      subheadline: `Click interval: 1 beat every ${output.beatIntervalMs} milliseconds`,
      badge: `${output.bpm} BPM`,
      details: [
        { label: 'Tempo', value: `${output.bpm} BPM` },
        { label: 'Classical Marking', value: output.marking },
        { label: 'Beat Interval', value: `${output.beatIntervalMs} ms` }
      ],
      copyText: `${output.bpm} BPM (${output.marking})`
    };
  }
});
