export const COACH_NAME = "Álex";

// Foto del entrenador (imagen generada con IA). El contenedor define el tamaño;
// la imagen se recorta para llenarlo, mostrando siempre la cara.
export function CoachAvatar({ className = "" }: { className?: string }) {
  return (
    <img
      className={className}
      src="coach/alex-face.jpg"
      alt={`${COACH_NAME}, tu entrenador`}
      style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 15%" }}
    />
  );
}

// Foto a pantalla completa con el gimnasio de fondo (se usa durante las series).
export function CoachBackdrop() {
  return (
    <>
      <img className="backdrop" src="coach/alex-full.jpg" alt={`${COACH_NAME}, tu entrenador, en el gimnasio`} />
      <div className="shade" />
    </>
  );
}
