/**
 * Photography, Cinema, Color Science & Print Production Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Camera Crop-Factor & Equivalent Focal Length Tool
export const cropFactorTool = defineTool({
  id: 'camera-crop-factor-equivalent-focal-length-tool',
  slug: 'camera-crop-factor-equivalent-focal-length-tool',
  title: 'Camera Crop-Factor & Equivalent Focal Length Tool',
  summary: 'Calculate 35mm full-frame equivalent focal length and equivalent aperture (depth-of-field) for APS-C, Micro Four Thirds, and 1-inch sensors.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    {
      id: 'sensor',
      label: 'Sensor Size',
      type: 'select',
      defaultValue: '1.5',
      options: [
        { label: 'APS-C Sony / Nikon / Fuji (1.5x Crop)', value: '1.5' },
        { label: 'APS-C Canon (1.6x Crop)', value: '1.6' },
        { label: 'Micro Four Thirds (2.0x Crop)', value: '2.0' },
        { label: '1-inch Sensor (2.7x Crop)', value: '2.7' }
      ]
    },
    { id: 'focalLength', label: 'Lens Focal Length (mm)', type: 'number', defaultValue: 35, min: 1, unit: 'mm', required: true },
    { id: 'aperture', label: 'Aperture (f-stop)', type: 'number', defaultValue: 1.8, min: 0.7, unit: 'f/' }
  ],
  examples: [
    { label: '35mm f/1.8 on APS-C (Sony 1.5x)', values: { sensor: '1.5', focalLength: 35, aperture: 1.8 } }
  ],
  run(inputs) {
    const crop = Number(inputs.sensor ?? 1.5);
    const fl = Number(inputs.focalLength ?? 35);
    const fStop = Number(inputs.aperture ?? 1.8);

    const equivFl = fl * crop;
    const equivFStop = fStop * crop;

    return {
      crop,
      originalFl: fl,
      equivFl: Number(equivFl.toFixed(1)),
      equivFStop: Number(equivFStop.toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `${output.equivFl}mm (35mm Full-Frame Equivalent)`,
      subheadline: `Equivalent Depth of Field: f/${output.equivFStop} on ${output.crop}x crop sensor`,
      badge: `${output.equivFl}mm Equiv`,
      details: [
        { label: 'Lens Focal Length', value: `${output.originalFl} mm` },
        { label: 'Sensor Crop Factor', value: `${output.crop}x` },
        { label: '35mm Equivalent Field of View', value: `${output.equivFl} mm` },
        { label: '35mm Equivalent DoF Aperture', value: `f/${output.equivFStop}` }
      ],
      copyText: `${output.originalFl}mm on ${output.crop}x crop = ${output.equivFl}mm f/${output.equivFStop} equiv`
    };
  }
});

// 2. Depth of Field (DoF) & Hyperfocal Distance Calculator
export const depthOfFieldTool = defineTool({
  id: 'depth-of-field-hyperfocal-distance-calculator',
  slug: 'depth-of-field-hyperfocal-distance-calculator',
  title: 'Depth of Field (DoF) & Hyperfocal Distance Calculator',
  summary: 'Calculate near focus limit, far focus limit, total depth of field in feet/meters, and hyperfocal distance.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'focalLength', label: 'Focal Length (mm)', type: 'number', defaultValue: 50, min: 10, unit: 'mm', required: true },
    { id: 'aperture', label: 'Aperture (f-stop)', type: 'number', defaultValue: 2.8, min: 1, unit: 'f/', required: true },
    { id: 'subjectDistance', label: 'Subject Distance (meters)', type: 'number', defaultValue: 2.5, min: 0.2, unit: 'm', required: true }
  ],
  examples: [
    { label: '50mm at f/2.8, 2.5m distance', values: { focalLength: 50, aperture: 2.8, subjectDistance: 2.5 } }
  ],
  run(inputs) {
    const f = Number(inputs.focalLength ?? 50); // mm
    const N = Number(inputs.aperture ?? 2.8);
    const s = Number(inputs.subjectDistance ?? 2.5) * 1000; // mm

    // Full frame circle of confusion c ~ 0.030 mm
    const c = 0.030;

    // Hyperfocal distance H = f^2 / (N * c) + f
    const H = (f * f) / (N * c) + f;

    // Near limit = (H * s) / (H + (s - f))
    const nearLimitMm = (H * s) / (H + (s - f));
    // Far limit = (H * s) / (H - (s - f))
    const farLimitMm = H > (s - f) ? (H * s) / (H - (s - f)) : Infinity;

    const totalDofM = farLimitMm === Infinity ? 'Infinity' : ((farLimitMm - nearLimitMm) / 1000).toFixed(2) + ' m';
    const nearLimitM = (nearLimitMm / 1000).toFixed(2);
    const farLimitM = farLimitMm === Infinity ? 'Infinity' : (farLimitMm / 1000).toFixed(2) + ' m';
    const hyperfocalM = (H / 1000).toFixed(2);

    return {
      nearLimitM: `${nearLimitM} m`,
      farLimitM,
      totalDof: totalDofM,
      hyperfocalM: `${hyperfocalM} m`
    };
  },
  present(output) {
    return {
      headline: `Total Depth of Field: ${output.totalDof}`,
      subheadline: `In-focus range: ${output.nearLimitM} to ${output.farLimitM} • Hyperfocal: ${output.hyperfocalM}`,
      badge: output.totalDof,
      details: [
        { label: 'Near Focus Limit', value: output.nearLimitM },
        { label: 'Far Focus Limit', value: output.farLimitM },
        { label: 'Total In-Focus Depth', value: output.totalDof },
        { label: 'Hyperfocal Distance (Infinity Focus)', value: output.hyperfocalM }
      ],
      copyText: `DoF: ${output.totalDof} (${output.nearLimitM} to ${output.farLimitM})`
    };
  }
});

// 3. ND Filter Long-Exposure Shutter Calculator
export const ndFilterShutterTool = defineTool({
  id: 'nd-filter-long-exposure-shutter-calculator',
  slug: 'nd-filter-long-exposure-shutter-calculator',
  title: 'ND Filter Long-Exposure Shutter Calculator',
  summary: 'Calculate target long exposure shutter speed when adding 3-stop, 6-stop, or 10-stop Neutral Density (ND) filters.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'baseShutter', label: 'Base Shutter Speed (seconds, e.g. 1/125 = 0.008)', type: 'number', defaultValue: 0.008, unit: 'sec', required: true },
    {
      id: 'ndStops',
      label: 'ND Filter Strength',
      type: 'select',
      defaultValue: '10',
      options: [
        { label: '3 Stops (ND8)', value: '3' },
        { label: '6 Stops (ND64)', value: '6' },
        { label: '10 Stops (ND1000 - Silky Water)', value: '10' },
        { label: '15 Stops (ND32000 - Extreme Solar)', value: '15' }
      ]
    }
  ],
  examples: [
    { label: '1/125s (0.008s) with 10-stop ND filter', values: { baseShutter: 0.008, ndStops: '10' } }
  ],
  run(inputs) {
    const base = Number(inputs.baseShutter ?? 0.008);
    const stops = Number(inputs.ndStops ?? 10);

    const targetSec = base * Math.pow(2, stops);

    let formatted = `${targetSec.toFixed(1)} seconds`;
    if (targetSec >= 60) {
      const min = Math.floor(targetSec / 60);
      const sec = Math.round(targetSec % 60);
      formatted = `${min} min ${sec} sec`;
    }

    return {
      targetSec: Number(targetSec.toFixed(2)),
      formatted,
      stops
    };
  },
  present(output) {
    return {
      headline: `Target Exposure: ${output.formatted}`,
      subheadline: `${output.stops}-stop ND filter applied`,
      badge: output.formatted,
      details: [
        { label: 'Required Shutter Duration', value: output.formatted },
        { label: 'Total Seconds', value: `${output.targetSec} seconds` },
        { label: 'Filter Stops', value: `${output.stops} stops` }
      ],
      copyText: `ND ${output.stops}-stop exposure: ${output.formatted}`
    };
  }
});

// 4. Timelapse Interval, Clip-Length & Storage Calculator
export const timelapseCalculatorTool = defineTool({
  id: 'timelapse-interval-clip-length-storage-calculator',
  slug: 'timelapse-interval-clip-length-storage-calculator',
  title: 'Timelapse Interval & Clip-Length Calculator',
  summary: 'Calculate shooting interval, total photo frames, event shooting duration, and final video playback length at 24/30 fps.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'eventHours', label: 'Event Duration (hours)', type: 'number', defaultValue: 3, min: 0.1, unit: 'hrs', required: true },
    { id: 'targetClipSec', label: 'Desired Video Clip Duration (seconds)', type: 'number', defaultValue: 15, min: 1, unit: 'sec', required: true },
    { id: 'fps', label: 'Playback Frame Rate', type: 'select', defaultValue: '30', options: [
      { label: '24 fps (Cinematic)', value: '24' },
      { label: '30 fps (Standard Web)', value: '30' },
      { label: '60 fps (Smooth)', value: '60' }
    ]}
  ],
  examples: [
    { label: '3-hour sunset into a 15-second clip @ 30fps', values: { eventHours: 3, targetClipSec: 15, fps: '30' } }
  ],
  run(inputs) {
    const hours = Number(inputs.eventHours ?? 3);
    const clipSec = Number(inputs.targetClipSec ?? 15);
    const fps = Number(inputs.fps ?? 30);

    const totalFrames = clipSec * fps;
    const totalEventSec = hours * 3600;
    const intervalSec = totalEventSec / totalFrames;

    // Estimate storage @ 15MB RAW per photo
    const storageGb = (totalFrames * 15) / 1024;

    return {
      intervalSec: Number(intervalSec.toFixed(1)),
      totalFrames,
      storageGb: Number(storageGb.toFixed(1)),
      clipSec,
      fps
    };
  },
  present(output) {
    return {
      headline: `Shoot 1 Photo Every ${output.intervalSec} Seconds`,
      subheadline: `${output.totalFrames} photos total • Creates a ${output.clipSec}s video at ${output.fps}fps`,
      badge: `${output.intervalSec}s Interval`,
      details: [
        { label: 'Shooting Interval', value: `Every ${output.intervalSec} seconds` },
        { label: 'Total Frames Captured', value: `${output.totalFrames} shots` },
        { label: 'Estimated RAW Storage', value: `~${output.storageGb} GB` }
      ],
      copyText: `Timelapse: 1 photo every ${output.intervalSec}s (${output.totalFrames} frames for ${output.clipSec}s @ ${output.fps}fps)`
    };
  }
});

// 5. Video Bitrate & File-Size Estimator
export const videoBitrateEstimatorTool = defineTool({
  id: 'video-bitrate-file-size-estimator',
  slug: 'video-bitrate-file-size-estimator',
  title: 'Video Bitrate & File-Size Estimator',
  summary: 'Estimate final video file size (MB/GB) from length, video bitrate (Mbps), and audio bitrate (kbps).',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'durationMin', label: 'Video Duration (minutes)', type: 'number', defaultValue: 10, min: 0.1, unit: 'min', required: true },
    { id: 'videoBitrateMbps', label: 'Video Bitrate (Mbps)', type: 'number', defaultValue: 15, min: 0.5, unit: 'Mbps', required: true },
    { id: 'audioBitrateKbps', label: 'Audio Bitrate (kbps)', type: 'number', defaultValue: 192, min: 64, unit: 'kbps' }
  ],
  examples: [
    { label: '10-minute 1080p YouTube video @ 15 Mbps', values: { durationMin: 10, videoBitrateMbps: 15, audioBitrateKbps: 192 } }
  ],
  run(inputs) {
    const mins = Number(inputs.durationMin ?? 10);
    const vMbps = Number(inputs.videoBitrateMbps ?? 15);
    const aKbps = Number(inputs.audioBitrateKbps ?? 192);

    const seconds = mins * 60;
    const totalBitrateKbps = (vMbps * 1000) + aKbps;
    const totalKilobits = totalBitrateKbps * seconds;
    const totalMegabytes = totalKilobits / (8 * 1000);
    const totalGigabytes = totalMegabytes / 1000;

    return {
      sizeMb: Math.round(totalMegabytes),
      sizeGb: Number(totalGigabytes.toFixed(2)),
      mins,
      vMbps
    };
  },
  present(output) {
    return {
      headline: `Estimated File Size: ${output.sizeMb} MB (${output.sizeGb} GB)`,
      subheadline: `${output.mins} minutes video @ ${output.vMbps} Mbps bitrate`,
      badge: `${output.sizeMb} MB`,
      details: [
        { label: 'File Size (MB)', value: `${output.sizeMb} MB` },
        { label: 'File Size (GB)', value: `${output.sizeGb} GB` }
      ],
      copyText: `Estimated video size: ${output.sizeMb} MB (${output.sizeGb} GB)`
    };
  }
});
