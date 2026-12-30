import type { SecretAction } from "../types";

export type SecretActionStatus = "pending" | "approved" | "rejected";

export function getSecretActionStatus(action: SecretAction): SecretActionStatus {
  return action.status ?? (action.masterRead ? "approved" : "pending");
}

export function reviewSecretAction(
  actions: SecretAction[],
  id: string,
  decision: Exclude<SecretActionStatus, "pending">,
  note = "",
  reviewedAt = Date.now(),
): SecretAction[] {
  const target = actions.find((action) => action.id === id);
  if (!target) throw new Error("Secret action not found");
  if (getSecretActionStatus(target) !== "pending") {
    throw new Error("Secret action has already been reviewed");
  }
  return actions.map((action) => action.id === id
    ? {
        ...action,
        status: decision,
        masterRead: true,
        reviewNote: note.trim() || undefined,
        reviewedAt,
      }
    : action
  );
}
