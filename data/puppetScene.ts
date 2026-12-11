/* -------------------------------------------------------------------------
 * data/puppetScene.ts
 *
 * Project eight · pages 110 + 111 ("For example" card → "Change the scene").
 * FILES → public/projects/puppet-theatre/scene/
 *     magnet_final_.glb   bird.jpg   cloud.jpg   moon.jpg   star.jpg   sun__thunder.jpg   wood-ball.jpg   drop.jpg
 * The card image is the SAME file the Interpret page already uses (happens-1.jpg).
 * ---------------------------------------------------------------------- */
const DIR = "/projects/puppet-theatre/scene";

export type SceneData = {
  /** page 110 */
  exampleLabel: string;
  card: { src: string; alt: string };
  /** how long page 110 stays before it turns into page 111, in ms (1000 = 1 second) */
  holdMs: number;
  /** page 111 */
  heading: string;
  paragraph: string[]; // one string per line, as broken in Canva
  instruction: string;
  flip: { toBack: string; toFront: string };
  /** the 3D file that holds the cloud, the rod, the wooden ball, every magnet and every element */
  model: string;
  /** photos of the shredded-plastic sheets (and the wood) wrapped onto the 3D shapes */
  textures: {
    cloud: string; sun: string; moon: string; star: string; bird: string; thunder: string;
    wood: string; // the wooden ball
    drop: string; // the rain drops
  };
  /** screen-reader names */
  names: Record<string, string>;
};

export const PUPPET_SCENE: SceneData = {
  exampleLabel: "For example:",
  card: {
    src: "/projects/puppet-theatre/interpret/happens-1.jpg",
    alt: "Happens card: Suddenly, the weather changed. Hint: Sunny, night, thunder, rain, stars.",
  },
  holdMs: 1000, // was 2000

  heading: "Change the scene.",
  paragraph: [
    "The magnetic elements allow children to change the time, weather",
    "and setting of the puppet theatre. By rearranging them, children can",
    "create different scenes, explore new possibilities and take the story in",
    "their own direction.",
  ],
  instruction: "Click an element to attach it to the cloud. Select another to replace it.",
  flip: { toBack: "Turn the cloud around", toFront: "Turn the cloud back" },

  model: `${DIR}/scene.glb`,
  textures: {
    cloud: `${DIR}/cloud.jpg`,
    sun: `${DIR}/sun__thunder.jpg`,
    thunder: `${DIR}/sun__thunder.jpg`,
    moon: `${DIR}/moon.jpg`,
    star: `${DIR}/star.jpg`,
    bird: `${DIR}/bird.jpg`,
    wood: `${DIR}/wood-ball.jpg`,
    drop: `${DIR}/drop.jpg`,
  },
  names: {
    sun: "Sun",
    moon: "Moon",
    "star-big": "Big star",
    "star-small": "Small star",
    "thunder-1": "Thunder, left",
    "thunder-2": "Thunder, right",
    bird: "Bird",
    drop: "Rain drops",
  },
};