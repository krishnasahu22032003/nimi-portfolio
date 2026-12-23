/* data/imperfection.ts — project six, page 2. LINE BREAKS ARE DATA: one string = one line on desktop. */
const DIR = "/projects/motion-in-chaos";

export const IMPERFECTION = {
  titleBlack: "im",
  titleRed: "PERFECTION",
  intro: ["Imperfection, ‘housed in the ‘Box of", "Curiosity,’ uses clay Tetra cartons to", "challenge beauty standards."],
  challengeHeading: "THE CHALLENGE",
  challenge: ["Select a common everyday product from any", "grocery store and craft a “Box of Curiosity”."],
  conceptHeading: "CONCEPT",
  concept: [
    "This art piece critiques the societal pressure placed on",
    "women to achieve an “ideal” body image, with that",
    "ideal shifting based on socioeconomic status.",
  ],
  symbolismHeading: "SYMBOLISM",
  /* `text[0]` sits on the same line as the label */
  symbolism: [
    { label: "Tetra cartons", text: [": Represent women’s figures"] },
    {
      label: "Brand value (increase)",
      text: [
        ": Higher value represents higher social",
        "class; hierarchy of cartons signify the increasing pressure to",
        "have a thin physique with higher social status.",
      ],
    },
    {
      label: "Crumbled straw:",
      text: [" Represents the increasing pressure placed on", "women as social class rises, suppressing self-expression."],
    },
    {
      label: "Three bottom left cartons",
      text: [": Depict the negative thoughts and", "emotions associated with societal pressure."],
    },
  ],
  caption: ["handcrafted with modeling clay and acrylic paint,", "paper measuring tape, mdf box."],
  box: {
    src: `${DIR}/box.webp`,
    width: 1100,
    height: 1655,
    alt: "A black box holding five painted clay cartons on rising shelves, each tied with measuring tape, and three white crushed cartons",
  },
  cartons: {
    src: `${DIR}/cartons.webp`,
    width: 1600,
    height: 620,
    alt: "Five clay drink cartons in a row, increasingly squeezed by measuring tapes",
  },
  amul: {
    src: `${DIR}/amul.webp`,
    width: 900,
    height: 1080,
    alt: "A clay model of an Amul Masti buttermilk carton beside the real carton",
  },
};