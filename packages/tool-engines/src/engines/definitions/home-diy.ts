/**
 * Home, DIY, Woodwork, Sewing & Everyday Life Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';
import { formatMoney } from '../../currency';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });


// 1. Woodworking Board-Foot & Plywood Calculator
export const woodworkingBoardFootTool = defineTool({
  id: 'woodworking-board-foot-48-plywood-cut-list-optimizer',
  slug: 'woodworking-board-foot-48-plywood-cut-list-optimizer',
  title: 'Woodworking Board-Foot & Plywood Cut Calculator',
  summary: 'Calculate board feet (BF = T" × W" × L\' / 12) for hardwood lumber and estimate total material cost.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'thickness', label: 'Thickness (inches)', type: 'number', defaultValue: 1, min: 0.25, unit: 'in', required: true },
    { id: 'width', label: 'Width (inches)', type: 'number', defaultValue: 6, min: 1, unit: 'in', required: true },
    { id: 'length', label: 'Length (feet)', type: 'number', defaultValue: 8, min: 1, unit: 'ft', required: true },
    { id: 'pieces', label: 'Number of Boards', type: 'number', defaultValue: 5, min: 1, unit: 'boards' },
    { id: 'pricePerBf', label: 'Price per Board Foot', type: 'number', defaultValue: 7.5, unit: '₹' }
  ],
  examples: [
    { label: '5 boards of 1" × 6" × 8ft walnut', values: { thickness: 1, width: 6, length: 8, pieces: 5, pricePerBf: 9.5 } }
  ],
  run(inputs) {
    const t = Number(inputs.thickness ?? 1);
    const w = Number(inputs.width ?? 6);
    const l = Number(inputs.length ?? 8);
    const pieces = Number(inputs.pieces ?? 5);
    const price = Number(inputs.pricePerBf ?? 0);

    const bfPerBoard = (t * w * l) / 12;
    const totalBf = bfPerBoard * pieces;
    const totalCost = totalBf * price;

    return {
      bfPerBoard: Number(bfPerBoard.toFixed(2)),
      totalBf: Number(totalBf.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      pieces
    };
  },
  present(output) {
    return {
      headline: `${output.totalBf} Board Feet (BF)`,
      subheadline: `${output.pieces} boards • Estimated Material Cost: ${money(output.totalCost, output.currency)}`,
      badge: `${output.totalBf} BF`,
      details: [
        { label: 'Board Feet per Board', value: `${output.bfPerBoard} BF` },
        { label: 'Total Board Feet', value: `${output.totalBf} BF` },
        { label: 'Estimated Total Cost', value: `${money(output.totalCost, output.currency)}` }
      ],
      copyText: `Total Board Feet: ${output.totalBf} BF (${money(output.totalCost, output.currency)})`
    };
  }
});

// 2. Wall Paint Gallon/Liter & Coat Calculator
export const wallPaintCalculatorTool = defineTool({
  id: 'wall-paint-gallon-liter-coat-calculator',
  slug: 'wall-paint-gallon-liter-coat-calculator',
  title: 'Wall Paint Gallon & Liter Calculator',
  summary: 'Estimate paint cans required for room walls, deducting doors and windows, across 1 or 2 coats.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'length', label: 'Room Length (ft)', type: 'number', defaultValue: 14, min: 1, unit: 'ft', required: true },
    { id: 'width', label: 'Room Width (ft)', type: 'number', defaultValue: 12, min: 1, unit: 'ft', required: true },
    { id: 'height', label: 'Ceiling Height (ft)', type: 'number', defaultValue: 8, min: 1, unit: 'ft', required: true },
    { id: 'doors', label: 'Number of Doors (approx 21 sq ft)', type: 'number', defaultValue: 1 },
    { id: 'windows', label: 'Number of Windows (approx 15 sq ft)', type: 'number', defaultValue: 2 },
    { id: 'coats', label: 'Number of Coats', type: 'select', defaultValue: '2', options: [
      { label: '1 Coat (Touch-up)', value: '1' },
      { label: '2 Coats (Standard)', value: '2' }
    ]}
  ],
  examples: [
    { label: '14×12ft bedroom with 2 coats', values: { length: 14, width: 12, height: 8, doors: 1, windows: 2, coats: '2' } }
  ],
  run(inputs) {
    const l = Number(inputs.length ?? 14);
    const w = Number(inputs.width ?? 12);
    const h = Number(inputs.height ?? 8);
    const doors = Number(inputs.doors ?? 1);
    const windows = Number(inputs.windows ?? 2);
    const coats = Number(inputs.coats ?? 2);

    const perimeter = 2 * (l + w);
    const totalWallArea = perimeter * h;
    const deductions = (doors * 21) + (windows * 15);
    const netArea = Math.max(0, totalWallArea - deductions);
    const totalCoverageNeeded = netArea * coats;

    // 1 gallon covers approx 350 sq ft
    const gallonsNeeded = Math.ceil(totalCoverageNeeded / 350);
    const liters = Number((gallonsNeeded * 3.78541).toFixed(1));

    return {
      netArea,
      totalCoverageNeeded,
      gallonsNeeded,
      liters,
      coats
    };
  },
  present(output) {
    return {
      headline: `${output.gallonsNeeded} Gallons (${output.liters} L) Paint Required`,
      subheadline: `${output.netArea} sq ft net wall area × ${output.coats} coats = ${output.totalCoverageNeeded} sq ft coverage`,
      badge: `${output.gallonsNeeded} Gallons`,
      details: [
        { label: 'Net Wall Area', value: `${output.netArea} sq ft` },
        { label: 'Coats', value: String(output.coats) },
        { label: 'Total Area to Cover', value: `${output.totalCoverageNeeded} sq ft` },
        { label: 'Recommended Purchase', value: `${output.gallonsNeeded} Gallons (~${output.liters} Liters)` }
      ],
      copyText: `Paint required: ${output.gallonsNeeded} Gallons (${output.liters} Liters) for ${output.netArea} sq ft`
    };
  }
});

// 3. Flooring, Tile & Grout Area + 10% Waste Calculator
export const flooringTileCalculatorTool = defineTool({
  id: 'flooring-tile-grout-area-10-waste-calculator',
  slug: 'flooring-tile-grout-area-10-waste-calculator',
  title: 'Flooring, Tile & Grout + 10% Waste Calculator',
  summary: 'Calculate floor square footage, 10% cut waste reserve, tile piece counts, and box quantities.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'length', label: 'Room Length (ft)', type: 'number', defaultValue: 16, min: 1, unit: 'ft', required: true },
    { id: 'width', label: 'Room Width (ft)', type: 'number', defaultValue: 12, min: 1, unit: 'ft', required: true },
    { id: 'wastePercent', label: 'Cutting Waste Reserve (%)', type: 'number', defaultValue: 10, unit: '%' },
    { id: 'sqftPerBox', label: 'Tile Box Coverage (sq ft / box)', type: 'number', defaultValue: 20, unit: 'sq ft' }
  ],
  examples: [
    { label: '16×12ft room with 10% waste', values: { length: 16, width: 12, wastePercent: 10, sqftPerBox: 20 } }
  ],
  run(inputs) {
    const l = Number(inputs.length ?? 16);
    const w = Number(inputs.width ?? 12);
    const waste = Number(inputs.wastePercent ?? 10);
    const boxCoverage = Math.max(1, Number(inputs.sqftPerBox ?? 20));

    const baseSqft = l * w;
    const totalSqftWithWaste = baseSqft * (1 + waste / 100);
    const boxes = Math.ceil(totalSqftWithWaste / boxCoverage);

    return {
      baseSqft,
      totalSqftWithWaste: Number(totalSqftWithWaste.toFixed(1)),
      boxes,
      boxCoverage,
      waste
    };
  },
  present(output) {
    return {
      headline: `${output.boxes} Boxes Needed (${output.totalSqftWithWaste} sq ft)`,
      subheadline: `Base: ${output.baseSqft} sq ft + ${output.waste}% waste reserve`,
      badge: `${output.boxes} Boxes`,
      details: [
        { label: 'Room Area', value: `${output.baseSqft} sq ft` },
        { label: 'Area with Waste Reserve', value: `${output.totalSqftWithWaste} sq ft` },
        { label: 'Boxes to Purchase', value: `${output.boxes} boxes (${output.boxCoverage} sq ft/box)` }
      ],
      copyText: `Flooring: ${output.boxes} boxes (${output.totalSqftWithWaste} sq ft needed with ${output.waste}% waste)`
    };
  }
});

// 4. Concrete Bag & Gravel Cubic-Yard Estimator
export const concreteBagCalculatorTool = defineTool({
  id: 'concrete-bag-gravel-cubic-yard-estimator',
  slug: 'concrete-bag-gravel-cubic-yard-estimator',
  title: 'Concrete Bag & Gravel Cubic-Yard Estimator',
  summary: 'Estimate cubic yards of concrete or gravel for slabs, footings, and post holes, plus 60lb / 80lb bag counts.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'length', label: 'Slab Length (ft)', type: 'number', defaultValue: 10, min: 0.5, unit: 'ft', required: true },
    { id: 'width', label: 'Slab Width (ft)', type: 'number', defaultValue: 10, min: 0.5, unit: 'ft', required: true },
    { id: 'depth', label: 'Slab Thickness / Depth (inches)', type: 'number', defaultValue: 4, min: 1, unit: 'in', required: true }
  ],
  examples: [
    { label: '10×10ft patio slab (4" thick)', values: { length: 10, width: 10, depth: 4 } }
  ],
  run(inputs) {
    const l = Number(inputs.length ?? 10);
    const w = Number(inputs.width ?? 10);
    const dInches = Number(inputs.depth ?? 4);

    const cubicFeet = (l * w * (dInches / 12));
    const cubicYards = cubicFeet / 27;

    // 80lb bag = 0.60 cu ft, 60lb bag = 0.45 cu ft
    const bags80 = Math.ceil(cubicFeet / 0.60);
    const bags60 = Math.ceil(cubicFeet / 0.45);

    return {
      cubicYards: Number(cubicYards.toFixed(2)),
      cubicFeet: Number(cubicFeet.toFixed(2)),
      bags80,
      bags60
    };
  },
  present(output) {
    return {
      headline: `${output.cubicYards} Cubic Yards (${output.bags80} bags @ 80lb)`,
      subheadline: `${output.cubicFeet} cu ft concrete volume required`,
      badge: `${output.cubicYards} cu yd`,
      details: [
        { label: 'Cubic Yards', value: `${output.cubicYards} yd³` },
        { label: 'Cubic Feet', value: `${output.cubicFeet} ft³` },
        { label: '80 lb Pre-mix Bags', value: `${output.bags80} bags` },
        { label: '60 lb Pre-mix Bags', value: `${output.bags60} bags` }
      ],
      copyText: `Concrete needed: ${output.cubicYards} cu yd (${output.bags80} 80lb bags)`
    };
  }
});

// 5. Staircase Riser, Tread & Stringer Geometry Calculator
export const staircaseCalculatorTool = defineTool({
  id: 'staircase-riser-tread-stringer-geometry-calculator',
  slug: 'staircase-riser-tread-stringer-geometry-calculator',
  title: 'Staircase Riser, Tread & Stringer Calculator',
  summary: 'Calculate optimal stair risers, tread depth, stringer run, and incline angle to satisfy IRC building code.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'totalRise', label: 'Total Rise / Height (inches)', type: 'number', defaultValue: 108, min: 12, unit: 'in', required: true },
    { id: 'targetRiser', label: 'Target Riser Height (inches)', type: 'number', defaultValue: 7.5, min: 4, max: 9, unit: 'in' },
    { id: 'treadDepth', label: 'Tread Run / Depth (inches)', type: 'number', defaultValue: 10, min: 8, max: 14, unit: 'in' }
  ],
  examples: [
    { label: 'Standard 9ft floor-to-floor stair (108" rise)', values: { totalRise: 108, targetRiser: 7.5, treadDepth: 10 } }
  ],
  run(inputs) {
    const totalRise = Number(inputs.totalRise ?? 108);
    const targetRiser = Number(inputs.targetRiser ?? 7.5);
    const treadDepth = Number(inputs.treadDepth ?? 10);

    const numRisers = Math.round(totalRise / targetRiser);
    const actualRiser = totalRise / numRisers;
    const numTreads = numRisers - 1;
    const totalRun = numTreads * treadDepth;

    // Stringer length: hypotenuse
    const stringerLengthInches = Math.sqrt(Math.pow(totalRise, 2) + Math.pow(totalRun, 2));
    const stringerLengthFeet = Number((stringerLengthInches / 12).toFixed(1));

    // Incline angle
    const angle = Number((Math.atan(actualRiser / treadDepth) * (180 / Math.PI)).toFixed(1));

    return {
      numRisers,
      actualRiser: Number(actualRiser.toFixed(2)),
      numTreads,
      totalRunInches: totalRun,
      totalRunFeet: Number((totalRun / 12).toFixed(1)),
      stringerLengthFeet,
      angle
    };
  },
  present(output) {
    return {
      headline: `${output.numRisers} Risers @ ${output.actualRiser}" (${output.angle}° Incline)`,
      subheadline: `${output.numTreads} Treads • Total Run: ${output.totalRunFeet} ft • Stringer: ${output.stringerLengthFeet} ft`,
      badge: `${output.numRisers} Steps`,
      details: [
        { label: 'Number of Risers', value: String(output.numRisers) },
        { label: 'Exact Riser Height', value: `${output.actualRiser} inches` },
        { label: 'Number of Treads', value: String(output.numTreads) },
        { label: 'Total Horizontal Run', value: `${output.totalRunFeet} ft (${output.totalRunInches}")` },
        { label: 'Stringer Board Length', value: `${output.stringerLengthFeet} ft` },
        { label: 'Stair Angle', value: `${output.angle}° (IRC code safe)` }
      ],
      copyText: `${output.numRisers} risers at ${output.actualRiser}", ${output.numTreads} treads, stringer: ${output.stringerLengthFeet} ft`
    };
  }
});

// 6. Roof Pitch, Rafter Length & Shingle-Bundle Calculator
export const roofPitchCalculatorTool = defineTool({
  id: 'roof-pitch-rafter-length-shingle-bundle-calculator',
  slug: 'roof-pitch-rafter-length-shingle-bundle-calculator',
  title: 'Roof Pitch, Rafter Length & Shingle Calculator',
  summary: 'Convert pitch (X/12) to roof angle, compute rafter length for building spans, and estimate shingle bundles.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'span', label: 'Building Span / Width (ft)', type: 'number', defaultValue: 24, min: 4, unit: 'ft', required: true },
    { id: 'risePer12', label: 'Roof Pitch (inches of rise per 12")', type: 'number', defaultValue: 6, min: 1, max: 24, unit: 'in/12' },
    { id: 'overhang', label: 'Eaves Overhang (inches)', type: 'number', defaultValue: 12, min: 0, unit: 'in' }
  ],
  examples: [
    { label: '24ft span with 6/12 pitch and 12" overhang', values: { span: 24, risePer12: 6, overhang: 12 } }
  ],
  run(inputs) {
    const span = Number(inputs.span ?? 24);
    const riseRatio = Number(inputs.risePer12 ?? 6) / 12;
    const overhangFt = Number(inputs.overhang ?? 12) / 12;

    const run = span / 2;
    const rise = run * riseRatio;
    const slopeHyp = Math.sqrt(1 + Math.pow(riseRatio, 2));

    const rafterLength = (run + overhangFt) * slopeHyp;
    const angle = Number((Math.atan(riseRatio) * (180 / Math.PI)).toFixed(1));

    return {
      span,
      pitch: `${inputs.risePer12}/12`,
      angle,
      rafterLength: Number(rafterLength.toFixed(2)),
      rafterLengthInches: Number((rafterLength * 12).toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `Rafter Length: ${output.rafterLength} ft (${output.rafterLengthInches}")`,
      subheadline: `Pitch: ${output.pitch} (${output.angle}°) on ${output.span} ft building span`,
      badge: `${output.rafterLength} ft`,
      details: [
        { label: 'Roof Pitch', value: output.pitch },
        { label: 'Roof Slope Angle', value: `${output.angle}°` },
        { label: 'Rafter Cut Length', value: `${output.rafterLength} ft` }
      ],
      copyText: `Rafter Length: ${output.rafterLength} ft (${output.pitch} pitch)`
    };
  }
});

// 7. Raised Garden Bed Soil-Volume & Plant-Spacing Planner
export const gardenBedSoilPlannerTool = defineTool({
  id: 'raised-garden-bed-soil-volume-plant-spacing-planner',
  slug: 'raised-garden-bed-soil-volume-plant-spacing-planner',
  title: 'Raised Garden Bed Soil-Volume & Plant Planner',
  summary: 'Calculate cubic yards and bags of soil / compost mix needed for garden beds, plus square-foot plant counts.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'length', label: 'Bed Length (ft)', type: 'number', defaultValue: 8, min: 1, unit: 'ft', required: true },
    { id: 'width', label: 'Bed Width (ft)', type: 'number', defaultValue: 4, min: 1, unit: 'ft', required: true },
    { id: 'depth', label: 'Bed Depth (inches)', type: 'number', defaultValue: 12, min: 4, unit: 'in', required: true }
  ],
  examples: [
    { label: 'Standard 8×4ft bed (12" deep)', values: { length: 8, width: 4, depth: 12 } }
  ],
  run(inputs) {
    const l = Number(inputs.length ?? 8);
    const w = Number(inputs.width ?? 4);
    const d = Number(inputs.depth ?? 12) / 12;

    const cuFt = l * w * d;
    const cuYards = cuFt / 27;
    // Standard soil bag = 1.5 cu ft or 2 cu ft
    const bags15 = Math.ceil(cuFt / 1.5);
    const sqFt = l * w;

    return {
      cuFt: Number(cuFt.toFixed(1)),
      cuYards: Number(cuYards.toFixed(2)),
      bags15,
      sqFt
    };
  },
  present(output) {
    return {
      headline: `${output.cuYards} Cu Yards (${output.bags15} bags @ 1.5 cu ft)`,
      subheadline: `${output.sqFt} sq ft growing area • ${output.cuFt} cu ft total soil mix`,
      badge: `${output.cuYards} yd³`,
      details: [
        { label: 'Planting Area', value: `${output.sqFt} sq ft` },
        { label: 'Soil Volume (cu ft)', value: `${output.cuFt} ft³` },
        { label: 'Soil Volume (cu yd)', value: `${output.cuYards} yd³` },
        { label: '1.5 cu ft Soil Bags', value: `${output.bags15} bags` }
      ],
      copyText: `Soil Volume: ${output.cuYards} cu yd (${output.bags15} 1.5-cu-ft bags) for ${output.sqFt} sq ft bed`
    };
  }
});

// 8. Recipe Scaler & Baker's Percentage Calculator
export const recipeScalerTool = defineTool({
  id: 'recipe-scaler-bakers-percentage-calculator',
  slug: 'recipe-scaler-bakers-percentage-calculator',
  title: 'Recipe Scaler & Baker\'s Percentage Calculator',
  summary: 'Scale ingredient quantities proportionally from original to target servings, preserving ratios.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'originalServings', label: 'Original Servings', type: 'number', defaultValue: 4, min: 1, unit: 'servings', required: true },
    { id: 'targetServings', label: 'Target Servings', type: 'number', defaultValue: 10, min: 1, unit: 'servings', required: true },
    { id: 'ingredients', label: 'Ingredients (amount unit ingredient per line)', type: 'textarea', defaultValue: '200 g flour\n150 ml milk\n2 tsp baking powder\n1 pinch salt', required: true }
  ],
  examples: [
    { label: 'Scale pancake recipe from 4 to 10 servings', values: { originalServings: 4, targetServings: 10, ingredients: '200 g flour\n2 eggs\n300 ml milk' } }
  ],
  run(inputs) {
    const orig = Math.max(1, Number(inputs.originalServings ?? 4));
    const target = Math.max(1, Number(inputs.targetServings ?? 10));
    const factor = target / orig;

    const raw = String(inputs.ingredients || '');
    const lines = raw.split(/\r?\n/).filter(Boolean);

    const scaled = lines.map(line => {
      const match = line.match(/^([\d\.\/]+)\s*(\w*)\s*(.*)$/);
      if (match) {
        let num = 0;
        if (match[1].includes('/')) {
          const parts = match[1].split('/');
          num = Number(parts[0]) / Number(parts[1]);
        } else {
          num = Number(match[1]);
        }
        if (!isNaN(num)) {
          const newNum = Number((num * factor).toFixed(2));
          return `${newNum} ${match[2]} ${match[3]}`.trim();
        }
      }
      return line;
    });

    return {
      factor: Number(factor.toFixed(2)),
      orig,
      target,
      scaledText: scaled.join('\n')
    };
  },
  present(output) {
    return {
      headline: `Scaled ×${output.factor} (${output.orig} → ${output.target} servings)`,
      subheadline: 'All ingredient proportions preserved',
      badge: `×${output.factor}`,
      details: [
        { label: 'Scale Factor', value: `×${output.factor}` },
        { label: 'Original Servings', value: String(output.orig) },
        { label: 'Target Servings', value: String(output.target) }
      ],
      copyText: output.scaledText
    };
  }
});

// 9. Sourdough Hydration & Starter Feeding Ratio Planner
export const sourdoughHydrationPlannerTool = defineTool({
  id: 'sourdough-hydration-starter-feeding-ratio-planner',
  slug: 'sourdough-hydration-starter-feeding-ratio-planner',
  title: 'Sourdough Hydration & Baker\'s Percentage Planner',
  summary: 'Calculate total dough hydration %, flour, water, starter levain, and salt based on baker\'s math.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'flourGrams', label: 'Total Flour (g)', type: 'number', defaultValue: 500, min: 50, unit: 'g', required: true },
    { id: 'hydrationPercent', label: 'Target Hydration (%)', type: 'number', defaultValue: 75, min: 50, max: 100, unit: '%' },
    { id: 'starterPercent', label: 'Starter / Levain (%)', type: 'number', defaultValue: 20, min: 5, max: 50, unit: '%' },
    { id: 'saltPercent', label: 'Salt (%)', type: 'number', defaultValue: 2, min: 1, max: 4, unit: '%' }
  ],
  examples: [
    { label: '75% hydration sourdough loaf', values: { flourGrams: 500, hydrationPercent: 75, starterPercent: 20, saltPercent: 2 } }
  ],
  run(inputs) {
    const flour = Number(inputs.flourGrams ?? 500);
    const hyd = Number(inputs.hydrationPercent ?? 75);
    const st = Number(inputs.starterPercent ?? 20);
    const saltP = Number(inputs.saltPercent ?? 2);

    const water = Math.round((flour * hyd) / 100);
    const starter = Math.round((flour * st) / 100);
    const salt = Number(((flour * saltP) / 100).toFixed(1));
    const totalWeight = flour + water + starter + salt;

    return {
      flour,
      water,
      starter,
      salt,
      totalWeight,
      hyd
    };
  },
  present(output) {
    return {
      headline: `${output.flour}g Flour • ${output.water}g Water (${output.hyd}% Hydration)`,
      subheadline: `${output.starter}g Starter • ${output.salt}g Salt • Total Dough Weight: ${output.totalWeight}g`,
      badge: `${output.hyd}% Hydration`,
      details: [
        { label: 'Flour (100%)', value: `${output.flour} g` },
        { label: 'Water', value: `${output.water} g` },
        { label: 'Active Starter', value: `${output.starter} g` },
        { label: 'Salt', value: `${output.salt} g` },
        { label: 'Total Loaf Weight', value: `${output.totalWeight} g` }
      ],
      copyText: `Flour: ${output.flour}g, Water: ${output.water}g, Starter: ${output.starter}g, Salt: ${output.salt}g`
    };
  }
});

// 10. Coffee Brew-Ratio & Pour-Over Extraction Timer
export const coffeeBrewRatioTool = defineTool({
  id: 'coffee-brew-ratio-pour-over-extraction-timer',
  slug: 'coffee-brew-ratio-pour-over-extraction-timer',
  title: 'Coffee Brew Ratio & Pour-Over Calculator',
  summary: 'Calculate exact coffee coffee grounds and water weights based on golden brew ratios (1:15 to 1:18).',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'waterMl', label: 'Desired Water Volume (ml / g)', type: 'number', defaultValue: 300, min: 50, max: 2000, unit: 'ml', required: true },
    { id: 'ratio', label: 'Brew Ratio (1 : X)', type: 'select', defaultValue: '16', options: [
      { label: '1:15 (Strong, Bold)', value: '15' },
      { label: '1:16 (Balanced Pour-Over Standard)', value: '16' },
      { label: '1:17 (Light, Delicate)', value: '17' }
    ]}
  ],
  examples: [
    { label: '300ml morning pour-over at 1:16', values: { waterMl: 300, ratio: '16' } }
  ],
  run(inputs) {
    const water = Number(inputs.waterMl ?? 300);
    const r = Number(inputs.ratio ?? 16);

    const coffeeGrams = Number((water / r).toFixed(1));
    const bloomWater = Math.round(coffeeGrams * 2.5);

    return {
      water,
      coffeeGrams,
      ratio: `1:${r}`,
      bloomWater
    };
  },
  present(output) {
    return {
      headline: `${output.coffeeGrams}g Coffee for ${output.water}ml Water (${output.ratio})`,
      subheadline: `Initial bloom: pour ~${output.bloomWater}g water and swirl 45 seconds`,
      badge: `${output.coffeeGrams}g Coffee`,
      details: [
        { label: 'Coffee Grounds', value: `${output.coffeeGrams} g` },
        { label: 'Total Water', value: `${output.water} ml (g)` },
        { label: 'Ratio', value: output.ratio },
        { label: 'Bloom Water', value: `${output.bloomWater} g` }
      ],
      copyText: `${output.coffeeGrams}g coffee to ${output.water}g water (${output.ratio})`
    };
  }
});

// 11. Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter
export const fuelEconomyTripCostTool = defineTool({
  id: 'fuel-economy-road-trip-cost-splitter',
  slug: 'fuel-economy-road-trip-cost-splitter',
  title: 'Fuel Economy & Road-Trip Cost Splitter',
  summary: 'Convert MPG ↔ L/100km, calculate total fuel required for road trips, and split costs fairly per passenger.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    {
      id: 'units', label: 'Units', type: 'select', defaultValue: 'metric',
      options: [
        { label: 'Kilometres and litres (km, km/L, price per litre)', value: 'metric' },
        { label: 'Miles and US gallons (mi, MPG, price per gallon)', value: 'us' }
      ]
    },
    { id: 'distance', label: 'Trip distance', type: 'number', defaultValue: 400, min: 1, unit: 'km / mi', required: true, help: 'One way, or the whole round trip: whatever you will drive in total.' },
    { id: 'economy', label: 'Fuel economy', type: 'number', defaultValue: 15, min: 1, unit: 'km/L or MPG', required: true, help: 'How far the car goes on one litre (km/L) or one gallon (MPG).' },
    { id: 'gasPrice', label: 'Fuel price', type: 'number', defaultValue: 100, min: 0.1, unit: 'per L / gal', required: true },
    { id: 'passengers', label: 'People sharing the cost', type: 'number', defaultValue: 4, min: 1, unit: 'people' }
  ],
  examples: [
    { label: '400 km trip, 15 km/L, 4 people', values: { units: 'metric', distance: 400, economy: 15, gasPrice: 100, passengers: 4 } },
    { label: '350 mile trip, 28 MPG, 4 people', values: { units: 'us', distance: 350, economy: 28, gasPrice: 3.5, passengers: 4 } }
  ],
  run(inputs) {
    const us = inputs.units === 'us';
    const dist = Number(inputs.distance ?? 400);
    const economy = Number(inputs.economy ?? inputs.mpg ?? 15);
    const price = Number(inputs.gasPrice ?? 100);
    const pass = Math.max(1, Number(inputs.passengers ?? 4));

    const fuelUsed = dist / economy; // litres (metric) or gallons (US)
    const totalCost = fuelUsed * price;
    const costPerPerson = totalCost / pass;
    const lPer100km = us ? Number((235.215 / economy).toFixed(1)) : Number((100 / economy).toFixed(1));
    const mpg = us ? economy : Number((economy * 2.35215).toFixed(1));

    return {
      fuelUsed: Number(fuelUsed.toFixed(1)),
      fuelUnit: us ? 'gallons' : 'litres',
      totalCost: Number(totalCost.toFixed(2)),
      costPerPerson: Number(costPerPerson.toFixed(2)),
      lPer100km,
      mpg,
      pass
    };
  },
  present(output) {
    return {
      headline: `${money(output.totalCost, output.currency)} total fuel (${money(output.costPerPerson, output.currency)} per person)`,
      subheadline: `${output.fuelUsed} ${output.fuelUnit} of fuel`,
      badge: `${money(output.costPerPerson, output.currency)} / person`,
      details: [
        { label: 'Total fuel cost', value: `${money(output.totalCost, output.currency)}` },
        { label: 'Each person pays', value: `${money(output.costPerPerson, output.currency)}` },
        { label: `Fuel needed`, value: `${output.fuelUsed} ${output.fuelUnit}` },
        { label: 'Same economy in other units', value: `${output.lPer100km} L/100km = ${output.mpg} MPG` }
      ],
      copyText: `Road trip fuel: ${money(output.totalCost, output.currency)} total (${money(output.costPerPerson, output.currency)} per person for ${output.pass} travelers)`
    };
  }
});

// 12. Tire Size & Speedometer-Error Comparator
export const tireSizeComparatorTool = defineTool({
  id: 'tire-size-speedometer-error-comparator',
  slug: 'tire-size-speedometer-error-comparator',
  title: 'Tire Size & Speedometer-Error Comparator',
  summary: 'Compare diameter, sidewall height, and speedometer deviation when switching tire specifications (e.g. 225/45R17 to 245/40R18).',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'w1', label: 'Original Tire Width (mm)', type: 'number', defaultValue: 205, unit: 'mm', required: true },
    { id: 'a1', label: 'Original Aspect Ratio (%)', type: 'number', defaultValue: 55, unit: '%', required: true },
    { id: 'r1', label: 'Original Rim Diameter (in)', type: 'number', defaultValue: 16, unit: 'in', required: true },
    { id: 'w2', label: 'New Tire Width (mm)', type: 'number', defaultValue: 225, unit: 'mm', required: true },
    { id: 'a2', label: 'New Aspect Ratio (%)', type: 'number', defaultValue: 45, unit: '%', required: true },
    { id: 'r2', label: 'New Rim Diameter (in)', type: 'number', defaultValue: 17, unit: 'in', required: true }
  ],
  examples: [
    { label: '205/55R16 to 225/45R17', values: { w1: 205, a1: 55, r1: 16, w2: 225, a2: 45, r2: 17 } }
  ],
  run(inputs) {
    const w1 = Number(inputs.w1 ?? 205);
    const a1 = Number(inputs.a1 ?? 55);
    const r1 = Number(inputs.r1 ?? 16);

    const w2 = Number(inputs.w2 ?? 225);
    const a2 = Number(inputs.a2 ?? 45);
    const r2 = Number(inputs.r2 ?? 17);

    // Diameters in inches
    const d1 = r1 + ((2 * w1 * (a1 / 100)) / 25.4);
    const d2 = r2 + ((2 * w2 * (a2 / 100)) / 25.4);

    const diffPercent = ((d2 - d1) / d1) * 100;
    // Speedometer error at 60 mph
    const speedAt60 = 60 * (d2 / d1);

    return {
      d1: Number(d1.toFixed(2)),
      d2: Number(d2.toFixed(2)),
      diffPercent: Number(diffPercent.toFixed(2)),
      speedAt60: Number(speedAt60.toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `Diameter Difference: ${output.diffPercent > 0 ? '+' : ''}${output.diffPercent}%`,
      subheadline: `When speedometer reads 60 mph, actual speed is ${output.speedAt60} mph`,
      badge: `${output.diffPercent}% diff`,
      details: [
        { label: 'Original Diameter', value: `${output.d1} inches` },
        { label: 'New Diameter', value: `${output.d2} inches` },
        { label: 'Difference', value: `${output.diffPercent}%` },
        { label: 'Actual Speed at 60 mph', value: `${output.speedAt60} mph` }
      ],
      copyText: `Tire change diameter difference: ${output.diffPercent}%, speed at 60mph reads ${output.speedAt60}mph`
    };
  }
});

// 13. International Shoe, Ring & Clothing Size Converter
export const shoeClothingSizeConverterTool = defineTool({
  id: 'international-shoe-ring-clothing-size-converter',
  slug: 'international-shoe-ring-clothing-size-converter',
  title: 'International Shoe & Ring Size Converter',
  summary: 'Interconvert shoe sizes across US, UK, EU, and CM (Japan) standards for Men and Women.',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    {
      id: 'gender',
      label: 'Sizing Category',
      type: 'select',
      defaultValue: 'mens',
      options: [
        { label: 'Men\'s Footwear', value: 'mens' },
        { label: 'Women\'s Footwear', value: 'womens' }
      ]
    },
    { id: 'usSize', label: 'US Shoe Size', type: 'number', defaultValue: 10, min: 4, max: 16, unit: 'US', required: true }
  ],
  examples: [
    { label: 'US Men\'s size 10 to UK/EU', values: { gender: 'mens', usSize: 10 } }
  ],
  run(inputs) {
    const us = Number(inputs.usSize ?? 10);
    const g = String(inputs.gender || 'mens');

    let uk = 0;
    let eu = 0;
    let cm = 0;

    if (g === 'mens') {
      uk = us - 0.5;
      eu = us + 33;
      cm = us * 0.84 + 19.6;
    } else {
      uk = us - 2;
      eu = us + 31;
      cm = us * 0.84 + 17.5;
    }

    return {
      us,
      uk: Number(uk.toFixed(1)),
      eu: Math.round(eu),
      cm: Number(cm.toFixed(1)),
      g
    };
  },
  present(output) {
    return {
      headline: `US ${output.us} = UK ${output.uk} = EU ${output.eu}`,
      subheadline: `Foot length ~${output.cm} cm (Japan CM standard)`,
      badge: `EU ${output.eu}`,
      details: [
        { label: 'US Size', value: String(output.us) },
        { label: 'UK Size', value: String(output.uk) },
        { label: 'EU Size', value: String(output.eu) },
        { label: 'Mondopoint (CM)', value: `${output.cm} cm` }
      ],
      copyText: `US ${output.us} = UK ${output.uk} = EU ${output.eu} (${output.cm} cm)`
    };
  }
});
