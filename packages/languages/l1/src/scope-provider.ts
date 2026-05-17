import { DefaultScopeProvider } from 'langium';

// L1 has no cross-layer references — it is the root of the reference graph.
// The default Langium scope provider handles intra-document resolution.
export class L1ScopeProvider extends DefaultScopeProvider {}
