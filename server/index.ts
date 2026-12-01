/** Logique serveur de the orto (autoritaire) : déplacements sur le plan x/z de l'arène. */
import { defineGame } from "../../../shared/game.ts";
import { ARENA, SPEED, type Input, type Snap } from "../shared.ts";

interface Player {
  x: number;
  z: number;
  hue: number;
  input: Input;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export default defineGame<Player>({
  slug: "the-orto",
  maxPlayers: 8,
  tickRate: 30,
  snapshotRate: 15,
  chat: true,
  createRoom(ctx) {
    return {
      init: () => ({ arena: ARENA }),
      onJoin(player, saved) {
        const s = saved as Partial<Player> | undefined;
        player.data = {
          x: s?.x ?? (ctx.random() - 0.5) * 8,
          z: s?.z ?? (ctx.random() - 0.5) * 8,
          hue: s?.hue ?? Math.floor(ctx.random() * 360),
          input: { mx: 0, mz: 0 },
        };
      },
      onLeave: (p) => ({ x: p.data.x, z: p.data.z, hue: p.data.hue }),
      onInput(player, input) {
        const i = input as Partial<Input>;
        player.data.input = { mx: clamp(Number(i.mx) || 0, -1, 1), mz: clamp(Number(i.mz) || 0, -1, 1) };
      },
      update(dt) {
        for (const p of ctx.players()) {
          const { mx, mz } = p.data.input;
          const len = Math.max(1, Math.hypot(mx, mz));
          p.data.x = clamp(p.data.x + (mx / len) * SPEED * dt, -ARENA, ARENA);
          p.data.z = clamp(p.data.z + (mz / len) * SPEED * dt, -ARENA, ARENA);
        }
      },
      snapshot: (): Snap => ({
        players: ctx.players().map((p) => ({ id: p.id, name: p.name, x: +p.data.x.toFixed(2), y: +p.data.z.toFixed(2), hue: p.data.hue })),
      }),
    };
  },
});
