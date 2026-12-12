export class SettlementLayoutRefusal extends Error {}

export function requireFittedConstruction(result) {
  if (result.ok) return;
  if (result.layoutConstraint) throw new SettlementLayoutRefusal(result.reason);
  throw Error(result.reason);
}
