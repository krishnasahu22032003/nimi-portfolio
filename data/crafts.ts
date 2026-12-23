/* data/crafts.ts — project six, page 3. */
const DIR = "/projects/motion-in-chaos";

export const CRAFTS = {
  left: {
    title: "METAL POT HOLDER STAND",
    notes: ["MS wire", "Bending & Twisting"],
    image: {
      src: `${DIR}/pot-stand.webp`,
      width: 942,
      height: 1161,
      alt: "A black wire cube stand with spiders and a dragonfly, holding a blue pot of pink bougainvillea",
    },
  },
  right: {
    title: "KAKA",
    notes: ["Modeling clay"],
    back: {
      src: `${DIR}/kaka-back.webp`,
      width: 700,
      height: 1016,
      alt: "Terracotta relief of an old man’s face",
    },
    front: {
      src: `${DIR}/kaka-front.webp`,
      width: 800,
      height: 1141,
      alt: "Second view of the terracotta face, showing its large nose and deep wrinkles",
    },
  },
};