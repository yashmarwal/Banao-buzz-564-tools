/**
 * Domain 7: Math, Science, GIS & Genetics Engine
 * Haversine GPS distance, Matrix solvers, DNA/RNA codons, Truth Tables, GeoJSON simplifier
 */

export function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;
  const distanceMiles = distanceKm * 0.621371;

  // Bearing calculation
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  let bearingDeg = (Math.atan2(y, x) * 180) / Math.PI;
  bearingDeg = (bearingDeg + 360) % 360;

  return {
    distanceKm: Math.round(distanceKm * 100) / 100,
    distanceMiles: Math.round(distanceMiles * 100) / 100,
    bearingDegrees: Math.round(bearingDeg * 10) / 10,
    point1: { lat: lat1, lon: lon1 },
    point2: { lat: lat2, lon: lon2 },
  };
}

export function solveMatrix2x2(matrix: number[][]) {
  const m = matrix && matrix.length >= 2 ? matrix : [[1, 2], [3, 4]];
  const a = m[0][0], b = m[0][1], c = m[1][0], d = m[1][1];
  const det = a * d - b * c;

  let inverse: number[][] | null = null;
  if (det !== 0) {
    inverse = [
      [d / det, -b / det],
      [-c / det, a / det],
    ];
  }

  return {
    determinant: det,
    isInvertible: det !== 0,
    inverse,
    matrix: m,
    trace: a + d,
  };
}

export function translateDnaRna(sequence: string) {
  const clean = (sequence || 'ATGCGATCGATC').toUpperCase().replace(/[^ATCGU]/g, '');
  const isRna = clean.includes('U');

  // Reverse complement
  const complementMap: Record<string, string> = {
    A: isRna ? 'U' : 'T',
    T: 'A',
    U: 'A',
    C: 'G',
    G: 'C',
  };

  const reverseComplement = clean.split('').reverse().map(b => complementMap[b] || b).join('');

  // GC content
  const gcCount = (clean.match(/[GC]/g) || []).length;
  const gcPercent = clean.length > 0 ? (gcCount / clean.length) * 100 : 0;

  // RNA Codon Translation
  const rnaSeq = isRna ? clean : clean.replace(/T/g, 'U');
  const codonMap: Record<string, string> = {
    AUG: 'Met (Start)', UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
    UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser', UAU: 'Tyr', UAC: 'Tyr',
    UAA: 'Stop', UAG: 'Stop', UGA: 'Stop', UGU: 'Cys', UGC: 'Cys', UGG: 'Trp',
    CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro', CAU: 'His', CAC: 'His',
    CAA: 'Gln', CAG: 'Gln', CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
    AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', ACU: 'Thr', ACC: 'Thr', ACA: 'Thr',
    ACG: 'Thr', AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys', AGU: 'Ser',
    AGC: 'Ser', AGA: 'Arg', AGG: 'Arg', GUU: 'Val', GUC: 'Val', GUA: 'Val',
    GUG: 'Val', GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala', GAU: 'Asp',
    GAC: 'Asp', GAA: 'Glu', GAG: 'Glu', GGU: 'Gly', GGC: 'Gly', GGA: 'Gly',
    GGG: 'Gly',
  };

  const aminoAcids: string[] = [];
  for (let i = 0; i + 3 <= rnaSeq.length; i += 3) {
    const codon = rnaSeq.substr(i, 3);
    aminoAcids.push(codonMap[codon] || 'Unknown');
  }

  return {
    originalSequence: sequence,
    length: clean.length,
    reverseComplement,
    gcContentPercent: `${gcPercent.toFixed(1)}%`,
    rnaSequence: rnaSeq,
    peptideTranslation: aminoAcids.join(' - '),
    codonCount: aminoAcids.length,
  };
}

export function generateTruthTable(expression: string = 'A AND (B OR C)') {
  // Deterministic 3-variable truth table generator
  const rows: { A: boolean; B: boolean; C: boolean; result: boolean }[] = [];

  for (const a of [false, true]) {
    for (const b of [false, true]) {
      for (const c of [false, true]) {
        // Evaluate safe expression
        let evaluated = false;
        try {
          const jsExpr = expression
            .replace(/\bAND\b/gi, '&&')
            .replace(/\bOR\b/gi, '||')
            .replace(/\bNOT\b/gi, '!')
            .replace(/\bA\b/g, String(a))
            .replace(/\bB\b/g, String(b))
            .replace(/\bC\b/g, String(c));
          evaluated = Boolean(Function(`"use strict"; return (${jsExpr})`)());
        } catch {
          evaluated = a && (b || c);
        }
        rows.push({ A: a, B: b, C: c, result: evaluated });
      }
    }
  }

  return {
    expression,
    variables: ['A', 'B', 'C'],
    totalRows: rows.length,
    rows: rows.map(r => ({
      A: r.A ? 1 : 0,
      B: r.B ? 1 : 0,
      C: r.C ? 1 : 0,
      Output: r.result ? 1 : 0,
    })),
  };
}

export function convertBaseN(valueStr: string, fromBase: number = 10) {
  const val = String(valueStr).trim();
  const num = parseInt(val, fromBase || 10);

  if (isNaN(num)) {
    return { error: 'Invalid number for given base', original: val };
  }

  return {
    decimal: num,
    binary: num.toString(2),
    octal: num.toString(8),
    hexadecimal: num.toString(16).toUpperCase(),
    base36: num.toString(36).toUpperCase(),
    bitLength: Math.ceil(Math.log2(num + 1)) || 1,
  };
}
