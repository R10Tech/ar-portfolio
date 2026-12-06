export const projects = [
  {
    when: 'Apr 2024 – Present',
    name: 'Altus',
    hook: 'A fitness app nearly 3,000 people use.',
    role: 'Founder · iOS & Android app',
    text: 'Founded and shipped a consumer fitness app in Flutter with Supabase, reaching nearly 3,000 organic users. Integrated HealthKit for Apple Watch biometrics and OpenFoodFacts for nutrition logging.',
    href: 'https://altus.fit',
    host: 'altus.fit',
    icon: '/assets/altus-icon.png',
    stats: [['~3k', 'Organic users'], ['2', 'Platforms'], ['100%', 'Free core features']],
    stack: ['Flutter', 'Supabase', 'HealthKit', 'OpenFoodFacts'],
  },
  {
    when: 'Apr 2026 – Present',
    name: 'Kinetiq Science',
    hook: 'Computer vision that spots injuries before they happen.',
    role: 'Founder · Athletic injury prevention AI',
    text: 'A real-time computer-vision pipeline for athletic injury prevention: live pose estimation streaming between an iOS app and a self-hosted FastAPI server, using YOLO11, ByteTrack and RTMPose.',
    href: 'https://www.kinetiqscience.fit',
    host: 'kinetiqscience.fit',
    icon: '/assets/kinetiq-app-icon.png',
    stats: [['Live', 'Pose estimation'], ['YOLO11', 'Detection stack'], ['FastAPI', 'Self-hosted API']],
    stack: ['YOLO11', 'ByteTrack', 'RTMPose', 'FastAPI', 'iOS'],
  },
  {
    when: 'Sep 2026 – Present',
    name: 'Shad',
    hook: 'A fishing globe that keeps your spots secret.',
    role: 'Founder · Fishing globe',
    text: 'A fishing product where the globe is the map. Zoom into water, see aggregated catch activity, and keep private spots private. You never leave Earth for a pin on someone else’s dock.',
    href: 'https://shad.fish',
    host: 'shad.fish',
    icon: '/assets/shad-icon.png',
    stats: [['Globe', 'First, then the map'], ['Private', 'Spots stay hidden'], ['Mapbox', 'One continuous world']],
    stack: ['Mapbox', 'Globe rendering', 'Private-by-default data'],
  },
]

export const summary =
  'Customer-facing systems integration engineer with nearly 3 years supporting enterprise utility software in production environments. Experienced in Linux troubleshooting, Python/SQL automation, cloud migration validation, network-connected systems and cross-functional technical support. Independently builds real-time AI and mobile software.'

export const jobs = [
  {
    when: 'Jul 2023 – Apr 2026',
    where: 'Oracle — Austin, TX',
    role: 'Systems Integration Engineer',
    points: [
      'Diagnosed customer-reported failures in production utility NMS/SCADA software, tracing faults through Linux logs, application configuration and deployment dependencies.',
      'Developed Python automation to resolve SCADA timestamp inconsistencies in Oracle SQL data, validating changes against copied records before production updates.',
      'Supported phase-one migration of three island environments to an Oracle Cloud Linux server, checking shared configurations, dependencies, startup and logs.',
      'Collaborated with customer and engineering teams on incident triage, configuration changes, technical documentation and post-patch verification.',
    ],
  },
  {
    when: 'Jan 2022 – May 2023',
    where: 'Texas A&M University — College Station, TX',
    role: 'IT Technician',
    points: [
      'Resolved faculty and staff ServiceNow incidents across Windows and Linux endpoints, diagnosing software, connectivity and device configuration problems.',
      'Supported repeatable Windows device provisioning through network imaging, PowerShell-driven scripts and Chocolatey software installation.',
    ],
  },
  {
    when: 'Jul – Aug 2019',
    where: 'AbbVie — Waco, TX',
    role: 'Engineering Intern I',
    points: [
      'Verified voltage and current on PLC-controlled industrial equipment using digital multimeters, documenting electrical validation findings.',
      'Supported industrial freezer commissioning and decommissioning through equipment checks and technical documentation.',
    ],
  },
]

export const projectDetails = [
  {
    name: 'Altus',
    sub: 'Fitness & nutrition platform',
    when: 'Apr 2024 – Present',
    stack: ['Flutter', 'Supabase', 'PostgreSQL', 'Docker'],
    points: [
      'Built and released a cross-platform application serving 3,000+ users, owning integrations, application updates and user-facing reliability.',
      'Integrated external HealthKit and nutrition APIs with Supabase/PostgreSQL, handling authenticated data flows across mobile and backend services.',
      'Validated database schema changes, authentication and row-level access controls locally with Docker and Supabase CLI before production updates.',
    ],
  },
  {
    name: 'Kinetiq Science',
    sub: 'Real-time AI platform',
    when: 'Apr 2026 – Present',
    stack: ['Python', 'FastAPI', 'Supabase', 'iOS'],
    points: [
      'Engineered a real-time iOS-to-FastAPI computer vision pipeline with Claude Code, sending on-device RTMPose skeletal data through Cloudflare Tunnel.',
      'Investigated streaming data throughput and backend processing while developing baseline deviation analysis to flag potential pitching injury risks.',
    ],
  },
]

export const skills: [string, string[]][] = [
  ['Languages', ['Python', 'SQL', 'JavaScript / TypeScript', 'Dart', 'Swift', 'C++']],
  ['Systems & APIs', ['Linux', 'SSH', 'FastAPI', 'REST APIs', 'PostgreSQL', 'Oracle SQL', 'Supabase']],
  ['Networking & automation', ['TCP/IP fundamentals', 'Cloudflare Tunnel', 'Streaming data', 'Python', 'PowerShell']],
  ['AI-assisted development', ['Claude Code', 'Cursor']],
  ['Cloud & tools', ['Docker', 'Git', 'Oracle Cloud', 'AWS EC2 / S3', 'Windows', 'ServiceNow', 'Chocolatey']],
  ['Also', ['Flutter', 'React', 'Next.js', 'RTMPose', 'PyTorch']],
]

export const education = [
  { school: 'Texas A&M University', where: 'College Station, TX', what: 'B.S. Electronic Systems Engineering Technology · Minor in Cybersecurity', when: 'Aug 2020 – May 2023' },
  { school: 'McLennan Community College', where: 'Waco, TX', what: 'A.S. Electrical Engineering', when: 'Aug 2018 – May 2020' },
]

export const links = {
  email: 'andreiroman09@gmail.com',
  linkedin: 'https://www.linkedin.com/in/andrei-roman-138822188/',
  products: [
    ['altus.fit', 'https://altus.fit'],
    ['kinetiqscience.fit', 'https://www.kinetiqscience.fit'],
    ['shad.fish', 'https://shad.fish'],
  ],
}
