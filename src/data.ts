export const services = [
  {
    title: 'Customer Discovery & Scoping',
    description:
      'Understanding business objectives, pain points, and environments, then translating them into clear technical requirements.',
    tags: ['Discovery', 'Technical Scoping', 'Requirements'],
  },
  {
    title: 'Solution Consulting & Mapping',
    description:
      'Mapping needs to the right cloud, data, and AI solutions — decomposing complex processes into workable architectures.',
    tags: ['Solution Mapping', 'Cloud & Data', 'AI / Analytics'],
  },
  {
    title: 'Technical Presentations & Demos',
    description:
      'Technical and executive-level presentations and demonstrations that support opportunities, proposals, and onboarding.',
    tags: ['Demos', 'Executive Briefings', 'POCs'],
  },
  {
    title: 'Partner & Sales Enablement',
    description:
      'Enablement sessions across technical, sales, and industry topics — getting partners and customers confident and moving.',
    tags: ['Enablement', 'Onboarding', 'Positioning'],
  },
  {
    title: 'Proposal & BOM Support',
    description:
      'AWS and VAST Data BOMs, pricing, and cost estimations for proposals and public-sector opportunities.',
    tags: ['BOM Development', 'Pricing', 'Proposals'],
  },
  {
    title: 'Business & GTM Planning',
    description:
      'Annual business and go-to-market planning — partner strategy, enablement initiatives, and supporting KPIs.',
    tags: ['GTM Strategy', 'Partner Strategy', 'KPIs'],
  },
  {
    title: 'Software Development & Engineering',
    description:
      'Designing and building the solution end to end, across front end, APIs and cloud, from the first ticket to production.',
    tags: ['Full-Stack Engineering', 'APIs & Integration', 'Cloud Delivery'],
  },
] as const;

export type BuildDomain = {
  id: string;
  title: string;
  blurb: string;
  tags: string[];
  /** Real things that live in this domain. No href when the repo is private. */
  built: { label: string; href?: string }[];
  /** The front page on the carousel card: its product name, and whether it is a real build. */
  page: { name: string; real: boolean };
  /** The three beats of the demo that runs on hover, and how long each one holds (ms). */
  steps: [string, string, string];
  times: [number, number, number];
};

/** The range of things I can build. Real work is attached where it exists, and only there. */
export const buildDomains: BuildDomain[] = [
  {
    id: 'games',
    title: 'Games',
    blurb:
      'Browser games and interactive play: game loops, collisions, scoring and the feel that keeps people coming back.',
    tags: ['Game loop', 'Canvas', 'Audio'],
    built: [
      { label: 'Spin the Wheel', href: 'https://jamie-jjt.github.io/spinning-wheel/' },
      { label: 'Chess', href: 'https://jamie-jjt.github.io/chess/' },
    ],
    page: { name: 'Prize Wheel', real: true },
    steps: ['Spin', 'Slow down', 'Win'],
    times: [1500, 1700, 2600],
  },
  {
    id: 'architecture',
    title: 'Architecture',
    blurb:
      'Systems drawn before they are built: services, queues and data stores that fit the load and the budget.',
    tags: ['Cloud', 'Integration', 'Cost'],
    built: [{ label: 'AWS Pricing Engine', href: 'https://github.com/jamie-jjt/aws-pricing-engine' }],
    page: { name: 'Pricing Engine', real: true },
    steps: ['Route', 'Switch region', 'Save'],
    times: [1700, 1700, 2600],
  },
  {
    id: 'business',
    title: 'Business apps',
    blurb:
      'Workflow tools and internal apps: request queues, approvals, roles and the operational glue a business runs on.',
    tags: ['Workflows', 'Roles', 'Admin'],
    built: [
      { label: 'Fulfillment platform', href: '#work' },
      { label: 'SAS Battlecards', href: 'https://jamie-jjt.github.io/sas-battlecards/' },
    ],
    page: { name: 'SAS Battle Cards', real: true },
    steps: ['Search', 'Match', 'Prep'],
    times: [1500, 1300, 2800],
  },
  {
    id: 'dashboards',
    title: 'Dashboards',
    blurb: 'Numbers turned into interfaces people act on: KPIs, charts and live data.',
    tags: ['KPIs', 'Charts', 'Real-time'],
    built: [],
    page: { name: 'Pulse', real: false },
    steps: ['Filter', 'Redraw', 'Flag'],
    times: [1100, 1700, 2600],
  },
  {
    id: 'commerce',
    title: 'E-commerce',
    blurb: 'Catalogs, carts and checkout: fast, clear shopping from browse to buy.',
    tags: ['Catalog', 'Cart', 'Checkout'],
    built: [{ label: 'Hearth' }],
    page: { name: 'Hearth', real: true },
    steps: ['Add', 'Bag', 'Paid'],
    times: [1300, 1600, 2600],
  },
  {
    id: 'learning',
    title: 'Learning',
    blurb:
      'Platforms that teach: lessons, in-browser code runners and progress people can see.',
    tags: ['Lessons', 'Code runners', 'Progress'],
    built: [{ label: 'DevPath' }],
    page: { name: 'DevPath', real: true },
    steps: ['Write', 'Run', 'Pass'],
    times: [1500, 1300, 2600],
  },
  {
    id: 'devtools',
    title: 'Dev tools',
    blurb: 'Tools that remove tedious engineering work: scan, convert, validate and ship.',
    tags: ['Automation', 'Conversion', 'Validation'],
    built: [
      { label: 'Graviton Converter', href: 'https://github.com/jamie-jjt/graviton-converter' },
      { label: 'Kiro agents', href: 'https://github.com/jamie-jjt/kiro-agents' },
    ],
    page: { name: 'Graviton Converter', real: true },
    steps: ['Scan', 'Rewrite', 'Validate'],
    times: [1400, 1600, 2600],
  },
  {
    id: 'data',
    title: 'Data & AI',
    blurb: 'Raw data into answers: pipelines, models and clear outputs a team can use.',
    tags: ['Pipelines', 'Analytics', 'AI'],
    built: [],
    page: { name: 'Signal', real: false },
    steps: ['Load', 'Cluster', 'Insight'],
    times: [1100, 1900, 2800],
  },
];

export const experience = [
  {
    role: 'Product Solutions Engineer',
    org: 'VST ECS Phils. Inc.',
    period: 'Jul 2025 — Present',
    highlight: '40+ enablement sessions · 25+ partners · 50+ customers',
    summary:
      'Lead discovery and technical scoping, position SAS Viya, Visual Analytics, Customer 360 and AML/Fraud Analytics, and build AWS & VAST Data BOMs — while also shipping the frontend of a public-sector cloud app.',
    current: true,
  },
  {
    role: 'IT Support & Software QA Intern',
    org: 'TTEC India Customer Solutions',
    period: 'Mar 2025 — May 2025',
    highlight: '50–150 workstations deployed · 6–7 client accounts',
    summary:
      'Deployed and configured workstations, resolved LAN/VLAN/IP issues, and ran software QA on internal tools — UI walkthroughs, test execution, and bug reproduction.',
  },
  {
    role: 'BS in Information Technology',
    org: 'Pamantasan ng Lungsod ng Pasig',
    period: '2021 — 2025',
    highlight: 'Cum Laude',
    summary:
      'Focused on software development and IT solutions, graduating with honors.',
  },
] as const;

export const skillGroups = [
  {
    category: 'Cloud & Data',
    items: [
      'AWS',
      'Amazon EC2',
      'Amazon S3',
      'AWS Lambda',
      'Amazon RDS',
      'PostgreSQL',
      'VAST Data',
      'AWS Pricing & Cost Estimation',
    ],
  },
  {
    category: 'Analytics & AI',
    items: [
      'SAS Viya',
      'SAS Visual Analytics',
      'SAS Customer 360',
      'SAS AML & Fraud Analytics',
      'Amazon Q',
      'Kiro',
      'AI-DLC',
    ],
  },
  {
    category: 'Development & Tools',
    items: [
      'TypeScript',
      'React.js',
      'TanStack Query',
      'PHP',
      'Laravel',
      'REST APIs',
      'GitHub',
      'Jira',
    ],
  },
] as const;

export const certifications = [
  { name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services' },
  { name: 'VASTronaut Sales Associate', issuer: 'VAST Data' },
  { name: 'SAS SQL Essentials', issuer: 'SAS' },
  { name: 'AI Foundations Knowledge', issuer: 'SAS' },
  { name: 'SAS AI and Machine Learning Skills', issuer: 'SAS' },
] as const;

export const training = [
  'AWS Kiro Workshops',
  'AWS AI-DLC',
  'Amazon Q Workshop',
  'AWS Transform Workshop',
] as const;

export const contactLinks = [
  {
    label: 'Email',
    value: 'teusjeremiejudith@gmail.com',
    href: 'mailto:teusjeremiejudith@gmail.com',
    action: 'Send',
  },
  {
    label: 'Phone',
    value: '0991 785 9095',
    href: 'tel:+639917859095',
    action: 'Call',
  },
  {
    label: 'LinkedIn',
    value: 'in/jeremie-judith-teus',
    href: 'https://www.linkedin.com/in/jeremie-judith-teus',
    action: 'Open',
  },
  {
    label: 'Location',
    value: 'Cainta, Rizal, PH',
    href: null,
    action: 'GMT+8',
  },
] as const;
