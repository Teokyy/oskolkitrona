import type { PlayerState, Proposal } from "../types";

export type VoteOutcome = "ПРИНЯТ" | "ОТКЛОНЁН" | "ОТЛОЖЕН (ничья)";

export function createProposal(
  proposals: Proposal[],
  input: { id: string; title: string; desc: string },
): Proposal[] {
  const title = input.title.trim();
  if (!title) throw new Error("Proposal title is required");
  if (proposals.some((proposal) => proposal.id === input.id)) {
    throw new Error("Proposal id must be unique");
  }
  return [...proposals, { id: input.id, title, desc: input.desc.trim(), votes: {}, closed: false }];
}

export function castProposalVote(
  proposals: Proposal[],
  players: Record<string, PlayerState>,
  faction: string,
  proposalId: string,
  inFavor: boolean,
): { proposals: Proposal[]; players: Record<string, PlayerState> } {
  const player = players[faction];
  if (!player) throw new Error("Player is not part of this council");
  const proposal = proposals.find((item) => item.id === proposalId);
  if (!proposal) throw new Error("Proposal not found");
  if (proposal.closed) throw new Error("Voting is closed");
  if (player.votedProposals?.includes(proposalId)) throw new Error("Player has already voted");

  return {
    proposals: proposals.map((item) =>
      item.id === proposalId ? { ...item, votes: { ...(item.votes ?? {}), [faction]: inFavor } } : item,
    ),
    players: {
      ...players,
      [faction]: { ...player, votedProposals: [...(player.votedProposals ?? []), proposalId] },
    },
  };
}

export function closeProposal(
  proposals: Proposal[],
  proposalId: string,
): { proposals: Proposal[]; outcome: VoteOutcome; forCount: number; againstCount: number } {
  const proposal = proposals.find((item) => item.id === proposalId);
  if (!proposal) throw new Error("Proposal not found");
  if (proposal.closed) throw new Error("Proposal is already closed");
  const votes = Object.values(proposal.votes ?? {});
  const forCount = votes.filter(Boolean).length;
  const againstCount = votes.length - forCount;
  const outcome: VoteOutcome =
    forCount > againstCount ? "ПРИНЯТ" : forCount < againstCount ? "ОТКЛОНЁН" : "ОТЛОЖЕН (ничья)";
  return {
    proposals: proposals.map((item) => item.id === proposalId ? { ...item, closed: true } : item),
    outcome,
    forCount,
    againstCount,
  };
}
