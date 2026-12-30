import test from "node:test";
import assert from "node:assert/strict";
import { castProposalVote, closeProposal, createProposal } from "./council";
import type { PlayerState, Proposal } from "../types";

const player = (): PlayerState => ({
  name: "Игрок",
  gold: 100,
  influence: 20,
  reputation: 50,
  actionsLeft: 3,
  votedProposals: [],
});
const proposal: Proposal = { id: "p1", title: "Закон", desc: "", votes: {}, closed: false };

test("creates a trimmed proposal without mutating the source array", () => {
  const source: Proposal[] = [];
  const result = createProposal(source, { id: "p1", title: " Закон ", desc: " Текст " });
  assert.equal(result[0].title, "Закон");
  assert.equal(result[0].desc, "Текст");
  assert.equal(source.length, 0);
});

test("rejects empty and duplicate proposal identifiers", () => {
  assert.throws(() => createProposal([], { id: "p1", title: " ", desc: "" }));
  assert.throws(() => createProposal([proposal], { id: "p1", title: "Другой", desc: "" }));
});

test("records one vote per faction and rejects a second vote", () => {
  const players = { seneschal: player() };
  const result = castProposalVote([proposal], players, "seneschal", "p1", true);
  assert.equal(result.proposals[0].votes.seneschal, true);
  assert.deepEqual(result.players.seneschal.votedProposals, ["p1"]);
  assert.throws(() => castProposalVote(result.proposals, result.players, "seneschal", "p1", false));
  assert.deepEqual(players.seneschal.votedProposals, []);
});

test("rejects missing players, proposals and closed voting", () => {
  assert.throws(() => castProposalVote([proposal], {}, "missing", "p1", true));
  assert.throws(() => castProposalVote([], { seneschal: player() }, "seneschal", "p1", true));
  assert.throws(() => castProposalVote([{ ...proposal, closed: true }], { seneschal: player() }, "seneschal", "p1", true));
});

test("closes voting and calculates majority, minority and tie", () => {
  const majority = closeProposal([{ ...proposal, votes: { a: true, b: true, c: false } }], "p1");
  assert.equal(majority.outcome, "ПРИНЯТ");
  assert.equal(majority.forCount, 2);
  assert.equal(majority.proposals[0].closed, true);

  const minority = closeProposal([{ ...proposal, votes: { a: true, b: false, c: false } }], "p1");
  assert.equal(minority.outcome, "ОТКЛОНЁН");

  const tie = closeProposal([{ ...proposal, votes: { a: true, b: false } }], "p1");
  assert.equal(tie.outcome, "ОТЛОЖЕН (ничья)");
});

test("rejects closing an unknown or already closed proposal", () => {
  assert.throws(() => closeProposal([], "missing"));
  assert.throws(() => closeProposal([{ ...proposal, closed: true }], "p1"));
});
