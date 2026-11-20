/**
 * Geographical & Scientific Calculation Engines (Section 2.5-2.7, 7 & Phase 2)
 * High-precision Haversine Great-Circle distance and initial forward bearing.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): { distanceKm: number; distanceMiles: number; initialBearingDegrees: number; compassDirection: string } {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const R_KM = 6371; // Earth mean radius in kilometers
  const R_MILES = 3958.8;

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  // Haversine formula
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distanceKm = Math.round(R_KM * c * 100) / 100;
  const distanceMiles = Math.round(R_MILES * c * 100) / 100;

  // Initial compass bearing / forward azimuth
  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  const theta = Math.atan2(y, x);
  const bearing = (toDeg(theta) + 360) % 360;
  const roundedBearing = Math.round(bearing * 10) / 10;

  const compassDirections = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const dirIndex = Math.round(bearing / 22.5) % 16;
  const compassDirection = compassDirections[dirIndex];

  return {
    distanceKm,
    distanceMiles,
    initialBearingDegrees: roundedBearing,
    compassDirection
  };
}

// Great-Circle Distance & Bearing Calculator
export const greatCircleDistanceTool = defineTool({
  id: 'great-circle-distance-bearing-calculator',
  slug: 'great-circle-distance-bearing-calculator',
  title: 'Great-Circle Distance & Bearing Calculator',
  summary: 'Calculate the true shortest flight path distance (orthodromic) and initial compass bearing between any two GPS coordinates on Earth.',
  category: 'Science, GIS & Bio-Informatics',
  categoryId: 'science-gis-bio-informatics',
  status: 'ready',
  inputs: [
    {
      id: 'lat1',
      label: 'Origin Latitude (Point A)',
      type: 'number',
      defaultValue: 28.6139,
      min: -90,
      max: 90,
      step: 0.0001,
      required: true,
      inputMode: 'decimal',
      help: 'Degrees (-90 to +90, e.g. 28.6139 for Delhi)'
    },
    {
      id: 'lon1',
      label: 'Origin Longitude (Point A)',
      type: 'number',
      defaultValue: 77.2090,
      min: -180,
      max: 180,
      step: 0.0001,
      required: true,
      inputMode: 'decimal',
      help: 'Degrees (-180 to +180, e.g. 77.2090 for Delhi)'
    },
    {
      id: 'lat2',
      label: 'Destination Latitude (Point B)',
      type: 'number',
      defaultValue: 19.0760,
      min: -90,
      max: 90,
      step: 0.0001,
      required: true,
      inputMode: 'decimal',
      help: 'Degrees (-90 to +90, e.g. 19.0760 for Mumbai)'
    },
    {
      id: 'lon2',
      label: 'Destination Longitude (Point B)',
      type: 'number',
      defaultValue: 72.8777,
      min: -180,
      max: 180,
      step: 0.0001,
      required: true,
      inputMode: 'decimal',
      help: 'Degrees (-180 to +180, e.g. 72.8777 for Mumbai)'
    }
  ],
  examples: [
    {
      label: 'Delhi to Mumbai (India)',
      values: { lat1: 28.6139, lon1: 77.2090, lat2: 19.0760, lon2: 72.8777 }
    },
    {
      label: 'New York to London',
      values: { lat1: 40.7128, lon1: -74.0060, lat2: 51.5074, lon2: -0.1278 }
    }
  ],
  run(inputs) {
    const lat1 = Number(inputs.lat1);
    const lon1 = Number(inputs.lon1);
    const lat2 = Number(inputs.lat2);
    const lon2 = Number(inputs.lon2);

    if (isNaN(lat1) || lat1 < -90 || lat1 > 90) throw new ToolUserError('Invalid Latitude', 'Origin latitude must be between -90 and 90 degrees.', 'Enter valid latitude.', 'lat1');
    if (isNaN(lon1) || lon1 < -180 || lon1 > 180) throw new ToolUserError('Invalid Longitude', 'Origin longitude must be between -180 and 180 degrees.', 'Enter valid longitude.', 'lon1');
    if (isNaN(lat2) || lat2 < -90 || lat2 > 90) throw new ToolUserError('Invalid Latitude', 'Destination latitude must be between -90 and 90 degrees.', 'Enter valid latitude.', 'lat2');
    if (isNaN(lon2) || lon2 < -180 || lon2 > 180) throw new ToolUserError('Invalid Longitude', 'Destination longitude must be between -180 and 180 degrees.', 'Enter valid longitude.', 'lon2');

    const res = haversineDistance(lat1, lon1, lat2, lon2);
    return {
      lat1,
      lon1,
      lat2,
      lon2,
      ...res
    };
  },
  present(output) {
    return {
      headline: `Great-Circle Distance: ${output.distanceKm.toLocaleString()} km (${output.distanceMiles.toLocaleString()} miles)`,
      subheadline: `Initial Compass Heading: ${output.initialBearingDegrees}° (${output.compassDirection})`,
      badge: `${output.distanceKm} km`,
      details: [
        { label: 'Distance (Kilometers)', value: `${output.distanceKm.toLocaleString()} km` },
        { label: 'Distance (Miles)', value: `${output.distanceMiles.toLocaleString()} miles` },
        { label: 'Initial Heading', value: `${output.initialBearingDegrees}° (${output.compassDirection})` },
        { label: 'Origin Point A', value: `${output.lat1}, ${output.lon1}` },
        { label: 'Destination Point B', value: `${output.lat2}, ${output.lon2}` }
      ],
      copyText: `Distance: ${output.distanceKm} km (${output.distanceMiles} mi) | Initial Bearing: ${output.initialBearingDegrees}° ${output.compassDirection}`
    };
  }
});
