import { useState } from "react";

export const COACH_NAME = "Álex";

// Si existe public/coach/alex.png (la imagen del personaje de IA), se usa esa.
// Mientras tanto se dibuja un avatar sencillo.
export function CoachAvatar({ className = "" }: { className?: string }) {
  const [useImage, setUseImage] = useState(true);
  if (useImage) {
    return (
      <img
        className={className}
        src="coach/alex.png"
        alt={`${COACH_NAME}, tu entrenador`}
        onError={() => setUseImage(false)}
        style={{ display: "block", width: "100%", height: "auto" }}
      />
    );
  }
  return (
    <svg className={className} viewBox="0 0 200 240" role="img" aria-label={`${COACH_NAME}, tu entrenador`} style={{ display: "block", width: "100%", height: "auto" }}>
      <path d="M12 240c0-62 40-84 88-84s88 22 88 84Z" fill="#8F8A9E" />
      <path d="M12 240c0-30 10-50 26-62l14 62Z" fill="#7C7790" />
      <path d="M188 240c0-30-10-50-26-62l-14 62Z" fill="#7C7790" />
      <rect x="85" y="132" width="30" height="34" rx="11" fill="#D49A78" />
      <path d="M86 156c4 10 10 14 14 14s10-4 14-14c-6 2-10 3-14 3s-8-1-14-3Z" fill="#C48866" />
      <ellipse cx="57" cy="104" rx="7" ry="11" fill="#DDA582" />
      <ellipse cx="143" cy="104" rx="7" ry="11" fill="#DDA582" />
      <ellipse cx="100" cy="98" rx="43" ry="52" fill="#E8B391" />
      <path d="M56 96c-6-46 30-62 58-58 30 4 38 34 30 58-4-18-16-30-44-30s-36 12-44 30Z" fill="#2A2030" />
      <path d="M62 112c4 28 20 44 38 44s34-16 38-44c-8 14-20 22-38 22s-30-8-38-22Z" fill="#2A2030" opacity=".16" />
      <path d="M70 91q9-6 18-2M112 89q9-4 18 2" stroke="#2A2030" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="84" cy="104" r="4.2" fill="#2A2030" />
      <circle cx="116" cy="104" r="4.2" fill="#2A2030" />
      <path d="M100 106v14" stroke="#C48866" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M82 129q18 16 36 0" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M82 129q18 16 36 0" stroke="#2A2030" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".5" />
    </svg>
  );
}
