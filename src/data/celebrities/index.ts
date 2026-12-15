import { Celebrity } from "@/types/auction";
import { HEROES } from "./heroes";
import { HEROINES } from "./heroines";
import { DIRECTORS } from "./directors";
import { MUSIC_DIRECTORS } from "./music-directors";
import { SUPPORTING_ACTORS } from "./supporting-actors";
import { VILLAINS } from "./villains";
import { COMEDIANS } from "./comedians";
import { CINEMATOGRAPHERS } from "./cinematographers";
import { PRODUCERS } from "./producers";
import { EDITORS } from "./editors";

export const ALL_CELEBRITIES: Celebrity[] = [
  ...HEROES,
  ...HEROINES,
  ...DIRECTORS,
  ...MUSIC_DIRECTORS,
  ...SUPPORTING_ACTORS,
  ...VILLAINS,
  ...COMEDIANS,
  ...CINEMATOGRAPHERS,
  ...PRODUCERS,
  ...EDITORS,
];

export const CELEBRITY_BY_ID: Record<string, Celebrity> = Object.fromEntries(
  ALL_CELEBRITIES.map((c) => [c.id, c])
);
