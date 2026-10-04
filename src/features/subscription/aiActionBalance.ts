// 25 mirrors functions/src/index.ts's INITIAL_AI_ACTION_BALANCE. Client code
// can't import across the functions/ build boundary, so keep both in sync by hand.
export function displayAiActionBalance(aiActionBalance: number | null): number {
  return aiActionBalance ?? 25;
}
