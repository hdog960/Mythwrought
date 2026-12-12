export class SettlementLayoutRefusal extends Error {
  constructor(reason, sectionKey) {
    super(reason);
    this.sectionKey = sectionKey;
  }
}

export function requireFittedConstruction(result) {
  if (result.ok) return;
  if (result.layoutConstraint) throw new SettlementLayoutRefusal(result.reason, result.sectionKey);
  throw Error(result.reason);
}
