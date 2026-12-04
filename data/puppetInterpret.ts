/* -------------------------------------------------------------------------
 * data/puppetInterpret.ts
 *
 * Project eight · INTERPRET page (Canva page 108, card order from Canva page 109).
 * Positions and sizes live in components/ProjectInterpret.tsx (her Canva values).
 * FILES → public/projects/puppet-theatre/interpret/
 *
 * Each deck lists its cards FRONT → BACK:
 *   cards[0]  = the most visible card   (page 109, card "1")
 *   cards[1]  = right behind it         (page 109, card "2")
 *   cards[2]  = the third card          (page 109, card "3")
 *   cards[3…] = the rest of the deck, in any order (every card is clickable)
 * If a deck has fewer than 7 cards, plain card edges are drawn behind so it still looks like a thick deck.
 * ---------------------------------------------------------------------- */

const DIR = "/projects/puppet-theatre/interpret";

export type InterpretCard = {
  src: string;
  alt: string; // accessible description = the text on the card
};

export type InterpretDeck = {
  id: string;
  name: string; // "Happens" · "Feels" · "Changes"
  cards: InterpretCard[]; // front → back
};

export type InterpretData = {
  heading: string;
  subheading: string;
  paragraphs: string[][]; // one string per line, exactly as broken in Canva
  decks: InterpretDeck[]; // left → right
  footer: string[]; // one string per line
};

export const PUPPET_INTERPRET: InterpretData = {
  heading: "Interpret",
  subheading: "When the story gets stuck, give it a way forward.",
  paragraphs: [
    [
      "Storytelling does not always flow, especially when a child is performing in front of others. A moment of hesitation can quickly become pressure and affect their",
      "confidence. I introduced prompt cards as a small safety net: something a child can reach for when they do not know what happens next.",
    ],
    [
      "A story can move through three story engines: something happens, someone feels something, something changes. The prompt deck is built around these three,",
      "giving children different ways to move the story forward.",
    ],
  ],

  decks: [
    {
      id: "happens",
      name: "Happens",
      cards: [
        { src: `${DIR}/happens-1.jpg`, alt: "Happens card: Suddenly, the weather changed. Hint: Sunny, night, thunder, rain, stars." },
        { src: `${DIR}/happens-2.jpg`, alt: "Happens card: A loud noise came from nearby. What was it? Hint: A roar, a car crash, a bang." },
        { src: `${DIR}/happens-3.jpg`, alt: "Happens card: Someone was following them. Who could it be? Hint: A stranger, a friend, an animal." },
        { src: `${DIR}/happens-4.jpg`, alt: "Happens card: A strong wind blew everything away. One thing was left. What was it? Hint: A tree, a hat, a special object." },
        { src: `${DIR}/happens-5.jpg`, alt: "Happens card: A surprise package arrived. Who sent it? Hint: A letter, a gift, a mystery box." },
        { src: `${DIR}/happens-6.jpg`, alt: "Happens card: Something was found that nobody had ever seen before. Hint: An object, a creature." },
      ],
    },
    {
      id: "feels",
      name: "Feels",
      cards: [
        { src: `${DIR}/feels-1.jpg`, alt: "Feels card: One of them saw something amazing for the very first time. Hint: A magical place, a new creature, a wonderful sight." },
        { src: `${DIR}/feels-2.jpg`, alt: "Feels card: They had a fight. Each one thought they were right. Hint: Two different ideas, clash." },
        { src: `${DIR}/feels-3.jpg`, alt: "Feels card: One of them had been keeping a secret for a very long time. Hint: A hidden object, a secret promise, a surprise." },
        { src: `${DIR}/feels-4.jpg`, alt: "Feels card: One of them said something that hurt the other. Hint: Hurtful words, an argument, an apology." },
        { src: `${DIR}/feels-5.jpg`, alt: "Feels card: They had missed someone very much and now they were back. Hint: A lost friend, a family member, a surprise return." },
        { src: `${DIR}/feels-6.jpg`, alt: "Feels card: One of them was so tired they could barely keep going. Hint: A long journey, a tiring day, no sleep." },
        { src: `${DIR}/feels-7.jpg`, alt: "Feels card: Something went wrong, and it was their fault. Hint: A mistake, an accident, a broken object." },
        { src: `${DIR}/feels-8.jpg`, alt: "Feels card: One of them was very scared but tried not to show it. Hint: A hidden fear, a brave face." },
      ],
    },
    {
      id: "changes",
      name: "Changes",
      cards: [
        { src: `${DIR}/changes-1.jpg`, alt: "Changes card: The bad character was not bad after all. Hint: A misunderstanding, a kind act, a secret reason." },
        { src: `${DIR}/changes-2.jpg`, alt: "Changes card: One of them had an idea that changed the whole story. Hint: A clever plan, a new way, an unexpected solution." },
        { src: `${DIR}/changes-3.jpg`, alt: "Changes card: They finally found a place where they felt at home. Hint: A new home, a welcoming place, friends who accept them." },
        { src: `${DIR}/changes-4.jpg`, alt: "Changes card: Time passed. When it was over, everything felt different. Hint: Growing up, a new place, a changed friendship." },
        { src: `${DIR}/changes-5.jpg`, alt: "Changes card: A wrong turn, a map, a hidden path. Hint: Magic, a strange creature, a mysterious event." },
        { src: `${DIR}/changes-6.jpg`, alt: "Changes card: They realised they had been going the wrong way all along. Hint: A wrong turn, a map, a hidden path." },
        { src: `${DIR}/changes-7.jpg`, alt: "Changes card: Two who had never spoken became the most unlikely team. Hint: Two strangers, different characters, a common goal." },
      ],
    },
  ],

  footer: [
    "The prompts give the child a direction without deciding the story for them.",
    "They interpret the card, decide how it fits into the world they have created, and keep the story moving.",
  ],
};