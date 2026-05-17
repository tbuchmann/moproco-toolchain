import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type {
  L2AstType, L2Document, ScenarioDecl, OutcomesDecl, TimingOutcome, QualityAttributeDecl,
} from './generated/ast.js';

export class L2Validator {

  // [L2-VAL-01] Requirement IDs unique
  checkUniqueRequirementIds(doc: L2Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const req of doc.requirements) {
      if (seen.has(req.id)) {
        accept('error', `Duplicate requirement ID: ${req.id}`, {
          node: req, property: 'id', code: 'L2-VAL-01',
        });
      }
      seen.add(req.id);
    }
  }

  // [L2-VAL-04] Quality refs resolve to quality_attribute IDs in the same document
  checkQualityRefs(doc: L2Document, accept: ValidationAcceptor): void {
    const qaIds = new Set(doc.qualityAttributes.map(qa => qa.id));
    for (const req of doc.requirements) {
      for (const ref of req.quality) {
        if (!qaIds.has(ref)) {
          accept('error', `Unknown quality_attribute reference: ${ref}`, {
            node: req, code: 'L2-VAL-04',
          });
        }
      }
    }
  }

  // [L2-VAL-05] Scenario must have context + action + outcomes (enforced by grammar)
  checkScenarioStructure(scenario: ScenarioDecl, accept: ValidationAcceptor): void {
    if (!scenario.context) {
      accept('error', 'Scenario requires a context block', { node: scenario, code: 'L2-VAL-05' });
    }
    if (!scenario.action) {
      accept('error', 'Scenario requires an action block', { node: scenario, code: 'L2-VAL-05' });
    }
    if (!scenario.outcomes) {
      accept('error', 'Scenario requires an outcomes block', { node: scenario, code: 'L2-VAL-05' });
    }
  }

  // [L2-VAL-06] Outcomes must have at least one clause
  checkOutcomesNotEmpty(outcomes: OutcomesDecl, accept: ValidationAcceptor): void {
    const hasContent = outcomes.state || outcomes.timing || outcomes.error || outcomes.sideEffects;
    if (!hasContent) {
      accept('error', 'outcomes block must contain at least one clause', {
        node: outcomes, code: 'L2-VAL-06',
      });
    }
  }

  // [L2-VAL-09] timing.within > 0
  checkTimingPositive(timing: TimingOutcome, accept: ValidationAcceptor): void {
    const value = parseDuration(timing.within);
    if (value !== null && value <= 0) {
      accept('error', 'timing.within must be > 0', {
        node: timing, property: 'within', code: 'L2-VAL-09',
      });
    }
  }

  // [L2-VAL-10] measurable quality attributes must have a threshold
  checkMeasurableHasThreshold(qa: QualityAttributeDecl, accept: ValidationAcceptor): void {
    if (qa.measurable && !qa.threshold) {
      accept('error', 'quality_attribute with measurable: true must specify a threshold', {
        node: qa, code: 'L2-VAL-10',
      });
    }
  }
}

function parseDuration(raw: string): number | null {
  const m = /^(\d+)(ms|s|m|h)$/.exec(raw);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const multipliers: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000 };
  return n * (multipliers[m[2]] ?? 1);
}

export const L2ValidationChecks: ValidationChecks<L2AstType> = {
  L2Document:          [
    (n, a) => new L2Validator().checkUniqueRequirementIds(n, a),
    (n, a) => new L2Validator().checkQualityRefs(n, a),
  ],
  ScenarioDecl:        [(n, a) => new L2Validator().checkScenarioStructure(n, a)],
  OutcomesDecl:        [(n, a) => new L2Validator().checkOutcomesNotEmpty(n, a)],
  TimingOutcome:       [(n, a) => new L2Validator().checkTimingPositive(n, a)],
  QualityAttributeDecl:[(n, a) => new L2Validator().checkMeasurableHasThreshold(n, a)],
};
