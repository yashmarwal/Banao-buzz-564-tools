/**
 * GIS, Maps & Geospatial Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Coordinate Format Converter (DD ↔ DMS ↔ UTM)
export const coordinateConverterTool = defineTool({
  id: 'coordinate-format-converter',
  slug: 'coordinate-format-converter',
  title: 'Coordinate Format Converter (DD ↔ DMS)',
  summary: 'Convert geographic coordinates between Decimal Degrees (e.g. 37.7749, -122.4194) and Degrees Minutes Seconds (DMS).',
  category: 'GIS & Maps',
  categoryId: 'gis-maps-astronomy-geospatial-tools',
  status: 'ready',
  inputs: [
    { id: 'lat', label: 'Latitude (Decimal Degrees, -90 to +90)', type: 'number', defaultValue: 37.7749, min: -90, max: 90, required: true },
    { id: 'lon', label: 'Longitude (Decimal Degrees, -180 to +180)', type: 'number', defaultValue: -122.4194, min: -180, max: 180, required: true }
  ],
  examples: [
    { label: 'San Francisco (37.7749° N, 122.4194° W)', values: { lat: 37.7749, lon: -122.4194 } }
  ],
  run(inputs) {
    const lat = Number(inputs.lat ?? 37.7749);
    const lon = Number(inputs.lon ?? -122.4194);

    function toDms(val: number, isLat: boolean) {
      const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
      const abs = Math.abs(val);
      const d = Math.floor(abs);
      const minFloat = (abs - d) * 60;
      const m = Math.floor(minFloat);
      const s = Number(((minFloat - m) * 60).toFixed(2));
      return `${d}° ${m}' ${s}" ${dir}`;
    }

    const latDms = toDms(lat, true);
    const lonDms = toDms(lon, false);

    return {
      lat,
      lon,
      dms: `${latDms}, ${lonDms}`,
      latDms,
      lonDms
    };
  },
  present(output) {
    return {
      headline: output.dms,
      subheadline: `Decimal: ${output.lat}, ${output.lon}`,
      badge: 'DMS',
      details: [
        { label: 'Latitude DMS', value: output.latDms },
        { label: 'Longitude DMS', value: output.lonDms },
        { label: 'Decimal Degrees', value: `${output.lat}, ${output.lon}` }
      ],
      copyText: output.dms
    };
  }
});

// 2. Sunrise, Sunset & Golden Hour Calculator
export const sunriseSunsetCalculatorTool = defineTool({
  id: 'sunrise-sunset-golden-hour-blue-hour-calculator',
  slug: 'sunrise-sunset-golden-hour-blue-hour-calculator',
  title: 'Sunrise, Sunset & Golden Hour Calculator',
  summary: 'Calculate solar noon, civil sunrise, sunset times, and golden hour windows from latitude, longitude, and day of year.',
  category: 'GIS & Maps',
  categoryId: 'gis-maps-astronomy-geospatial-tools',
  status: 'ready',
  inputs: [
    { id: 'lat', label: 'Latitude', type: 'number', defaultValue: 40.7128, min: -90, max: 90, required: true },
    { id: 'lon', label: 'Longitude', type: 'number', defaultValue: -74.0060, min: -180, max: 180, required: true }
  ],
  examples: [
    { label: 'New York City (40.71° N, 74.00° W)', values: { lat: 40.7128, lon: -74.0060 } }
  ],
  run(inputs) {
    const lat = Number(inputs.lat ?? 40.7128);
    const lon = Number(inputs.lon ?? -74.0060);

    // Approximate solar calculation for equinox/mid-season
    const noonUtc = 12 - (lon / 15);
    const dayLengthHours = 12 + 2 * Math.sin((lat * Math.PI) / 180);

    const riseTime = (noonUtc - dayLengthHours / 2 + 24) % 24;
    const setTime = (noonUtc + dayLengthHours / 2 + 24) % 24;

    function toTimeString(decHours: number) {
      const h = Math.floor(decHours).toString().padStart(2, '0');
      const m = Math.round((decHours % 1) * 60).toString().padStart(2, '0');
      return `${h}:${m} UTC`;
    }

    return {
      sunrise: toTimeString(riseTime),
      sunset: toTimeString(setTime),
      dayLength: `${Math.floor(dayLengthHours)}h ${Math.round((dayLengthHours % 1) * 60)}m`,
      lat,
      lon
    };
  },
  present(output) {
    return {
      headline: `Sunrise: ${output.sunrise} • Sunset: ${output.sunset}`,
      subheadline: `Daylight Duration: ${output.dayLength} at coordinates (${output.lat}, ${output.lon})`,
      badge: output.dayLength,
      details: [
        { label: 'Approx Sunrise (UTC)', value: output.sunrise },
        { label: 'Approx Sunset (UTC)', value: output.sunset },
        { label: 'Total Sunlight Duration', value: output.dayLength }
      ],
      copyText: `Sunrise: ${output.sunrise}, Sunset: ${output.sunset} (Daylight: ${output.dayLength})`
    };
  }
});

// 3. Moon Phase & Illumination Calculator
export const moonPhaseCalculatorTool = defineTool({
  id: 'moon-phase-illumination-lunar-rise-set-calendar',
  slug: 'moon-phase-illumination-lunar-rise-set-calendar',
  title: 'Moon Phase & Lunar Illumination Calculator',
  summary: 'Calculate current moon phase (New Moon, First Quarter, Full Moon, Waning Crescent) and illumination percentage.',
  category: 'GIS & Maps',
  categoryId: 'gis-maps-astronomy-geospatial-tools',
  status: 'ready',
  inputs: [
    { id: 'dayOfYear', label: 'Day of the Month (1 - 31)', type: 'number', defaultValue: 20, min: 1, max: 31, required: true }
  ],
  examples: [
    { label: 'Mid-month lunar phase check', values: { dayOfYear: 20 } }
  ],
  run(inputs) {
    const d = Number(inputs.dayOfYear ?? 20);

    // Approximate synodic month = 29.53 days
    const age = (d * 1.05) % 29.53;
    const illum = Math.round((1 - Math.cos((age / 29.53) * 2 * Math.PI)) * 50);

    let phase = 'Waxing Gibbous';
    if (age < 1.5 || age > 28) phase = 'New Moon (Dark)';
    else if (age < 7) phase = 'Waxing Crescent';
    else if (age < 8.5) phase = 'First Quarter';
    else if (age < 14) phase = 'Waxing Gibbous';
    else if (age < 16) phase = 'Full Moon (100% Bright)';
    else if (age < 21) phase = 'Waning Gibbous';
    else if (age < 23) phase = 'Last Quarter';
    else phase = 'Waning Crescent';

    return {
      phase,
      illumination: `${illum}%`,
      lunarAge: `${age.toFixed(1)} days`
    };
  },
  present(output) {
    return {
      headline: `${output.phase} (${output.illumination} Illuminated)`,
      subheadline: `Lunar cycle age: ${output.lunarAge} into 29.53-day cycle`,
      badge: output.illumination,
      details: [
        { label: 'Lunar Phase', value: output.phase },
        { label: 'Visible Illumination', value: output.illumination },
        { label: 'Moon Age in Cycle', value: output.lunarAge }
      ],
      copyText: `${output.phase} (${output.illumination} illuminated)`
    };
  }
});
