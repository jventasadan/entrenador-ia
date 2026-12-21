# Entrenador IA

App web (React + TypeScript + Vite) con un entrenador personal de IA, "Álex":

- Cuestionario inicial (objetivo, tiempo, lesiones, alergias, aparatos de cocina...)
- Plan semanal de entrenamiento generado a partir de las respuestas
- 9 ejercicios con la cámara: cuenta repeticiones, corrige la técnica y motiva por voz
- Menú semanal con recetas, variante de freidora de aire y lista de la compra

Todo se procesa en el móvil (la cámara no sale del dispositivo) y los datos se guardan en el propio navegador.

## Dónde tocar

| Qué | Dónde |
| --- | --- |
| Reglas, ángulos y frases de cada ejercicio | `src/data/exercises.ts` |
| Recetas y alimentos | `src/data/recipes.ts`, `src/data/foods.ts` |
| Motor de repeticiones | `src/lib/engine.ts` |
| Medidas del cuerpo a partir de la cámara | `src/lib/pose.ts` |
| Plan de entrenamiento | `src/lib/plan.ts` |
| Menú, calorías y lista de la compra | `src/lib/menu.ts` |
| Reglas de seguridad (cuándo no dar menú) | `src/lib/safety.ts` |
| Imagen del entrenador | `public/coach/alex.png` |
| Vídeos explicativos | `public/videos/<id-del-ejercicio>.mp4` |

Los ids de los ejercicios son: sentadilla, zancada, puente, curl, press, remo, plancha, deadbug, sentadilla-press.

## Desarrollo

```
npm install
npm run dev
```

La cámara en el móvil necesita https. La publicación en GitHub Pages es automática al subir a `main`.
