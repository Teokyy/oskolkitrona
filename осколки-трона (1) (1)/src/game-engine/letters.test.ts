import test from "node:test";
import assert from "node:assert/strict";
import { canMarkLetterRead, canPublishLetter, canViewLetter } from "./letters";
import type { Letter } from "../types";

const letter: Letter = {
  id: "l1", from: "seneschal", fromName: "Сенешаль", to: "marshal", toName: "Маршал",
  text: "Секретное послание", secret: true, read: false, timestamp: 1,
  official: false, published: false,
};

test("private letter is visible only to sender, recipient and master", () => {
  assert.equal(canViewLetter(letter, { faction: "seneschal", isMaster: false }), true);
  assert.equal(canViewLetter(letter, { faction: "marshal", isMaster: false }), true);
  assert.equal(canViewLetter(letter, { faction: "ierarch", isMaster: false }), false);
  assert.equal(canViewLetter(letter, { faction: "master", isMaster: true }), true);
});

test("only recipient can mark a private letter as read and publish it", () => {
  assert.equal(canMarkLetterRead(letter, { faction: "marshal", isMaster: false }), true);
  assert.equal(canMarkLetterRead(letter, { faction: "seneschal", isMaster: false }), false);
  assert.equal(canMarkLetterRead(letter, { faction: "master", isMaster: true }), false);
  assert.equal(canPublishLetter(letter, { faction: "marshal", isMaster: false }), true);
  assert.equal(canPublishLetter(letter, { faction: "seneschal", isMaster: false }), false);
});

test("published and official letters are public and cannot be published again", () => {
  const publicLetter = { ...letter, published: true };
  assert.equal(canViewLetter(publicLetter, { faction: "ierarch", isMaster: false }), true);
  assert.equal(canPublishLetter(publicLetter, { faction: "marshal", isMaster: false }), false);
  const official = { ...letter, official: true };
  assert.equal(canViewLetter(official, { faction: "ierarch", isMaster: false }), true);
  assert.equal(canPublishLetter(official, { faction: "marshal", isMaster: false }), false);
});
