/** Types et constantes partagés par le client et le serveur de the orto (monde 3D : plan x/z). */
export const ARENA = 24; // demi-côté de l'arène, en mètres
export const SPEED = 6; // mètres par seconde

export interface Input {
  mx: number; // -1..1 (axe x)
  mz: number; // -1..1 (axe z)
}

export interface PlayerView {
  id: string;
  name: string;
  x: number;
  y: number; // = z du monde 3D (l'interpolateur travaille en x/y)
  hue: number;
}

export interface Snap {
  players: PlayerView[];
}
