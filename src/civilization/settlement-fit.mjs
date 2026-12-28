export class SettlementLayoutRefusal extends Error {
  constructor(reason, sectionKey, pack3Budget) {
    super(reason);
    this.sectionKey = sectionKey;
    if (pack3Budget) this.pack3Budget = pack3Budget;
  }
}

export function describeSettlementLayoutRefusal(error) {
  return { reason: error.message, ...(error.sectionKey && { sectionKey: error.sectionKey }),
    ...(error.pack3Budget && { pack3Budget: error.pack3Budget }), ...(error.indexBudget && { indexBudget: error.indexBudget }), ...(error.renderBudget && { renderBudget: error.renderBudget }), ...(error.causeStack && { causeStack: error.causeStack }) };
}

export function requireFittedConstruction(result) {
  if (result.ok) return;
  if (result.layoutConstraint) throw new SettlementLayoutRefusal(result.reason, result.sectionKey, result.pack3Budget);
  throw Error(result.reason);
}

/** Name, on each construction row, the native block this same transaction verified and removed from that cell. */
export const withVerifiedClearance = (rows, cleared) => cleared?.size ? rows.map(row => cleared.has(row.at.join(',')) ?
  { ...row, cleared: cleared.get(row.at.join(',')) } : row) : rows;
