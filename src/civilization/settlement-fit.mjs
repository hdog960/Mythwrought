export class SettlementLayoutRefusal extends Error {
  constructor(reason, sectionKey, pack3Budget) {
    super(reason);
    this.sectionKey = sectionKey;
    if (pack3Budget) this.pack3Budget = pack3Budget;
  }
}

export function describeSettlementLayoutRefusal(error) {
  return { reason: error.message, ...(error.sectionKey && { sectionKey: error.sectionKey }),
    ...(error.pack3Budget && { pack3Budget: error.pack3Budget }) };
}

export function requireFittedConstruction(result) {
  if (result.ok) return;
  if (result.layoutConstraint) throw new SettlementLayoutRefusal(result.reason, result.sectionKey, result.pack3Budget);
  throw Error(result.reason);
}
