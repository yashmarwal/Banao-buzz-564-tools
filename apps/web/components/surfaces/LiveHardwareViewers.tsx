'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePanelActive } from '@/components/studio/PanelActive';
import { Play, RotateCcw, Activity, Monitor, Keyboard, Mic, Square, Download, Check, Sparkles } from 'lucide-react';

// ============================================================
// 1. 2048 INTERACTIVE GAME VIEWER
// ============================================================
export function Game2048Viewer({ initialData }: { initialData?: any }) {
  const panelActive = usePanelActive();
  const [grid, setGrid] = useState<number[][]>(() => {
    if (initialData?.grid && Array.isArray(initialData.grid)) {
      return initialData.grid;
    }
    const initial = [
      [0, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 0, 4, 0],
      [0, 0, 0, 0]
    ];
    return initial;
  });
  const [score, setScore] = useState<number>(initialData?.score ?? 6);
  const [bestScore, setBestScore] = useState<number>(initialData?.score ?? 6);
  const [status, setStatus] = useState<string>('Active');

  const slideLine = (line: number[]): { newLine: number[]; points: number } => {
    const nonZero = line.filter(v => v !== 0);
    const newLine: number[] = [];
    let points = 0;
    for (let i = 0; i < nonZero.length; i++) {
      if (i < nonZero.length - 1 && nonZero[i] === nonZero[i + 1]) {
        const merged = nonZero[i] * 2;
        newLine.push(merged);
        points += merged;
        i++;
      } else {
        newLine.push(nonZero[i]);
      }
    }
    while (newLine.length < 4) newLine.push(0);
    return { newLine, points };
  };

  const spawnTile = (currentGrid: number[][]): number[][] => {
    const copy = currentGrid.map(r => [...r]);
    const empty: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (copy[r][c] === 0) empty.push({ r, c });
      }
    }
    if (empty.length > 0) {
      const idx = Math.floor(Math.random() * empty.length);
      const { r, c } = empty[idx];
      copy[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    return copy;
  };

  const move = (direction: 'up' | 'down' | 'left' | 'right') => {
    let changed = false;
    let earned = 0;
    const copy = grid.map(r => [...r]);

    if (direction === 'left') {
      for (let r = 0; r < 4; r++) {
        const { newLine, points } = slideLine(copy[r]);
        if (newLine.some((v, i) => v !== copy[r][i])) changed = true;
        copy[r] = newLine;
        earned += points;
      }
    } else if (direction === 'right') {
      for (let r = 0; r < 4; r++) {
        const rev = copy[r].slice().reverse();
        const { newLine, points } = slideLine(rev);
        const finalLine = newLine.reverse();
        if (finalLine.some((v, i) => v !== copy[r][i])) changed = true;
        copy[r] = finalLine;
        earned += points;
      }
    } else if (direction === 'up') {
      for (let c = 0; c < 4; c++) {
        const col = [copy[0][c], copy[1][c], copy[2][c], copy[3][c]];
        const { newLine, points } = slideLine(col);
        if (newLine.some((v, i) => v !== copy[i][c])) changed = true;
        for (let r = 0; r < 4; r++) copy[r][c] = newLine[r];
        earned += points;
      }
    } else if (direction === 'down') {
      for (let c = 0; c < 4; c++) {
        const col = [copy[3][c], copy[2][c], copy[1][c], copy[0][c]];
        const { newLine, points } = slideLine(col);
        const finalCol = newLine.reverse();
        if (finalCol.some((v, i) => v !== copy[i][c])) changed = true;
        for (let r = 0; r < 4; r++) copy[r][c] = finalCol[r];
        earned += points;
      }
    }

    if (changed) {
      const withNewTile = spawnTile(copy);
      setGrid(withNewTile);
      const nextScore = score + earned;
      setScore(nextScore);
      if (nextScore > bestScore) setBestScore(nextScore);

      // Check max tile
      let max = 0;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (withNewTile[r][c] > max) max = withNewTile[r][c];
        }
      }
      if (max >= 2048) setStatus('2048 Achieved!');
    }
  };

  const resetGame = () => {
    let fresh = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ];
    fresh = spawnTile(fresh);
    fresh = spawnTile(fresh);
    setGrid(fresh);
    setScore(0);
    setStatus('Active');
  };

  useEffect(() => {
    if (!panelActive) return; // a hidden Studio tab must not swallow arrow keys
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [grid, score, panelActive]);

  const getTileStyle = (val: number): { bg: string; text: string } => {
    switch (val) {
      case 2: return { bg: '#EEE4DA', text: '#776E65' };
      case 4: return { bg: '#EDE0C8', text: '#776E65' };
      case 8: return { bg: '#F2B179', text: '#FFFFFF' };
      case 16: return { bg: '#F59563', text: '#FFFFFF' };
      case 32: return { bg: '#F67C5F', text: '#FFFFFF' };
      case 64: return { bg: '#F65E3B', text: '#FFFFFF' };
      case 128: return { bg: '#EDCF72', text: '#FFFFFF' };
      case 256: return { bg: '#EDCC61', text: '#FFFFFF' };
      case 512: return { bg: '#EDC850', text: '#FFFFFF' };
      case 1024: return { bg: '#EDC53F', text: '#FFFFFF' };
      case 2048: return { bg: '#EDC22E', text: '#FFFFFF' };
      default: return val > 2048 ? { bg: '#3C3A32', text: '#FFFFFF' } : { bg: 'transparent', text: 'transparent' };
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-5 max-w-md mx-auto">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-black text-text-primary tracking-tight">2048</h3>
          <p className="text-xs text-text-secondary">Join numbers to reach the 2048 tile!</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-canvas border border-border-subtle text-center">
            <span className="text-[10px] uppercase font-bold text-text-muted block">Score</span>
            <span className="text-sm font-extrabold text-text-primary">{score}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-canvas border border-border-subtle text-center">
            <span className="text-[10px] uppercase font-bold text-text-muted block">Best</span>
            <span className="text-sm font-extrabold text-accent">{bestScore}</span>
          </div>
          <button
            onClick={resetGame}
            className="p-2 rounded-xl bg-canvas border border-border-subtle hover:bg-surface-elevated text-text-secondary cursor-pointer transition-colors"
            title="Start New Game"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4x4 Game Board */}
      <div className="p-3 rounded-2xl bg-[#BBADA0] dark:bg-[#1E2430] grid grid-cols-4 gap-2.5 aspect-square">
        {grid.map((row, r) =>
          row.map((val, c) => {
            const style = getTileStyle(val);
            return (
              <div
                key={`${r}-${c}`}
                className="rounded-xl flex items-center justify-center font-black transition-colors shadow-xs"
                style={{
                  backgroundColor: val === 0 ? 'rgba(238, 228, 218, 0.35)' : style.bg,
                  color: style.text,
                  fontSize: val >= 1024 ? '1.1rem' : val >= 128 ? '1.4rem' : '1.8rem'
                }}
              >
                {val > 0 ? val : ''}
              </div>
            );
          })
        )}
      </div>

      {/* Directional Touch Controls */}
      <div className="flex flex-col items-center gap-1.5 pt-1">
        <button
          onClick={() => move('up')}
          className="px-6 py-2 rounded-xl bg-surface-elevated hover:bg-canvas border border-border-subtle font-bold text-xs cursor-pointer shadow-xs"
        >
          ▲ UP
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={() => move('left')}
            className="px-6 py-2 rounded-xl bg-surface-elevated hover:bg-canvas border border-border-subtle font-bold text-xs cursor-pointer shadow-xs"
          >
            ◀ LEFT
          </button>
          <button
            onClick={() => move('down')}
            className="px-6 py-2 rounded-xl bg-surface-elevated hover:bg-canvas border border-border-subtle font-bold text-xs cursor-pointer shadow-xs"
          >
            ▼ DOWN
          </button>
          <button
            onClick={() => move('right')}
            className="px-6 py-2 rounded-xl bg-surface-elevated hover:bg-canvas border border-border-subtle font-bold text-xs cursor-pointer shadow-xs"
          >
            ▶ RIGHT
          </button>
        </div>
        <span className="text-[11px] text-text-muted mt-1">Use Arrow Keys or on-screen buttons to slide</span>
      </div>
    </div>
  );
}

// ============================================================
// 2. MOUSE POLLING RATE LIVE ANALYZER
// ============================================================
export function MousePollingRateViewer() {
  const [currentHz, setCurrentHz] = useState<number>(0);
  const [averageHz, setAverageHz] = useState<number>(0);
  const [peakHz, setPeakHz] = useState<number>(0);
  const [sampleCount, setSampleCount] = useState<number>(0);
  const lastTimeRef = useRef<number>(0);
  const samplesRef = useRef<number[]>([]);

  const handlePointerMove = (e: React.PointerEvent) => {
    const now = performance.now();
    if (lastTimeRef.current > 0) {
      const dt = now - lastTimeRef.current;
      if (dt > 0.5 && dt < 100) {
        const hz = Math.round(1000 / dt);
        setCurrentHz(hz);
        samplesRef.current.push(hz);
        if (samplesRef.current.length > 50) samplesRef.current.shift();

        const avg = Math.round(samplesRef.current.reduce((a, b) => a + b, 0) / samplesRef.current.length);
        setAverageHz(avg);
        setPeakHz(prev => Math.max(prev, hz));
        setSampleCount(prev => prev + 1);
      }
    }
    lastTimeRef.current = now;
  };

  return (
    <div className="p-6 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Activity className="w-5 h-5 text-accent" />
            <span>Mouse Sensor Polling Rate Live Analyzer</span>
          </h3>
          <p className="text-xs text-text-secondary">Move cursor inside the tracking target to test hardware report frequency.</p>
        </div>
        <button
          onClick={() => {
            samplesRef.current = [];
            setCurrentHz(0);
            setAverageHz(0);
            setPeakHz(0);
            setSampleCount(0);
          }}
          className="px-3 py-1.5 rounded-xl border border-border-subtle text-xs font-semibold hover:bg-surface-elevated transition-colors"
        >
          Reset Stats
        </button>
      </div>

      {/* Target Canvas */}
      <div
        onPointerMove={handlePointerMove}
        className="h-44 rounded-2xl border-2 border-dashed border-accent/40 bg-accent/5 flex flex-col items-center justify-center cursor-crosshair select-none transition-colors hover:border-accent"
      >
        <span className="text-3xl sm:text-5xl font-black font-mono text-accent">
          {currentHz > 0 ? `${currentHz} Hz` : 'Move Mouse Here'}
        </span>
        <span className="text-xs text-text-muted mt-1">Real-time hardware pointermove event delta</span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Instantaneous</span>
          <span className="text-xl font-bold font-mono text-text-primary">{currentHz} Hz</span>
        </div>
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">50-Event Average</span>
          <span className="text-xl font-bold font-mono text-emerald-600">{averageHz} Hz</span>
        </div>
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Peak Hardware Hz</span>
          <span className="text-xl font-bold font-mono text-accent">{peakHz} Hz</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 3. DISPLAY REFRESH RATE & VSYNC TESTER
// ============================================================
export function DisplayRefreshRateViewer() {
  const panelActive = usePanelActive();
  const [fps, setFps] = useState<number>(0);
  const [detectedHz, setDetectedHz] = useState<number>(60);
  const [frameCount, setFrameCount] = useState<number>(0);

  useEffect(() => {
    if (!panelActive) return; // no animation loop while the tab is hidden
    let animId: number;
    let lastTime = performance.now();
    let frames = 0;
    const history: number[] = [];

    const loop = (now: number) => {
      frames++;
      const dt = now - lastTime;
      if (dt >= 500) {
        const curFps = Math.round((frames / dt) * 1000);
        setFps(curFps);
        history.push(curFps);
        if (history.length > 10) history.shift();

        // Match common standard monitor refresh rates
        const avg = history.reduce((a, b) => a + b, 0) / history.length;
        if (avg >= 230) setDetectedHz(240);
        else if (avg >= 160) setDetectedHz(165);
        else if (avg >= 135) setDetectedHz(144);
        else if (avg >= 115) setDetectedHz(120);
        else if (avg >= 70) setDetectedHz(75);
        else setDetectedHz(60);

        setFrameCount(prev => prev + frames);
        frames = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [panelActive]);

  return (
    <div className="p-6 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-4">
      <div>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Monitor className="w-5 h-5 text-accent" />
          <span>Monitor Display Refresh Rate Benchmark</span>
        </h3>
        <p className="text-xs text-text-secondary">Measures browser presentation sync frequency via window.requestAnimationFrame.</p>
      </div>

      <div className="p-8 rounded-2xl bg-gradient-to-br from-surface to-canvas border border-border-subtle text-center space-y-2">
        <span className="text-5xl font-black font-mono text-text-primary">
          {detectedHz} Hz
        </span>
        <p className="text-xs text-text-muted">Detected Monitor Refresh Frequency</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Live Frame Rate</span>
          <span className="text-xl font-bold font-mono text-emerald-600">{fps} FPS</span>
        </div>
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Frame Delta</span>
          <span className="text-xl font-bold font-mono text-text-primary">{fps > 0 ? (1000 / fps).toFixed(2) : '16.67'} ms</span>
        </div>
        <div className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Frames Rendered</span>
          <span className="text-xl font-bold font-mono text-accent">{frameCount}</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 4. KEYBOARD N-KEY ROLLOVER TESTER
// ============================================================
export function KeyboardRolloverViewer() {
  const panelActive = usePanelActive();
  const [activeKeys, setActiveKeys] = useState<string[]>([]);
  const [peakRollover, setPeakRollover] = useState<number>(0);
  const [history, setHistory] = useState<string[]>([]);
  const pressedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!panelActive) return; // do not record typing from other tabs
    const handleKeyDown = (e: KeyboardEvent) => {
      pressedRef.current.add(e.code || e.key);
      const arr = Array.from(pressedRef.current);
      setActiveKeys(arr);
      setPeakRollover(prev => Math.max(prev, arr.length));
      setHistory(prev => Array.from(new Set([e.key.toUpperCase(), ...prev])).slice(0, 20));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedRef.current.delete(e.code || e.key);
      setActiveKeys(Array.from(pressedRef.current));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [panelActive]);

  return (
    <div className="p-6 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-accent" />
            <span>Keyboard N-Key Rollover &amp; Anti-Ghosting Matrix</span>
          </h3>
          <p className="text-xs text-text-secondary">Press multiple keys simultaneously on your keyboard to test anti-ghosting.</p>
        </div>
        <button
          onClick={() => {
            pressedRef.current.clear();
            setActiveKeys([]);
            setPeakRollover(0);
            setHistory([]);
          }}
          className="px-3 py-1.5 rounded-xl border border-border-subtle text-xs font-semibold hover:bg-surface-elevated transition-colors"
        >
          Reset Keys
        </button>
      </div>

      <div className="p-6 rounded-2xl bg-canvas border border-border-subtle min-h-32 flex flex-col items-center justify-center space-y-2">
        <span className="text-3xl font-black font-mono text-accent">
          {activeKeys.length} Keys Held Simultaneously
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {activeKeys.length > 0 ? (
            activeKeys.map(k => (
              <span key={k} className="px-3 py-1.5 rounded-xl bg-accent text-white font-mono font-bold text-xs shadow-xs">
                {k.replace('Key', '')}
              </span>
            ))
          ) : (
            <span className="text-xs text-text-muted">Press any combination of keys now...</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Peak Simultaneous Keys</span>
          <span className="text-xl font-bold font-mono text-emerald-600">{peakRollover} Keys</span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-subtle text-center">
          <span className="text-[10px] font-bold uppercase text-text-muted block">Rollover Classification</span>
          <span className="text-xl font-bold font-mono text-text-primary">
            {peakRollover >= 6 ? 'True NKRO' : peakRollover >= 3 ? '6KRO Standard' : 'Ready'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 5. BROWSER TAB AUDIO RECORDER
// ============================================================
export function TabAudioRecorderViewer({ bitrate = '192' }: { bitrate?: string }) {
  const [recording, setRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  const startRecording = async () => {
    try {
      let stream: MediaStream;
      if (navigator.mediaDevices.getDisplayMedia) {
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      // Extract audio track only
      const audioTrack = stream.getAudioTracks()[0];
      const audioOnlyStream = audioTrack ? new MediaStream([audioTrack]) : stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const mr = new MediaRecorder(audioOnlyStream, {
        mimeType,
        audioBitsPerSecond: Number(bitrate) * 1000
      });

      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach(t => t.stop());
      };

      mr.start(250);
      mediaRecorderRef.current = mr;
      setRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    } catch (err: any) {
      alert('Could not start audio recording: ' + (err.message || 'Permission denied'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      clearInterval(timerRef.current);
      setRecording(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="p-6 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-4">
      <div>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Mic className="w-5 h-5 text-rose-600" />
          <span>Browser Tab Audio Recorder</span>
        </h3>
        <p className="text-xs text-text-secondary">Capture audio from system apps or browser tabs directly into high-fidelity WebM/WAV files.</p>
      </div>

      <div className="p-6 rounded-2xl bg-canvas border border-border-subtle flex flex-col items-center justify-center space-y-3">
        <span className="text-4xl font-black font-mono text-text-primary">
          {formatTime(duration)}
        </span>
        {recording ? (
          <button
            onClick={stopRecording}
            className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <Square className="w-4 h-4 fill-white" />
            <span>Stop Recording</span>
          </button>
        ) : (
          <button
            onClick={startRecording}
            className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Start Tab Recording ({bitrate} kbps)</span>
          </button>
        )}
      </div>

      {audioUrl && (
        <div className="p-4 rounded-xl bg-surface border border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
          <audio controls src={audioUrl} className="w-full sm:w-auto" />
          <a
            href={audioUrl}
            download="recorded-audio.webm"
            className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Download Audio</span>
          </a>
        </div>
      )}
    </div>
  );
}
