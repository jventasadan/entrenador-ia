import { useCallback, useEffect, useRef, useState } from "react";
import { DrawingUtils, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { computeMetrics, type Metrics } from "./pose";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export type FrameHandler = (metrics: Metrics | null, now: number) => void;
export type PoseStatus = "idle" | "loading" | "ready" | "error";

export function usePose() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handlerRef = useRef<FrameHandler | null>(null);
  const skeletonRef = useRef(true);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const rafRef = useRef(0);
  const lastTime = useRef(-1);
  const [status, setStatus] = useState<PoseStatus>("idle");
  const [error, setError] = useState("");
  const [aspect, setAspect] = useState(3 / 4);

  const loop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (video && landmarker && video.readyState >= 2 && video.currentTime !== lastTime.current) {
      lastTime.current = video.currentTime;
      const now = performance.now();
      const result = landmarker.detectForVideo(video, now);
      const lm = result.landmarks[0];
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (lm && skeletonRef.current) {
          const du = new DrawingUtils(ctx);
          du.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, { color: "#FFB020", lineWidth: 3 });
          du.drawLandmarks(lm, { color: "#FFFFFF", radius: 3 });
        }
      }
      const a = video.videoWidth / (video.videoHeight || 1);
      handlerRef.current?.(lm ? computeMetrics(lm, a) : null, now);
    }
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
    setStatus("idle");
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = useCallback(
    async (front: boolean): Promise<boolean> => {
      setStatus("loading");
      setError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: front ? "user" : "environment", width: { ideal: 480 }, height: { ideal: 640 } },
          audio: false,
        });
        streamRef.current = stream;
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        const w = video.videoWidth || 480;
        const h = video.videoHeight || 640;
        setAspect(w / h);
        if (canvasRef.current) {
          canvasRef.current.width = w;
          canvasRef.current.height = h;
        }
        try {
          wakeRef.current = (await navigator.wakeLock?.request("screen")) ?? null; // pantalla siempre encendida
        } catch {
          /* no es imprescindible */
        }
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
        landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        });
        lastTime.current = -1;
        setStatus("ready");
        rafRef.current = requestAnimationFrame(loop);
        return true;
      } catch (e) {
        stop();
        setError(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Necesito acceso a la cámara. Permítelo en los ajustes del navegador y vuelve a intentarlo."
            : "No se ha podido iniciar la cámara. Comprueba la conexión a internet y que la página use https.",
        );
        setStatus("error");
        return false;
      }
    },
    [loop, stop],
  );

  return { videoRef, canvasRef, handlerRef, skeletonRef, status, error, aspect, start, stop };
}
