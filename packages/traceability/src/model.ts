export interface TraceabilityRegister {
  version:   '1';
  updatedAt: string;
  entries:   TraceEntry[];
}

export interface TraceEntry {
  testId:          string;
  requirementId:   string;
  scenarioTitle:   string;
  scenarioTags:    string[];
  boundedContext:  string;
  renderer:        string;
  generatedFile:   string;
  generatedAt:     string;
  rendererVersion: string;
  testType:        TestType;
  lossyFields:     string[];
  invariantRefs:   string[];
  portRef:         string | null;
  endpointRef:     string | null;
  result:          TestResult | null;
}

export type TestType =
  | 'acceptance-e2e'
  | 'acceptance-bdd'
  | 'property-based'
  | 'contract-pact'
  | 'unit'
  | 'state-machine';

export interface TestResult {
  status:   'passing' | 'failing' | 'skipped' | 'unknown';
  runAt:    string;
  duration: number;
  errorMsg: string | null;
  runId:    string;
}

export interface CoverageMatrix {
  requirements: RequirementCoverage[];
  summary: {
    total:   number;
    covered: number;
    passing: number;
    failing: number;
  };
}

export interface RequirementCoverage {
  requirementId: string;
  tests:         { testId: string; type: TestType; status: string }[];
  covered:       boolean;
  allPassing:    boolean;
}
