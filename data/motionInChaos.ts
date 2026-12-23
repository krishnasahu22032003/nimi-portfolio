/* data/motionInChaos.ts — project six, page 1. LINE BREAKS ARE DATA: one string = one line on desktop. */
export type MotionClip = { src: string; poster: string; label: string };

export type MotionData = {
  title: string;
  kind: string;
  wide: MotionClip; // 16:9
  tall: MotionClip; // 9:16
  conceptHeading: string;
  paragraphs: string[][];
  size: string;
  location: string[];
};

const DIR = "/projects/motion-in-chaos";

export const MOTION_IN_CHAOS: MotionData = {
  title: "MOTION IN CHAOS",
  kind: "Kinetic Installation",
  wide: {
    src: `${DIR}/installation.mp4`,
    poster: `${DIR}/installation.jpg`,
    label: "A visitor turns a wheel and the bicycle-wheel installation moves, casting shadows on a tiled wall",
  },
  tall: {
    src: `${DIR}/detail.mp4`,
    poster: `${DIR}/detail.jpg`,
    label: "Side view of the kinetic installation at night, with visitors standing behind it",
  },
  conceptHeading: "CONCEPT",
  paragraphs: [
    [
      "Made from discarded bicycle wheels and reclaimed materials, Motion in Chaos brings individual moving elements",
      "together into one interconnected installation. Despite their varying heights and arrangements, the wheels move in",
      "synchrony, transforming a collection of discarded parts into a unified kinetic structure.",
    ],
    [
      "Inspired by life’s continuous movement through challenges and chaos, the installation explores how seemingly",
      "disconnected elements can come together to create harmony.",
    ],
  ],
  size: "450 × 250 cm",
  location: ["Permanent installation at Srishti", "Manipal Institute of Art, Design", "and Technology, Bengaluru."],
};