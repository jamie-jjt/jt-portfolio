/**
 * Content for the tool rack's focus panel, keyed by the tool names in
 * `skillGroups` (data.ts). Each tool gets a one-line definition, where it shows
 * up in my work, and the live visual drawn by RackVisual.tsx.
 */

export type RackVisualSpec =
  | { kind: 'flow'; nodes: string[]; loop?: boolean }
  | { kind: 'storage'; label: string; tiers: string[] }
  | { kind: 'compute'; label: string; cells: number }
  | { kind: 'chart'; mode: 'bars' | 'line' | 'scatter'; label: string; values?: number[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'agent'; prompt: string; steps: string[] };

export type RackToolInfo = { what: string; use: string; visual: RackVisualSpec };

export const rackTools: Record<string, RackToolInfo> = {
  /* ---- Cloud & Data ---- */
  AWS: {
    what: 'Amazon’s cloud platform: compute, storage, databases, networking and managed services, billed by use.',
    use: 'The base of most architectures I scope and price, and the cloud behind the public-sector app I build for. AWS Certified Cloud Practitioner.',
    visual: { kind: 'flow', nodes: ['Users', 'Edge', 'App', 'Data'] },
  },
  'Amazon EC2': {
    what: 'Virtual servers you size, start and stop on demand.',
    use: 'Sizing instance types for BOMs, and checking where Graviton (Arm) instances cut cost, the idea behind my Graviton Converter.',
    visual: { kind: 'compute', label: 'instances / auto scaling', cells: 30 },
  },
  'Amazon S3': {
    what: 'Object storage for files of any size, with tiers for hot and archived data.',
    use: 'Storage lines in BOMs and cost estimates, and where uploaded files land in the apps I build.',
    visual: { kind: 'storage', label: 'bucket / objects', tiers: ['Standard', 'Infrequent', 'Glacier'] },
  },
  'AWS Lambda': {
    what: 'Functions that run when an event arrives and bill per request, with no server to manage.',
    use: 'Proposed for event-driven steps in the architectures I scope, where work arrives in bursts.',
    visual: { kind: 'flow', nodes: ['Event', 'λ fn', 'Output'] },
  },
  'Amazon RDS': {
    what: 'Managed relational databases. AWS runs the backups, patching and failover.',
    use: 'The database tier in the solutions I scope and price.',
    visual: { kind: 'storage', label: 'primary / standby', tiers: ['Primary', 'Standby', 'Snapshots'] },
  },
  PostgreSQL: {
    what: 'An open-source relational database with strong SQL and JSON support.',
    use: 'Writing and modelling SQL in my projects, and one of the engines I price under RDS.',
    visual: {
      kind: 'code',
      lines: ['SELECT region, SUM(cost)', '  FROM usage', ' WHERE month = $1', ' GROUP BY region;'],
    },
  },
  'VAST Data': {
    what: 'A data platform that puts file, object and database storage on one all-flash system, built for AI-scale data.',
    use: 'Building VAST Data BOMs and positioning it with partners. VASTronaut Sales Associate.',
    visual: { kind: 'storage', label: 'one namespace', tiers: ['File', 'Object', 'Table'] },
  },
  'AWS Pricing & Cost Estimation': {
    what: 'Turning an architecture into a monthly bill: services, sizes, usage and discounts.',
    use: 'BOMs and cost estimates for proposals and public-sector bids, plus the AWS Pricing Engine I wrote to speed that up.',
    visual: { kind: 'chart', mode: 'bars', label: 'monthly estimate', values: [0.42, 0.7, 0.3, 0.88, 0.55, 0.64] },
  },

  /* ---- Analytics & AI ---- */
  'SAS Viya': {
    what: 'SAS’s cloud-native platform for analytics, machine learning and AI.',
    use: 'Positioning it with customers through discovery sessions and demos at VST ECS.',
    visual: { kind: 'flow', nodes: ['Data', 'Prepare', 'Model', 'Deploy'] },
  },
  'SAS Visual Analytics': {
    what: 'SAS’s tool for interactive reports and dashboards over large data.',
    use: 'Building demo dashboards and walking customers and partners through them.',
    visual: { kind: 'chart', mode: 'line', label: 'report / trend' },
  },
  'SAS Customer 360': {
    what: 'SAS’s tool for one view of each customer, built from data across every channel.',
    use: 'Positioning it for customer-data and marketing use cases in discovery and demos.',
    visual: { kind: 'flow', nodes: ['Web', 'Store', 'CRM', '360°'] },
  },
  'SAS AML & Fraud Analytics': {
    what: 'SAS’s tools for spotting money laundering and fraud with rules, models and case management.',
    use: 'Positioning them for banking and public-sector opportunities.',
    visual: { kind: 'chart', mode: 'scatter', label: 'transactions / flagged' },
  },
  'Amazon Q': {
    what: 'AWS’s generative AI assistant for writing code and answering questions about AWS and your data.',
    use: 'Everyday help with code and AWS questions. Completed the Amazon Q Workshop.',
    visual: { kind: 'agent', prompt: 'Which instance fits this load?', steps: ['Read workload', 'Compare types', 'Suggest m7g'] },
  },
  Kiro: {
    what: 'An agentic IDE that works from specs, steering files and hooks.',
    use: 'My main editor. I build custom Kiro agents, and this portfolio was built in it.',
    visual: { kind: 'agent', prompt: 'Build the tool rack', steps: ['Read the spec', 'Write the code', 'Verify in browser'] },
  },
  'AI-DLC': {
    what: 'AWS’s AI-Driven Development Lifecycle: AI plans and builds in short loops, and a person approves each step.',
    use: 'How I run AI-assisted builds: plan, approve, build, review. Trained through AWS AI-DLC.',
    visual: { kind: 'flow', nodes: ['Intent', 'Plan', 'Build', 'Review'], loop: true },
  },

  /* ---- Development & Tools ---- */
  TypeScript: {
    what: 'JavaScript with static types, checked before the code runs.',
    use: 'The language of my front ends, including the fulfillment platform and this site.',
    visual: {
      kind: 'code',
      lines: ['type Quote = {', '  total: number;', '  currency: "PHP" | "USD";', '};'],
    },
  },
  'React.js': {
    what: 'A library for building interfaces out of components and state.',
    use: 'Interfaces for the fulfillment platform and the public-sector cloud app, with reusable, accessible UI.',
    visual: {
      kind: 'code',
      lines: ['function Rack({ tools }) {', '  const [open, setOpen] =', '    useState(null);', '  return <Scene … />;'],
    },
  },
  'TanStack Query': {
    what: 'A server-state library for React that handles fetching, caching and refetching.',
    use: 'Keeping React screens in sync with the Laravel API without hand-written loading logic.',
    visual: { kind: 'flow', nodes: ['UI', 'Cache', 'API'] },
  },
  PHP: {
    what: 'The server-side language behind much of the web.',
    use: 'Back-end logic in my Laravel apps.',
    visual: {
      kind: 'code',
      lines: ['$total = $items', '  ->sum(fn ($i) =>', '    $i->qty * $i->rate);', 'return $total;'],
    },
  },
  Laravel: {
    what: 'A PHP framework with routing, an ORM, queues and auth built in.',
    use: 'The API behind the fulfillment platform: request workflows, pricing logic and file parsing.',
    visual: {
      kind: 'code',
      lines: ["Route::post('/requests',", '  [RequestController::class,', "   'store'])", "  ->middleware('auth');"],
    },
  },
  'REST APIs': {
    what: 'HTTP interfaces where each URL is a resource and the verbs act on it.',
    use: 'Designing and consuming the endpoints between my front ends and back ends.',
    visual: { kind: 'flow', nodes: ['Client', '/api', 'Server', 'DB'] },
  },
  GitHub: {
    what: 'Hosting for Git repositories, pull requests and CI.',
    use: 'Version control and reviews for every project. My public work lives there.',
    visual: { kind: 'flow', nodes: ['branch', 'commit', 'PR', 'main'] },
  },
  Jira: {
    what: 'Atlassian’s tool for tracking tickets, sprints and boards.',
    use: 'Following work from the first ticket to production.',
    visual: { kind: 'flow', nodes: ['To do', 'Doing', 'Review', 'Done'] },
  },
};
