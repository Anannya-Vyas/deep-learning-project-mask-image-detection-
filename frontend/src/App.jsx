import React, { useState, useRef, useEffect, useMemo } from 'react';
import SplashScreen from './components/SplashScreen';
import { 
  Camera, Upload, Shield, AlertTriangle, Clock, Settings, Download, 
  Play, Pause, Volume2, VolumeX, Maximize2, Trash2, ExternalLink,
  Users, CheckCircle2, XCircle, Activity
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import './index.css';

// --- Sub-components ---

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="flex items-center gap-2 text-sm font-mono text-cyan-400">
      <Clock size={16} />
      {time.toLocaleTimeString()}
    </div>
  );
};

// --- Main Application ---

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [mode, setMode] = useState('upload');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [detections, setDetections] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sensitivity, setSensitivity] = useState(0.5);
  const [logs, setLogs] = useState([]);
  const [sessionStats, setSessionStats] = useState({
    startTime: new Date().toLocaleTimeString(),
    totalScans: 0,
    peakViolations: 0,
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sirenIntervalRef = useRef(null);

  // Filter detections based on sensitivity
  const filteredDetections = useMemo(() => {
    return detections.filter(d => d.confidence >= sensitivity);
  }, [detections, sensitivity]);

  // Fetch history from backend
  const fetchHistory = async () => {
    try {
      const response = await fetch('http://localhost:8000/history');
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      
      // Transform backend history to log format
      const historyLogs = (data.history || []).map(item => ({
        id: item.id || Date.now() + Math.random(),
        time: new Date(item.created_at).toLocaleTimeString(),
        type: item.label === 'With Mask' ? 'compliant' : 'violation',
        msg: `Historical: ${item.label} (${Math.round(item.confidence * 100)}%)`
      }));
      
      if (historyLogs.length > 0) {
        setLogs(prev => {
          // Combine current session logs with historical ones, avoiding duplicates
          const combined = [...prev, ...historyLogs];
          const unique = Array.from(new Map(combined.map(l => [l.id, l])).values());
          return unique.sort((a, b) => b.id - a.id).slice(0, 50);
        });
      }
    } catch (err) {
      console.error("History fetch error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  const playSiren = () => {
    if (isMuted || !audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.5);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  };

  useEffect(() => {
    if (filteredDetections.some(d => d.label === 'Without Mask')) {
      if (!sirenIntervalRef.current) {
        sirenIntervalRef.current = setInterval(playSiren, 1000);
      }
      // Add to log
      const newLog = {
        id: Date.now(),
        time: new Date().toLocaleTimeString(),
        type: 'violation',
        msg: `Violation detected (${filteredDetections.filter(d => d.label === 'Without Mask').length} faces)`
      };
      setLogs(prev => [newLog, ...prev].slice(0, 50));
    } else {
      if (sirenIntervalRef.current) {
        clearInterval(sirenIntervalRef.current);
        sirenIntervalRef.current = null;
      }
    }
  }, [filteredDetections, isMuted]);

  useEffect(() => {
    if (mode === 'camera') startCamera();
    else stopCamera();
    return () => stopCamera();
  }, [mode]);

  useEffect(() => {
    let timer;
    if (mode === 'camera' && !isPaused) {
      timer = setInterval(captureAndPredict, 600);
    }
    return () => clearInterval(timer);
  }, [mode, isPaused, sensitivity]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera access denied", err);
      setMode('upload');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    if (sirenIntervalRef.current) {
      clearInterval(sirenIntervalRef.current);
      sirenIntervalRef.current = null;
    }
  };

  const captureAndPredict = async () => {
    if (!videoRef.current || isProcessing || isPaused) return;
    const video = videoRef.current;
    if (video.readyState !== 4) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    tempCanvas.getContext('2d').drawImage(video, 0, 0);
    
    tempCanvas.toBlob(async (blob) => {
      await processImage(blob);
    }, 'image/jpeg', 0.7);
  };

  const processImage = async (fileBlob) => {
    setIsProcessing(true);
    const formData = new FormData();
    formData.append('file', fileBlob);

    try {
      const response = await fetch('http://localhost:8000/predict', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setDetections(data.detections || []);
      
      // Update session stats
      setSessionStats(prev => ({
        ...prev,
        totalScans: prev.totalScans + 1,
        peakViolations: Math.max(prev.peakViolations, (data.detections || []).filter(d => d.label === 'Without Mask').length)
      }));

    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const canvas = canvasRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    filteredDetections.forEach(det => {
      const [x, y, w, h] = det.box;
      const isSafe = det.label === 'With Mask';
      ctx.strokeStyle = isSafe ? '#10b981' : '#ef4444';
      ctx.lineWidth = 4;
      ctx.setLineDash([]);
      ctx.strokeRect(x, y, w, h);
      
      // Box corners
      ctx.fillStyle = isSafe ? '#10b981' : '#ef4444';
      ctx.fillRect(x, y, 15, 4);
      ctx.fillRect(x, y, 4, 15);
      
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x, y - 30, 140, 30);
      ctx.fillStyle = isSafe ? '#10b981' : '#ef4444';
      ctx.font = 'bold 16px Inter';
      ctx.fillText(`${det.label} ${Math.round(det.confidence * 100)}%`, x + 5, y - 8);
    });
  }, [filteredDetections]);

  const takeSnapshot = () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    
    // Draw frame
    ctx.drawImage(video, 0, 0);
    
    // Draw detections
    filteredDetections.forEach(det => {
      const [x, y, w, h] = det.box;
      ctx.strokeStyle = det.label === 'With Mask' ? '#10b981' : '#ef4444';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
    });

    // Add watermark
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
    ctx.fillStyle = 'white';
    ctx.font = '16px monospace';
    ctx.fillText(`MASKGUARD SENTINEL - ${new Date().toLocaleString()}`, 20, canvas.height - 15);

    const link = document.createElement('a');
    link.download = `snapshot-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const chartData = [
    { name: 'Compliant', value: filteredDetections.filter(d => d.label === 'With Mask').length || 0, color: '#10b981' },
    { name: 'Violations', value: filteredDetections.filter(d => d.label === 'Without Mask').length || 0, color: '#ef4444' }
  ];

  if (showSplash) return <SplashScreen onComplete={() => setShowSplash(false)} />;

  return (
    <div className="main-app">
      <nav className="dashboard-header">
        <div className="brand">
          <Shield className="text-cyan-400" size={32} />
          <h1>MASKGUARD <span style={{fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '4px'}}>SENTINEL</span></h1>
        </div>
        
        <div className="flex items-center gap-6">
          <LiveClock />
          <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border ${
            filteredDetections.some(d => d.label === 'Without Mask') 
            ? 'bg-red-500/10 border-red-500/50 text-red-500 animate-pulse' 
            : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'
          }`}>
            <Activity size={14} />
            {filteredDetections.some(d => d.label === 'Without Mask') ? 'CRITICAL ALERT' : 'SYSTEM SECURE'}
          </div>
          <button className="p-2 text-slate-400 hover:text-cyan-400 transition-colors">
            <Settings size={20} />
          </button>
        </div>
      </nav>

      <div className="dashboard-grid">
        <div className="space-y-6">
          {/* Surveillance Frame */}
          <div className="viewport-container group">
            <div className="hud-corner hud-tl" />
            <div className="hud-corner hud-tr" />
            <div className="hud-corner hud-bl" />
            <div className="hud-corner hud-br" />
            
            {mode === 'camera' && (
              <div className="rec-indicator">
                <div className="rec-dot" />
                LIVE FEED
              </div>
            )}

            {mode === 'camera' ? (
              <>
                <video ref={videoRef} autoPlay playsInline className="video-feed" />
                <canvas ref={canvasRef} width={1280} height={720} className="overlay-canvas" />
              </>
            ) : (
              <div className="flex items-center justify-center h-full bg-slate-900/50">
                {previewUrl ? (
                  <div className="relative w-full h-full">
                    <img src={previewUrl} className="upload-preview" alt="Preview" id="preview-img" />
                    <canvas ref={canvasRef} className="overlay-canvas" width={1280} height={720} />
                  </div>
                ) : (
                  <div className="text-center p-12 border-2 border-dashed border-slate-700 rounded-3xl cursor-pointer hover:border-cyan-500 transition-colors" onClick={() => fileInputRef.current.click()}>
                    <Upload size={48} className="mx-auto mb-4 text-slate-500" />
                    <h3 className="text-xl font-bold text-slate-300">Surveillance Data Required</h3>
                    <p className="text-slate-500 mt-2">Upload image for offline analysis</p>
                  </div>
                )}
              </div>
            )}

            {/* Quick Controls Overlay */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 p-2 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-20">
              <button className="p-2 hover:bg-white/10 rounded-xl text-white" onClick={() => setIsPaused(!isPaused)}>
                {isPaused ? <Play size={20} /> : <Pause size={20} />}
              </button>
              <button className="p-2 hover:bg-white/10 rounded-xl text-white" onClick={() => setIsMuted(!isMuted)}>
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <button className="p-2 hover:bg-white/10 rounded-xl text-white" onClick={takeSnapshot}>
                <Download size={20} />
              </button>
              <div className="w-[1px] h-6 bg-white/10 mx-1" />
              <button className="p-2 hover:bg-white/10 rounded-xl text-white" onClick={() => document.querySelector('.viewport-container').requestFullscreen()}>
                <Maximize2 size={20} />
              </button>
            </div>
          </div>

          {/* Dataset Section */}
          <div className="about-section">
            <h2 className="flex items-center gap-2 text-xl font-bold mb-4">
              <Activity className="text-cyan-400" />
              TRAINING ARCHITECTURE & DATASETS
            </h2>
            <div className="dataset-grid">
              <div className="dataset-item">
                <h4 className="font-bold text-cyan-400">Prajna Bhandary Dataset</h4>
                <p className="text-sm text-slate-400 mt-1">Foundational mask/no-mask balanced set for robust base training.</p>
                <a href="https://github.com/prajnasb/observations" target="_blank" className="dataset-link flex items-center gap-1">
                  Source Repository <ExternalLink size={12} />
                </a>
              </div>
              <div className="dataset-item">
                <h4 className="font-bold text-cyan-400">Andrew Lukyanenko Set</h4>
                <p className="text-sm text-slate-400 mt-1">Multi-class data including incorrect mask placement detection.</p>
                <a href="https://www.kaggle.com/andrewmvd/face-mask-detection" target="_blank" className="dataset-link flex items-center gap-1">
                  Kaggle Source <ExternalLink size={12} />
                </a>
              </div>
              <div className="dataset-item">
                <h4 className="font-bold text-cyan-400">Real-world Augmentation</h4>
                <p className="text-sm text-slate-400 mt-1">Custom data from Roboflow Universe for varied lighting conditions.</p>
                <a href="https://universe.roboflow.com/" target="_blank" className="dataset-link flex items-center gap-1">
                  Roboflow Universe <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="stats-panel">
          <div className="control-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="stat-label">System Control</h3>
              <Shield size={18} className="text-cyan-400" />
            </div>
            <div className="mode-selector">
              <button className={`mode-btn ${mode === 'upload' ? 'active' : ''}`} onClick={() => setMode('upload')}>
                <Upload size={16} /> Upload
              </button>
              <button className={`mode-btn ${mode === 'camera' ? 'active' : ''}`} onClick={() => { setMode('camera'); initAudio(); }}>
                <Camera size={16} /> Live
              </button>
            </div>
            
            <div className="mt-6">
              <div className="flex justify-between text-xs font-bold text-slate-400 mb-2">
                <span>DETECTION SENSITIVITY</span>
                <span>{Math.round(sensitivity * 100)}%</span>
              </div>
              <input 
                type="range" min="0.1" max="0.9" step="0.1" 
                value={sensitivity} onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 bg-slate-800 rounded-lg h-1.5"
              />
            </div>

            {mode === 'upload' && (
              <button className="action-btn bg-cyan-600 hover:bg-cyan-500 w-full mt-4 flex items-center justify-center gap-2" onClick={() => fileInputRef.current.click()}>
                <Upload size={18} /> Select Feed
              </button>
            )}
            <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                setPreviewUrl(URL.createObjectURL(file));
                processImage(file);
              }
            }} accept="image/*" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="stat-card">
              <Users className="text-cyan-400 mb-2" size={20} />
              <p className="stat-label">Detected</p>
              <p className="stat-value text-white">{filteredDetections.length}</p>
            </div>
            <div className="stat-card">
              <CheckCircle2 className="text-emerald-400 mb-2" size={20} />
              <p className="stat-label">Compliant</p>
              <p className="stat-value text-emerald-400">{filteredDetections.filter(d => d.label === 'With Mask').length}</p>
            </div>
          </div>

          <div className={`stat-card ${filteredDetections.some(d => d.label === 'Without Mask') ? 'alert' : ''}`}>
            <XCircle className="text-red-400 mb-2" size={20} />
            <p className="stat-label">Violations</p>
            <p className="stat-value text-red-500">{filteredDetections.filter(d => d.label === 'Without Mask').length}</p>
          </div>

          {/* Compliance Chart */}
          <div className="chart-card">
            <h3 className="stat-label mb-2">Compliance Distribution</h3>
            <div className="flex items-center justify-center" style={{ width: '100%', height: '180px' }}>
              <PieChart width={300} height={180}>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ fontSize: '12px' }}
                />
              </PieChart>
            </div>
          </div>

          {/* Alert Log */}
          <div className="log-panel">
            <div className="log-header">
              <h3 className="stat-label">Activity Log</h3>
              <button className="text-slate-500 hover:text-white" onClick={() => setLogs([])}>
                <Trash2 size={14} />
              </button>
            </div>
            <div className="log-content">
              {logs.length === 0 ? (
                <div className="text-center text-slate-600 mt-10 text-xs">No activity recorded</div>
              ) : (
                logs.map(log => (
                  <div key={log.id} className="log-entry">
                    <span className="log-time">[{log.time}]</span>
                    <span className={`log-msg ${log.type}`}>
                      {log.type === 'violation' ? '⚠️' : '✅'} {log.msg}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      <footer className="main-footer">
        <div className="footer-content">
          <div className="footer-info">
            <p className="text-slate-500">Security Architecture by <strong className="text-cyan-400">Anannya Vyas</strong></p>
            <p className="text-xs text-slate-600 mt-1">Deep Learning Research & Sentinel Deployment</p>
          </div>
          <a href="https://github.com/Anannya-Vyas/deep-learning-project-mask-image-detection-.git" target="_blank" className="github-link">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
            SENTINEL REPOSITORY
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
