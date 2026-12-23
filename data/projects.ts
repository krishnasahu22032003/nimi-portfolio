/* -------------------------------------------------------------------------
 * data/projects.ts        (or src/data/projects.ts if you use a src folder)
 *
 * One entry per project (key = slug, must match the slug in the slider).
 * Hero media: EITHER `video` (project one) OR `image` (project two, three)
 *             OR `gallery` (project eight: auto-changing photo slideshow with arrows).
 * Optional `story`            → page 2 heading + paragraphs (project one).
 *                               `story.art` puts a full-page illustration behind the text (project one).
 * Optional `statement`        → page 2 centred uppercase statement (project three).
 * Optional `echoConcept`      → page 3 CONCEPT (project three, data/echoConcept.ts).
 * Optional `echoShapes`       → page 4 "What shapes a note?" (project three, data/echoShapes.ts).
 * Optional `echoSound`        → page 5 dimensions + sound (project three, data/echoSound.ts).
 * Optional `materialExploration` → page 6 material exploration (project three, data/materialExploration.ts).
 * Optional `colourStory`      → page 2 as colour-changing tiles + text (project two, data/colourStory.ts).
 * Optional `collage`          → page 3 collage (project two, data/collage.ts).
 * Optional `knotStory`        → page 4 knot photo + two paragraphs (project two, data/knotStory.ts).
 * Optional `behindScene`      → page 5 video + caption + text + sketch (project two, data/behindScene.ts).
 * Optional `joinery`          → page 6 three detail photos + three notes (project two, data/joinery.ts).
 * Optional `concept` · `formExploration` · `fabrication` · `ending` → the later sections.
 *   project two's `ending` (data/endingChair.ts) is the closing clip, right after the joinery page.
 * Optional `howItWorks`       → "HOW IT WORKS · BUILD" page + the BUILD / COMPOSE / INTERPRET / PERFORM timeline
 *                               (project eight, components/ProjectBuild.tsx + data/puppetBuild.ts).
 *
 * Project three (Echo Pan) currently has pages 1–6 — add its sections here when her next pages are ready.
 * Project eight (Puppet theatre) currently has page 1 only — add its sections here when her next pages are ready.
 *
 * LINE BREAKS ARE DATA. On desktop (≥1280px) every string below is rendered as ONE line,
 * exactly as she broke it in Canva. Below 1280px the lines reflow.
 * ---------------------------------------------------------------------- */
import type { ConceptData } from "./concept";
import { SEESAW_CONCEPT } from "./concept";
import type { FormExplorationData } from "./formExploration";
import { SEESAW_FORM_EXPLORATION } from "./formExploration";
import type { FabricationData } from "./fabrication";
import { SEESAW_FABRICATION } from "./fabrication";
import type { EndingData } from "./ending";
import { SEESAW_ENDING } from "./ending";
import type { ColourStoryData } from "./Colourstory ";
import { CHAIR_COLOUR_STORY } from "./Colourstory ";
import type { CollageData } from "./Collage ";
import { CHAIR_COLLAGE } from "./Collage ";
import type { KnotStoryData } from "./knotStory";
import { CHAIR_KNOT_STORY } from "./knotStory";
import type { BehindSceneData } from "./behindScene";
import { CHAIR_BEHIND_SCENE } from "./behindScene";
import type { JoineryData } from "./joinery";
import { CHAIR_JOINERY } from "./joinery";
import { CHAIR_ENDING } from "./Endingchair";
import type { StatementData } from "../components/Projectstatement";
import type { OpportunityData } from "./puppetOpportunity";
import { PUPPET_OPPORTUNITY } from "./puppetOpportunity";
/* NOTE: the path below matches the file name exactly as it is on your disk (it has a trailing space,
   like "Colourstory " and "Collage " above). If you rename the file to  echoConcept.ts  (recommended),
   change both paths to "./echoConcept". */
import type { EchoConceptData } from "./Echoconcept ";
import type { MaterialData } from "./puppetMaterial";
import { PUPPET_MATERIAL } from "./puppetMaterial";
import { ECHO_PAN_CONCEPT } from "./Echoconcept ";
import type { EchoShapesData } from "./echoShapes";
import { ECHO_PAN_SHAPES } from "./echoShapes";
import type { EchoSoundData } from "./Echosound ";
import { ECHO_PAN_SOUND } from "./Echosound ";
/* page 6 (this file has a normal name, no trailing space) */
import type { MaterialExplorationData } from "./materialExploration.";
import { ECHO_PAN_MATERIALS } from "./materialExploration.";
import type { ConstructionData } from "./construction";
import { ECHO_PAN_CONSTRUCTION } from "./construction";
import type { EchoTestingData } from "./echoTesting";
import { ECHO_PAN_TESTING } from "./echoTesting";
import type { EchoEndData } from "./echoEnding";
import { ECHO_PAN_END } from "./echoEnding";
import type { AboutData } from "./puppetAbout";
import { PUPPET_ABOUT } from "./puppetAbout";
import type { FeaturesData } from "./puppetFeatures";
import { PUPPET_FEATURES } from "./puppetFeatures";
import type { SwatchesData } from "./puppetSwatches";
import { PUPPET_SWATCHES } from "./puppetSwatches";
import type { ResearchData } from "./puppetResearch";
import { PUPPET_RESEARCH } from "./puppetResearch";
import type { UserTestingData } from "./puppetUserTesting";
import { PUPPET_USER_TESTING } from "./puppetUserTesting";
import type { TargetUserData } from "./puppetTargetUser";
import { PUPPET_TARGET_USER } from "./puppetTargetUser";
import type { WhyData } from "./puppetWhy";
import { PUPPET_WHY } from "./puppetWhy";
import type { IterationsData } from "./puppetIterations";
import { PUPPET_ITERATIONS } from "./puppetIterations";
import type { EndData } from "./puppetEnd";
import { PUPPET_END } from "./puppetEnd";
import type { ComposeData } from "./puppetCompose";
import { PUPPET_COMPOSE } from "./puppetCompose";
import type { PerformData } from "./puppetPerform";
import { PUPPET_PERFORM } from "./puppetPerform";
import type { InterpretData } from "./puppetInterpret";
import { PUPPET_INTERPRET } from "./puppetInterpret";
import type { SceneData } from "./puppetScene";        // ← ADD
import { PUPPET_SCENE } from "./puppetScene";          // ← ADD
import type { MotionData } from "./motionInChaos";
import { MOTION_IN_CHAOS } from "./motionInChaos";

export type ProjectDetailData = {
  slug: string;
  title: string; // 18 · Medium · #000
  tagline: string; // 18 · Medium · #000
  tags: string; // 14 · Regular · #404040
  meta?: string; // 14 · Regular · #404040
  note?: string[]; // 14 · Regular · #404040 — one string per line
  /** hero VIDEO (project one) */
  video?: {
    mp4: string;
    webm?: string;
    label: string; // accessible description (silent, no controls)
    /** which part of the clip stays visible when it is cropped into the portrait frame */
    position?: string; // CSS object-position, default "50% 50%"
  };
  /** hero PHOTO (project two, three). Same frame, same beige panel, same reveal as the video. */
  image?: {
    src: string;
    alt: string;
    position?: string; // CSS object-position, default "50% 50%"
    sizes?: string; // next/image `sizes`; override when a wide photo is cropped into the portrait frame
  };
  /** hero SLIDESHOW (project eight): same frame, same beige panel, same reveal as the single photo.
      Crossfades automatically, with left / right arrows. Canva's page timer says 5.0s → default 5000ms. */
  gallery?: {
    slides: { src: string; alt: string; position?: string }[]; // position = CSS object-position
    intervalMs?: number; // default 5000
  };
  /** small circular client logo, bottom-right of the page-1 text block (project eight) */
  badge?: { src: string; alt: string };
  /** px between the tags / meta block and the note (default 12). Her Canva page 1 for project eight uses 24 */
  noteGap?: number;
  /** how high the page-1 text block sits above the photo's bottom edge, as a share of the photo height
      (default 0.074). Project eight's Canva page has the text higher → 0.0964 */
  introPb?: number;
  about?: AboutData;
  /** "Key features" page: pinned section, scrolling moves ten numbered feature cards sideways (project eight, page 3) */
  features?: FeaturesData;
  /** "Opportunity" page: pipe diagram + auto-changing photos + swatches intro (project eight) */
  opportunity?: OpportunityData;
  /** "HDPE swatches" page: 3 × 3 tiles that flip from shredded plastic to the heat-pressed result (project eight) */
  swatches?: SwatchesData;
  /** "What the material taught me" page: four bullets + auto-changing photos (project eight) */
  materialTaught?: MaterialData;
  research?: ResearchData;
  /** "HOW IT WORKS · BUILD" page (3D flat panels → click to build the theatre) and the fixed
      BUILD / COMPOSE / INTERPRET / PERFORM timeline that stays on pages 102–108 (project eight).
      The content lives in data/puppetBuild.ts; this is only an on / off switch. */
  howItWorks?: boolean;
  compose?: ComposeData;
  /** "Build the environment" page: stationary 3D theatre + tap-to-place characters (project eight) */
  environment?: boolean;
  /** "USER TESTING" page: hover a number 01–13 → the video and the observation / insight / design direction change (project eight, page 109) */
  /** Pick your characters page — 3D stick puppets */
  characters?: boolean;
  /** "INTERPRET" page: three prompt-card decks (project eight) */
  interpret?: InterpretData;
  /** pages 110–111: "For example" card → "Change the scene" (3D cloud + magnetic elements) */
  scene?: SceneData;
  /** "PERFORM" page: two clips with play / pause / mute (project eight, after Pick your characters) */
  perform?: PerformData;
  userTesting?: UserTestingData;
  targetUser?: TargetUserData;
  /** "WHY PUPPET THEATRE ?" page: kicker + headline + four learning cards (project eight, page 115) */
  whyPuppet?: WhyData;
  /** "ITERATIONS & PROTOTYPES": six sticky-stacking colour cards (project eight) */
  iterations?: IterationsData;

  endPage?: EndData;
  story?: {
    heading: string[]; // 16 · Medium · #000 — one string per line
    paragraphs: string[][]; // 14 · Regular · #000 — one string per line
    /** full-page illustration behind the text (project one). Path inside /public. */
    art?: string;
  };
  /** a single centred uppercase statement page (project three, page 2) */
  statement?: StatementData;
  /** CONCEPT page: ? + eye icons, two paragraphs, pan flute + bansuri sketch, Echo Pan sketch (project three, page 3) */
  echoConcept?: EchoConceptData;
  /** "What shapes a note?" page: render + measurements drawn in by scroll (project three, page 4) */
  echoShapes?: EchoShapesData;
  /** "How the dimensions are calculated ? | How it affects the sound ?" page (project three, page 5) */
  echoSound?: EchoSoundData;
  /** "Material exploration" page: hover a material → its acoustic / making / object details (project three, page 6) */
  materialExploration?: MaterialExplorationData;
  /** "Construction" page: six workshop photos / clips in a 3 × 2 grid (project three, page 7) */
  construction?: ConstructionData;
  /** "Testing" page: two clips on a beige / white split (project three, page 8) */
  echoTesting?: EchoTestingData;
  /** "End" page: two videos with left / right arrows (project three, page 9) */
  echoEnd?: EchoEndData;
  /** tiles that change colour one after another + text */
  colourStory?: ColourStoryData;
  /** collage page: chair cutouts, sketch, statement text (data/collage.ts) */
  collage?: CollageData;
  /** knot page: full-bleed photo + two paragraphs (data/knotStory.ts) */
  knotStory?: KnotStoryData;
  /** "Behind the scene" page: video + caption + text + sketch (data/behindScene.ts) */
  behindScene?: BehindSceneData;
  /** details page: three photos on beige / white / cream bands + three numbered notes (data/joinery.ts) */
  joinery?: JoineryData;
  /** optional CONCEPT section (pinned image sequence) */
  concept?: ConceptData;
  /** optional FORM EXPLORATION section (pinned sketch gallery) */
  formExploration?: FormExplorationData;
  /** optional FABRICATION section (clickable timeline) */
  fabrication?: FabricationData;
  /** optional ENDING: the closing clip, centred, after the last section */
  ending?: EndingData;
   /** project six, page 1: replaces the standard hero */
  motion?: MotionData;
};

export const PROJECT_DETAILS: Record<string, ProjectDetailData> = {
  one: {
    slug: "one",
    title: "Seesaw",
    tagline: "A bench in-between.",
    tags: "Playful · Interactive · Experience-led",
    meta: "Pre-Thesis Project · 2025–26",
    note: [
      "Exhibited at Venkataappa Art Gallery, Bengaluru · inviting visitors",
      "to sit, interact and experience the piece.",
    ],
    video: {
      mp4: "/projects/seesaw/seesaw.mp4",
      webm: undefined, // optional: "/projects/seesaw/seesaw.webm"
      label: "Children and visitors sitting and rocking on the Seesaw bench at the exhibition",
      position: "50% 50%",
    },
    story: {
      /* the playground drawing behind the text → put the file at  public/projects/seesaw/playground.png */
      art: "/projects/seesaw/playground.png",
      heading: ["What happens when a playground memory becomes", "furniture?"],
      paragraphs: [
        [
          "My process positions itself between logic and spontaneity:",
          "using tools to create stories, processes to create objects, and",
          "techniques to create experiences.",
        ],
        [
          "With Seesaw, I was interested in what happens when a familiar",
          "childhood experience is taken out of its original context and given a",
          "new purpose. Rather than simply designing a bench, I wanted to",
          "explore how an object could influence the way we sit, move and",
          "interact with it.",
        ],
        [
          "I took on the challenge of engineering a familiar surprise to create",
          "something that feels recognisable at first, yet unexpected through use.",
        ],
      ],
    },
    concept: SEESAW_CONCEPT,
    formExploration: SEESAW_FORM_EXPLORATION,
    fabrication: SEESAW_FABRICATION,
    ending: SEESAW_ENDING,
  },

  /* ============================ project two ============================ */
  two: {
    slug: "two",
    title: "Beso. “to sit”",
    tagline: "Chandigarh Chair",
    tags: "Skill-based project · Furniture making",
    /* page 1 on her Canva has only these three lines → no `meta`, no `note` */
    image: {
      src: "/projects/chandigarh/hero.jpg", // 2000 × 2455 px
      alt: "A woman sitting in the Chandigarh chair against a warm grey backdrop",
      position: "50% 50%",
    },
    colourStory: CHAIR_COLOUR_STORY,
    collage: CHAIR_COLLAGE,
    knotStory: CHAIR_KNOT_STORY,
    behindScene: CHAIR_BEHIND_SCENE,
    joinery: CHAIR_JOINERY, // page 6
    ending: CHAIR_ENDING, // the closing clip, right after the joinery page
    /* concept / formExploration / fabrication → not used for this project */
  },

  /* ============================ project four ============================ */
  four: {
    slug: "three",
    title: "Echo Pan",
    tagline: "A handcrafted hybrid flute",
    tags: "Instrument Design · Sound Exploration · Material Studies",
    /* page 1 has only these three lines → no `meta`, no `note` */
    image: {
      src: "/projects/echo-pan/hero1.png", // 2576 × 1375 px landscape render
      alt: "Echo Pan: a black flute joined to a row of five walnut and curly maple pan pipes on a soft peach backdrop",
      /* The render is landscape but the frame is portrait (0.8146), so cover-cropping shows only ~43.5% of
         the width. 63% slides the crop to the right: the flute enters from the left edge and the pipes
         finish just before the right edge, as in her layout. Nudge ±2% to fine-tune. */
      position: "63% 50%",
      /* the image is drawn ~1.15× the viewport wide inside the frame, so next/image must pick a big source */
      sizes: "(max-width: 820px) 230vw, 115vw",
    },
    /* page 2 — centred uppercase statement (components/ProjectStatement.tsx) */
    statement: { text: "Can two instruments become one?" },
    /* page 3 — CONCEPT (components/ProjectEchoConcept.tsx + data/echoConcept.ts) */
    echoConcept: ECHO_PAN_CONCEPT,
    /* page 4 — "What shapes a note?" (components/ProjectEchoShapes.tsx + data/echoShapes.ts) */
    echoShapes: ECHO_PAN_SHAPES,
    /* page 5 — dimensions + sound (components/ProjectEchoSound.tsx + data/echoSound.ts) */
    echoSound: ECHO_PAN_SOUND,
    /* page 6 — material exploration (components/ProjectMaterialExploration.tsx + data/materialExploration.ts) */
    materialExploration: ECHO_PAN_MATERIALS,
    /* page 7 — construction (components/ProjectConstruction.tsx + data/construction.ts) */
    construction: ECHO_PAN_CONSTRUCTION,
    /* page 8 — testing (components/ProjectEchoTesting.tsx + data/echoTesting.ts) */
    echoTesting: ECHO_PAN_TESTING,
    /* page 9 — end: two videos with arrows (components/ProjectEchoEnd.tsx + data/echoEnding.ts) */
    echoEnd: ECHO_PAN_END,
  },

    six: {
    slug: "six",
    title: "Motion in Chaos",
    tagline: "Kinetic Installation",
    tags: "Kinetic Installation",
    motion: MOTION_IN_CHAOS,
  },

  /* ============================ project eight ============================ */
  eight: {
    slug: "eight",
    title: "Puppet theatre",
    tagline: "Stories you can build, hold, and perform.",
    tags: "Educational product · Creative learning · Buildable",
    meta: "Thesis Project · 2025–26",
    note: ["Client Project · Moware, Nepal · 2026"],
    noteGap: 24, // her Canva page 1 leaves a larger gap before the client line
    introPb: 0.0964, // her Canva page 1 has the text block higher than the other projects
    badge: {
      src: "/projects/puppet-theatre/moware-logo.jpg",
      alt: "Moware Nepal logo",
    },
    gallery: {
      intervalMs: 2500, // Canva's page timer says 5.0s
      slides: [
        {
          src: "/projects/puppet-theatre/01-setup.jpg",
          alt: "The Fable Box puppet theatre set up on two tables at the exhibition, with its poster and prints on the wall behind",
          position: "50% 50%",
        },
        {
          src: "/projects/puppet-theatre/02-peek.jpg",
          alt: "Children peek through the stage of the puppet theatre while the designer leans in, smiling",
          position: "50% 50%",
        },
        {
          src: "/projects/puppet-theatre/03-family.jpg",
          alt: "A family gathers around the table as a child picks up a puppet from the basket",
          position: "50% 40%",
        },
        {
          src: "/projects/puppet-theatre/04-play.jpg",
          alt: "A girl reaches into the stage to move a puppet while the designer and a visitor watch",
          position: "50% 45%",
        },
        {
          src: "/projects/puppet-theatre/05-designer.jpg",
          alt: "Nimi standing beside the exhibit, with a film of children playing on the screen behind her",
          position: "50% 35%",
        },
      ],
    },
    /* page 2 onwards → add sections here when her next pages are ready */
    about: PUPPET_ABOUT,
    /* page 3 — KEY FEATURES (components/ProjectFeatures.tsx + data/puppetFeatures.ts) */
    features: PUPPET_FEATURES,
    /* page 4 onwards → add sections here when her next pages are ready */
    /* page 4 — OPPORTUNITY (components/ProjectOpportunity.tsx + data/puppetOpportunity.ts) */
    opportunity: PUPPET_OPPORTUNITY,
    /* page 5 — HDPE SWATCHES (components/ProjectSwatches.tsx + data/puppetSwatches.ts) */
    swatches: PUPPET_SWATCHES,
    /* page 6 — WHAT THE MATERIAL TAUGHT ME (components/ProjectMaterial.tsx + data/puppetMaterial.ts) */
    materialTaught: PUPPET_MATERIAL,
    research: PUPPET_RESEARCH,
    /* page 102 — HOW IT WORKS · BUILD + the timeline (components/ProjectBuild.tsx + data/puppetBuild.ts) */
    howItWorks: true,
    compose: PUPPET_COMPOSE,
    environment: true,
    /* Page 107 — PICK YOUR CHARACTERS */
    characters: true,
    interpret: PUPPET_INTERPRET,
    scene: PUPPET_SCENE,
    perform: PUPPET_PERFORM,
    /* page 109 — USER TESTING (components/ProjectUserTesting.tsx + data/puppetUserTesting.ts) */
    userTesting: PUPPET_USER_TESTING,
    /* page — TARGET USER (components/ProjectTargetUser.tsx + data/puppetTargetUser.ts) */
    targetUser: PUPPET_TARGET_USER,
    /* page 115 — WHY PUPPET THEATRE ? (components/ProjectWhy.tsx + data/puppetWhy.ts) */
    whyPuppet: PUPPET_WHY,
    iterations: PUPPET_ITERATIONS,
    endPage: PUPPET_END,
  },
};

export const PROJECT_SLUGS: string[] = Object.keys(PROJECT_DETAILS);