// The round head that most small enemies have: a ball with cheeks, big eyes and a mouth. Each of them paints it and puts his own hat on it.
// The eyes and the mouth are groups of their own, so that the view can close, squash and swap them.
import { modelKit } from './small-body-kit.js';
const { part, loft, ring, box, disc, drawn } = modelKit;

// Centimetres, as in small-body-kit.js. z: the middle of the ball. r: its radius. eyes, pupils, mouth: how high they are.
export const HEAD = { z: 152.6, r: 22.4, eyes: 154.5, pupils: 154, mouth: 142.4 };

// The colours that a paint has to have for it: skin, cheek, white, ink and tongue.
export const HEAD_PARTS = drawn(() => {
  part('head');
  loft(
    Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 9 - 0.5) * Math.PI * 0.985;
      return ring(HEAD.r * Math.cos(angle), HEAD.r * Math.cos(angle), HEAD.z + HEAD.r * Math.sin(angle), 0, 0, 18, 0);
    }),
    'skin',
  );
  for (const side of [-1, 1]) disc(side * 14.4, 13.4, 145, 3.7, 2.5, 3, 'cheek', 8);
  part('head', 'eyes');
  for (const side of [-1, 1]) disc(side * 8, 17.2, HEAD.eyes, 6.6, 8.2, 6, 'white', 14);
  part('head', 'pupils');
  for (const side of [-1, 1]) disc(side * 7.1, 22.6, HEAD.pupils, 3, 4.2, 1.4, 'ink', 10);
  part('head', 'mouth');
  disc(0, 17.2, HEAD.mouth, 5, 2.4, 3.6, 'ink', 10);
  disc(0, 18.6, HEAD.mouth - 0.9, 2.9, 1.1, 2.8, 'tongue', 8);
  part('head', 'grit');
  box(0, 19.2, HEAD.mouth, 6.2, 1.6, 2.6, 'ink', 0.3);
  for (const x of [-3.6, 0, 3.6]) box(x, 20.7, HEAD.mouth, 1.55, 0.7, 1.8, 'white', 0.2);
});

// The same parts for somebody's own model, which may change them.
export const roundHead = () => HEAD_PARTS.map(piece => ({ ...piece, v: [...piece.v], c: [...piece.c] }));
