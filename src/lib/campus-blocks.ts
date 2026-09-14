/**
 * VERIFIED CAMPUS BLOCK DATA — VIT Vellore
 *
 * Every field here is sourced from an official vit.ac.in infrastructure page,
 * cited per block in `source`. Nothing in this file is written from model
 * memory. The previous AI-written version got PRP, SJT and TT materially
 * wrong (see TASKS.md), which is why the rule now is: cite it or leave it out.
 *
 * `verified: true` means "sourced from the cited official page" — NOT that a
 * student has confirmed it still matches reality. Timings, room allocations
 * and departments move around every year; crowdsourced tips remain the
 * authority on day-to-day truth.
 */

export type FloorDetail = {
  floor: string;
  items: string[];
};

export type CampusBlock = {
  id: string;
  /** Common name students actually use. */
  name: string;
  shortName: string;
  /** Formal name on the official page, if different. */
  officialName?: string;
  floors?: string;
  builtUpArea?: string;
  inaugurated?: string;
  /** Where it sits, per the official page — not guessed. */
  location?: string;
  /** Schools/centres housed here, as listed officially. */
  schools?: string[];
  /** Notable specifics worth surfacing to a fresher. */
  highlights?: string[];
  /** Per-floor breakdown where the official page publishes one. */
  byFloor?: FloorDetail[];
  /** Sub-blocks, e.g. PRP splits into Block-1 and Block-2. */
  subBlocks?: string[];
  source: string;
  verified: boolean;
};

export const CAMPUS_BLOCKS: CampusBlock[] = [
  {
    id: "prp",
    name: "PRP Block (Pearl Research Park)",
    shortName: "PRP",
    officialName: "Pearl Research Park",
    floors: "G+7",
    builtUpArea: "10.53 lakh sq ft",
    inaugurated: "1 February 2023",
    location: "Between the SJT Building and Gandhi Block",
    subBlocks: ["PRP Block-1", "PRP Block-2"],
    schools: [
      "SCOPE — School of Computer Science and Engineering",
      "SAS — School of Advanced Sciences",
      "SENSE — School of Electronics Engineering",
      "SBST — School of Bio Sciences and Technology",
      "CNBT — Centre for Nanobiotechnology",
      "VAIAL — VIT School of Agricultural Innovations and Advanced Learning",
      "SELECT — School of Electrical Engineering",
      "CEE — Clean Environment Engineering",
      "PAT-CDC — Placement and Career Development",
    ],
    highlights: [
      "60+ classrooms, making it one of the largest teaching blocks on campus.",
      "The newest major academic building — opened February 2023.",
      "Splits into PRP Block-1 and PRP Block-2, so a room number alone is ambiguous; check which block.",
    ],
    byFloor: [
      {
        floor: "SCOPE labs",
        items: [
          "Full Stack Development lab",
          "Data Science lab",
          "Big Data Analytics lab",
          "Blockchain Technology lab",
        ],
      },
      {
        floor: "SAS labs",
        items: ["Chemistry labs (B.Tech and M.Sc)", "Physics labs (B.Tech and M.Sc)"],
      },
      {
        floor: "SENSE labs",
        items: [
          "Medical Image Processing",
          "Bio Signal Processing",
          "Biomedical Instrumentation",
        ],
      },
      {
        floor: "SBST labs",
        items: ["Cell Culture", "Microbiology", "Structural Biology"],
      },
      {
        floor: "Other centres",
        items: [
          "CNBT — Nano Sensor and Nano Biotech labs",
          "SELECT — Smart Building / Smart Factory lab",
          "VAIAL — agriculture engineering and food technology labs",
          "PAT-CDC — online education and examination halls",
        ],
      },
    ],
    source: "https://vit.ac.in/about/infrastructure/prp-block",
    verified: true,
  },
  {
    id: "sjt",
    name: "Silver Jubilee Tower (SJT)",
    shortName: "SJT",
    floors: "8 main floors, plus an annexe and a power house / chiller plant level",
    inaugurated:
      "29 September 2009, by Shri G.K Vasan, then Minister for Shipping",
    location: "At one end of campus, adjacent to the girls' hostels",
    schools: [
      "SITE — School of Information Technology and Engineering",
      "SCOPE — School of Computer Science and Engineering",
      "SENSE — School of Electronics Engineering",
      "SAS — School of Advanced Sciences",
      "VIT Business School",
      "COE — Controller of Examinations office",
      "PAT — Placement and Training office",
      "SDC — Student Development Centre",
    ],
    highlights: [
      "This — not TT — is where SCOPE and SITE sit, so most CS/IT classes land here.",
      "Arasan canteen and dining halls are in the building.",
      "Homi Bhabha and Sarojini Naidu galleries are the largest spaces, ~3,554 sq ft each.",
      "Roughly 40+ classrooms.",
      "The Controller of Examinations office is here — relevant when you need anything exam-related.",
    ],
    source: "https://vit.ac.in/about/infrastructure/silver-jubilee-tower",
    verified: true,
  },
  {
    id: "tt",
    name: "Technology Tower (TT)",
    shortName: "TT",
    floors: "7 floors",
    inaugurated:
      "Inaugurated by Justice Doraiswamy Raju of the Supreme Court of India (date not published)",
    location: "Middle of campus, next to the Food Court and girls' hostel",
    schools: [
      "SELECT — School of Electrical Engineering",
      "SENSE — School of Electronics Engineering",
      "SAS — School of Advanced Sciences",
      "SSL — School of Social Sciences and Languages",
      "TBI — Technology Business Incubator",
      "CNR — Centre for Nanotechnology Research",
      "CBST — Centre for Biomaterials Science and Technology",
      "TIFAC-CORE",
      "Academic Staff College",
    ],
    highlights: [
      "Two auditoriums: Dr. B.R. Ambedkar (capacity 198) and Kamaraj (capacity 128), both 2,447 sq ft.",
      "Roughly 40+ classrooms across floors 1–7.",
      "Common mix-up: TT is electrical/electronics-leaning. CS/IT is mostly SJT.",
    ],
    source: "https://vit.ac.in/about/infrastructure/technology-tower",
    verified: true,
  },
  {
    id: "mb",
    name: "Main Building (MB)",
    shortName: "MB",
    officialName: "Dr. M.G.R Block",
    floors: "5 levels — basement, ground, first, second, third",
    location: "Main campus",
    schools: [
      "Chancellor's Office",
      "Vice-President's Office",
      "Registrar's Office",
      "Admissions Office (UG and PG)",
      "Finance Office",
      "Director of Student Welfare",
      "International Relations Office",
      "HR and Purchase",
      "Academic Research Office",
      "Alumni Office",
    ],
    highlights: [
      "This is the administrative building — almost every piece of paperwork routes through here.",
      "Dr. M Chenna Reddy Auditorium: capacity 469, 4,885 sq ft.",
      "Rajaji Hall: capacity 120, 1,283 sq ft.",
      "The Dr. MGR statue was unveiled by former President R. Venkataraman on 7 September 1998.",
    ],
    source: "https://vit.ac.in/about/infrastructure/main-building",
    verified: true,
  },
  {
    id: "cdmm",
    name: "CDMM Building",
    shortName: "CDMM",
    officialName: "Centre for Disaster Mitigation and Management",
    floors: "5 floors",
    inaugurated: "January 2006",
    highlights: [
      "The first centre set up in India for disaster mitigation and management after the National Disaster Management Act (December 2005).",
      "Heavy instrumentation block — if you have an analytical lab session, it is probably here.",
    ],
    byFloor: [
      {
        floor: "Ground floor",
        items: [
          "High Resolution Mass Spectrometry lab",
          "VSM lab",
          "Single Crystal XRD lab",
          "High Performance Thin Layer facility",
          "Powder X-Ray Diffractometer facility",
          "Electron Microscopy lab",
          "Centre of Excellence for Autonomous Vehicles Research",
          "EMC Wireless Test Chamber",
        ],
      },
      {
        floor: "First floor",
        items: [
          "IPR Cell office",
          "SCE classrooms",
          "Company Shine software training centre (UHET)",
        ],
      },
      {
        floor: "Second floor",
        items: [
          "CDMM PhD scholars' workspace",
          "Director's cabin and conference room",
          "Faculty cabins",
          "GIS lab",
          "CDMM office",
        ],
      },
      {
        floor: "Third floor",
        items: [
          "CBCMT director's cabin",
          "Smart classrooms (CIVIL, SMEC)",
          "Drug Discovery unit",
          "Heat Transfer lab",
          "Biomaterials processing lab",
        ],
      },
    ],
    source: "https://vit.ac.in/about/infrastructure/cdmm-building",
    verified: true,
  },
];

export function getBlock(id: string): CampusBlock | undefined {
  return CAMPUS_BLOCKS.find((b) => b.id === id);
}

/**
 * Links an OSM building name to a verified block record, so clicking a
 * footprint on the map can show the official detail where we have it.
 */
const OSM_NAME_TO_BLOCK: Record<string, string> = {
  "silver jubilee tower": "sjt",
  "main building": "mb",
  "cdmm building": "cdmm",
  "technology tower": "tt",
  "tt annexe": "tt",
  "prp block": "prp",
  "pearl research park": "prp",
};

export function blockForOsmName(name: string | null | undefined) {
  if (!name) return undefined;
  const id = OSM_NAME_TO_BLOCK[name.trim().toLowerCase()];
  return id ? getBlock(id) : undefined;
}
