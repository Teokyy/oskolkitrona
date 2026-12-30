import test from "node:test";
import assert from "node:assert/strict";
import { getSecretActionStatus, reviewSecretAction } from "./secret-actions";
import type { SecretAction } from "../types";

const action: SecretAction = {
  id: "sa1", faction: "shadow", playerName: "Игрок", type: "recon",
  typeName: "Разведка", target: "Порт", details: "Узнать численность", timestamp: 100,
  masterRead: false,
};

test("new actions are pending and can be approved", () => {
  assert.equal(getSecretActionStatus(action), "pending");
  const result = reviewSecretAction([action], "sa1", "approved", "Разрешено", 200);
  assert.equal(getSecretActionStatus(result[0]), "approved");
  assert.equal(result[0].masterRead, true);
  assert.equal(result[0].reviewNote, "Разрешено");
  assert.equal(result[0].reviewedAt, 200);
});

test("master can reject an action and the decision is retained", () => {
  const result = reviewSecretAction([action], "sa1", "rejected", "Недостаточно оснований", 300);
  assert.equal(getSecretActionStatus(result[0]), "rejected");
  assert.equal(result[0].reviewNote, "Недостаточно оснований");
});

test("unknown and already reviewed actions cannot be reviewed", () => {
  assert.throws(() => reviewSecretAction([], "missing", "approved"));
  const approved = reviewSecretAction([action], "sa1", "approved");
  assert.throws(() => reviewSecretAction(approved, "sa1", "rejected"));
});

test("legacy masterRead actions remain compatible", () => {
  assert.equal(getSecretActionStatus({ ...action, masterRead: true }), "approved");
});
