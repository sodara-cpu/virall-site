// Jeu « Vrai ou légende ? » : chaque affirmation est tirée d'un dossier de sources du site (content/sources.ts).
// Une affirmation « vraie » est établie par les sources ; une « légende » est une idée reçue que le dossier dément.
// Ne jamais ajouter une question sur un point marqué « débattu » ou « non vérifié ».

import type { Locale } from "./i18n";

export type QuizItem = {
  slug: string; // production liée
  answer: "true" | "myth";
  statement: Record<Locale, string>;
  explanation: Record<Locale, string>;
};

export const quiz: QuizItem[] = [
  {
    slug: "formose",
    answer: "true",
    statement: {
      fr: "En 897, à Rome, un pape mort depuis neuf mois a été jugé devant un tribunal d'Église.",
      en: "In 897, in Rome, a pope who had been dead for nine months was put on trial before a church court.",
    },
    explanation: {
      fr: "Le corps de Formose est jugé sur ordre du pape Étienne VI ; un diacre répond à la place du mort.",
      en: "Formosus's body was tried on the orders of Pope Stephen VI; a deacon answered for the dead man.",
    },
  },
  {
    slug: "vingre-1914",
    answer: "myth",
    statement: {
      fr: "À Vingré, en 1914, seuls les six soldats fusillés avaient été traduits devant le conseil de guerre.",
      en: "At Vingré in 1914, only the six soldiers who were shot had been brought before the court martial.",
    },
    explanation: {
      fr: "Vingt-quatre hommes, qui s'étaient repliés ensemble, passent devant le conseil de guerre. Six sont condamnés à mort.",
      en: "Twenty-four men, who had fallen back together, came before the court martial. Six were sentenced to death.",
    },
  },
  {
    slug: "mkwawa",
    answer: "true",
    statement: {
      fr: "Le traité de Versailles de 1919 exigeait que l'Allemagne rende un crâne.",
      en: "The 1919 Treaty of Versailles required Germany to hand over a skull.",
    },
    explanation: {
      fr: "L'article 246 vise le crâne du sultan Mkwawa, chef des Hehe, dans le même article qu'un Coran ancien.",
      en: "Article 246 names the skull of Sultan Mkwawa, leader of the Hehe, in the same article as an ancient Koran.",
    },
  },
  {
    slug: "cherbourg-1864",
    answer: "true",
    statement: {
      fr: "En 1864, une bataille de la guerre de Sécession américaine s'est déroulée au large de Cherbourg.",
      en: "In 1864, a battle of the American Civil War was fought off Cherbourg.",
    },
    explanation: {
      fr: "Le 19 juin 1864, le Kearsarge de l'Union coule le croiseur confédéré Alabama devant la Normandie.",
      en: "On 19 June 1864, the Union's Kearsarge sank the Confederate cruiser Alabama off Normandy.",
    },
  },
  {
    slug: "formose",
    answer: "myth",
    statement: {
      fr: "Un tremblement de terre a frappé Rome pendant le procès du pape mort.",
      en: "An earthquake struck Rome during the dead pope's trial.",
    },
    explanation: {
      fr: "Ce séisme est un ajout tardif au récit : nos sources ne l'attestent pas.",
      en: "This earthquake is a later addition to the story: our sources do not attest it.",
    },
  },
  {
    slug: "cherbourg-1864",
    answer: "myth",
    statement: {
      fr: "L'Alabama, le croiseur confédéré coulé devant Cherbourg en 1864, avait été construit aux États-Unis.",
      en: "The Alabama, the Confederate cruiser sunk off Cherbourg in 1864, had been built in the United States.",
    },
    explanation: {
      fr: "Il avait été construit en Angleterre, au chantier Laird de Birkenhead, en 1862.",
      en: "It had been built in England, at the Laird yard in Birkenhead, in 1862.",
    },
  },
  {
    slug: "vingre-1914",
    answer: "true",
    statement: {
      fr: "En 1921, la Cour de cassation a innocenté les six soldats fusillés à Vingré.",
      en: "In 1921, France's Court of Cassation cleared the six soldiers shot at Vingré.",
    },
    explanation: {
      fr: "Le 29 janvier 1921, elle annule le jugement et « décharge leur mémoire ». Six ans trop tard.",
      en: "On 29 January 1921, it quashed the verdict and \"cleared their memory\". Six years too late.",
    },
  },
  {
    slug: "mkwawa",
    answer: "myth",
    statement: {
      fr: "Le crâne rendu aux Hehe en 1954 a été formellement prouvé comme celui de Mkwawa.",
      en: "The skull returned to the Hehe in 1954 was formally proven to be Mkwawa's.",
    },
    explanation: {
      fr: "Il a été reconnu par des mesures et un trou de balle, sans preuve formelle.",
      en: "It was recognised from measurements and a bullet hole, without formal proof.",
    },
  },
  {
    slug: "vingre-1914",
    answer: "myth",
    statement: {
      fr: "Les six fusillés de Vingré, en 1914, avaient déserté vers les lignes ennemies.",
      en: "The six men shot at Vingré in 1914 had deserted to the enemy lines.",
    },
    explanation: {
      fr: "Ils avaient reculé vers une tranchée en arrière, puis regagné leur poste peu après.",
      en: "They had fallen back to a trench in the rear, then returned to their post shortly afterwards.",
    },
  },
  {
    slug: "cherbourg-1864",
    answer: "true",
    statement: {
      fr: "En 1872, un tribunal d'arbitrage réuni à Genève a condamné la Grande-Bretagne à payer 15,5 millions de dollars aux États-Unis.",
      en: "In 1872, an arbitration tribunal sitting in Geneva ordered Britain to pay the United States 15.5 million dollars.",
    },
    explanation: {
      fr: "Washington réclamait réparation pour l'Alabama, construit en Angleterre, et pour d'autres croiseurs confédérés.",
      en: "Washington had demanded compensation for the Alabama, built in England, and for other Confederate cruisers.",
    },
  },
];
