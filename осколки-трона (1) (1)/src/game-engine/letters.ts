import type { Letter } from "../types";

export interface LetterViewer {
  faction: string;
  isMaster: boolean;
}

/** Private letters are visible only to sender, recipient and master until published. */
export function canViewLetter(letter: Letter, viewer: LetterViewer): boolean {
  if (viewer.isMaster) return true;
  if (letter.published || letter.official) return true;
  return letter.from === viewer.faction || letter.to === viewer.faction;
}

export function canMarkLetterRead(letter: Letter, viewer: LetterViewer): boolean {
  return !viewer.isMaster && !letter.official && !letter.read && letter.to === viewer.faction;
}

export function canPublishLetter(letter: Letter, viewer: LetterViewer): boolean {
  return !viewer.isMaster && !letter.official && !letter.published && letter.to === viewer.faction;
}
