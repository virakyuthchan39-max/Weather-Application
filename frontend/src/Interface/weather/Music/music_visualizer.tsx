
import {useEffect,useRef} from "react"

interface AudioVisualizerProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  currentTrack: string;
  isDarkMode: boolean;
  isHide: boolean
}
let sharedAudioCtx: AudioContext | null = null;
const sharedSourceMap = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ audioRef, isDarkMode, isHide, currentTrack }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const isHideRef = useRef(isHide);
  const isDarkModeRef = useRef(isDarkMode);

  useEffect(() => {
    isHideRef.current = !isHide;
  }, [isHide]);

  useEffect(() => {
    isDarkModeRef.current = isDarkMode;
  }, [isDarkMode]);
  useEffect(() => {
    const audio = audioRef.current;
    const canvas = canvasRef.current;
    if (!audio || !canvas) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioCtx = sharedAudioCtx;
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    let source = sharedSourceMap.get(audio);
    if (!source) {
      try {
        source = audioCtx.createMediaElementSource(audio);
        sharedSourceMap.set(audio, source);
        source.connect(audioCtx.destination);
      } catch {
        return;
      }
    }
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const ctx = canvas.getContext("2d");

    const renderFrame = () => {
      rafRef.current = requestAnimationFrame(renderFrame);
      analyser.getByteFrequencyData(dataArray);
      if (!ctx) return;

      // ✅ អានតម្លៃថ្មីៗពី ref
      const currentIsHide = isHideRef.current;
      const currentIsDark = isDarkModeRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 0.6;
      const gap = (canvas.width / bufferLength) * 0.4;
      const centerY = canvas.height / 2;

      // ✅ បើ isHide គូរពេញ Canvas ទាំងអស់ (មិនកាត់)
      if (!currentIsHide) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, canvas.width, centerY);
        ctx.clip();
      }
      ctx.lineCap = "round";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = !currentIsDark ? "cyan" : "red";
      for (let i = 0; i < bufferLength; i++) {
        let value = dataArray[i];
        if (i < 6) value = value * 1.3;
        let barHeight = (value / 255) * canvas.height;
        if (barHeight < 4) barHeight = 4;
        const x = i * (barWidth + gap) + barWidth / 2 + gap;
        ctx.beginPath();
        ctx.lineWidth = barWidth;    
        ctx.moveTo(x, centerY);
        ctx.lineTo(x, centerY - barHeight);
        ctx.stroke();
      }
      if (!currentIsHide) {
        ctx.restore();
      }
    };
    renderFrame();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try { analyser.disconnect(); } catch {}
      try { source?.disconnect(analyser); } catch {}
    };
  }, [audioRef, currentTrack]);

  // ✅ ប្តូរទំហំ Canvas តាម isHide
  const canvasWidth = !isHide ? 1200 : 300;
  const canvasHeight = !isHide ? 320 : 50;

  return (
    <canvas
      ref={canvasRef}
      width={canvasWidth}
      height={canvasHeight}
      className="rounded-md h-full drop-shadow-lg/30"
    />
  );
};

export default AudioVisualizer