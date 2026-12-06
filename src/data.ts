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

export const jobs = [
  {
    when: 'Jul 2023 – Apr 2026',
    where: 'Oracle — Austin, TX',
    role: 'Systems Integration Engineer',
    points: [
      'Deployed and maintained NMS software interfacing with SCADA and IoT systems across electrical grid infrastructure; clients included First Energy, Dominion and Southern Company.',
      'Patched and validated embedded configuration layers (XML/INC) within Linux-based NMS environments supporting live utility monitoring and control.',
      'Authored Python scripts and Oracle SQL pipelines to automate data validation and configuration patching across multi-client deployments.',
    ],
  },
  {
    when: 'Jan 2022 – May 2023',
    where: 'Texas A&M University',
    role: 'IT Technician',
    points: ['Deployed and maintained system images across 300+ networked devices.', 'Provided Tier 1 hardware and network support for 50+ faculty members.'],
  },
  {
    when: 'Jul – Aug 2019',
    where: 'AbbVie — Waco, TX',
    role: 'Engineering Intern I',
    points: [
      'Validated PLC-controlled HVAC systems against design specifications for regulatory compliance.',
      'Identified faulty freezer units and coordinated replacements, saving $10,000 in product waste.',
    ],
  },
]

export const services = [
  ['Systems integration', 'Deploy and maintain NMS software on Linux, interfacing with SCADA and IoT across utility grid infrastructure.'],
  ['Embedded development', 'Python firmware on embedded hardware: I2C sensor acquisition, real-time data and signal validation in the lab.'],
  ['Product design', 'SolidWorks CAD for mechanical design, from concept models through fabrication-ready drawings.'],
  ['Electrical validation', 'PLC system verification, oscilloscope debugging and compliance testing against design specifications.'],
]

export const skills: [string, string[]][] = [
  ['Languages', ['Python', 'MATLAB', 'C++', 'JavaScript', 'Flutter', 'PostgreSQL']],
  ['Technical', ['SolidWorks (CSWA)', 'LabVIEW', 'NI Multisim', 'I2C / UART / Ethernet', 'Oscilloscope', 'Spectrum analyzer', 'Function generator']],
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
