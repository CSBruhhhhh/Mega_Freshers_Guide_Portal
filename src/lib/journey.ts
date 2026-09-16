/**
 * "From VITEEE to day one" — the official joining steps for VIT Vellore.
 *
 * EVERY item here is taken from a document VIT itself published, and carries
 * the source it came from. Do not add items from memory or from a model: an
 * invented document requirement can cost a student a wasted trip. When VIT
 * publishes next year's documents, re-read them and update this file (the
 * year is in `JOURNEY_YEAR` and shown on the page).
 *
 * The guide chat answers ONLY from this file plus approved tips, so this is
 * also the assistant's entire knowledge of the official process.
 *
 * Last checked against the sources below: 16 Sep 2026.
 */

export const JOURNEY_YEAR = "2026–27";

export const SOURCES = {
  counselling: {
    label: "VITEEE 2026 online counselling",
    url: "https://ugresults.vit.ac.in/viteee2026/",
  },
  onboarding: {
    label: "VIT onboarding letter for B.Tech freshers",
    url: "https://vit.ac.in/files/Onboarding_B.Tech_Freshers.pdf",
  },
  hostel: {
    label: "Freshers' hostel admission info, Vellore 2026–27",
    url: "https://vit.ac.in/wp-content/uploads/2026/06/Freshers-Hostel-Admission-Information-Vellore-Campus-2026-27.pdf",
  },
  documents: {
    label: "VIT document submission checklist",
    url: "https://vit.ac.in/document-submission",
  },
} as const;

export type SourceId = keyof typeof SOURCES;

export type JourneyItem = {
  text: string;
  sources: SourceId[];
  link?: { label: string; href: string };
};

export type JourneyStage = {
  id: string;
  title: string;
  when: string;
  accent: string;
  items: JourneyItem[];
};

export const JOURNEY: JourneyStage[] = [
  {
    id: "counselling",
    title: "Counselling",
    when: "Once VITEEE results are out",
    accent: "var(--c-purple)",
    items: [
      {
        text: "Log in to the counselling portal with your VITEEE application number, password and the email you registered with.",
        sources: ["counselling"],
        link: { label: "Counselling portal", href: "https://ugresults.vit.ac.in/viteee2026/" },
      },
      {
        text: "Choose your campus, programme and fee category there. Counselling covers all four campuses: Vellore, Chennai, AP and Bhopal.",
        sources: ["counselling"],
      },
      {
        text: "Use the latest Google Chrome or Mozilla Firefox for the counselling portal.",
        sources: ["counselling"],
      },
      {
        text: "Stuck? Technical issues: btechcounselling@vit.ac.in. General queries: 044 462 77555.",
        sources: ["counselling"],
      },
    ],
  },
  {
    id: "fees-hostel",
    title: "Fees & hostel booking",
    when: "After you take a seat",
    accent: "var(--c-red)",
    items: [
      {
        text: "Pay the tuition fee first. Hostel accommodation can only be booked after that.",
        sources: ["hostel"],
      },
      {
        text: "Hostel booking is online and first-come, first-served: pick your room and mess type in the student login and pay the hostel fee the same day. It includes mess and laundry charges.",
        sources: ["hostel"],
      },
      {
        text: "The hostel admission fee is non-refundable once a room is allotted, even if you never join. Withdraw through the Freshers' Portal or VTOP; hostel fees are refunded as per the Hostel Refund Policy.",
        sources: ["hostel"],
      },
      {
        text: "All UG programmes are residential. Only students living within 65 km of campus can register as day scholars.",
        sources: ["hostel"],
      },
    ],
  },
  {
    id: "portal",
    title: "Freshers' Portal",
    when: "Before you travel",
    accent: "var(--c-blue)",
    items: [
      {
        text: "Log in to the Freshers' Portal and complete your Student Profile.",
        sources: ["onboarding"],
        link: { label: "Freshers' Portal", href: "https://admissions.vit.ac.in/freshersportal/login" },
      },
      {
        text: "Fill in and upload the Anti-Ragging Affidavit in the Freshers' Portal.",
        sources: ["onboarding"],
      },
      {
        text: "Note your VTOP login credentials from the Freshers' Login menu, then log in to VTOP and open your VIT Gmail account.",
        sources: ["onboarding"],
        link: { label: "VTOP", href: "https://vtop.vit.ac.in/" },
      },
      {
        text: "In VTOP's Admissions menu, read the document upload guidelines, then upload all required documents, verify the details and submit.",
        sources: ["onboarding"],
      },
      {
        text: "VIT has a step-by-step video of this whole pre-arrival process.",
        sources: ["onboarding"],
        link: { label: "Watch the walkthrough", href: "https://www.youtube.com/watch?v=1RIBtmFc5Mw" },
      },
    ],
  },
  {
    id: "documents",
    title: "Documents to carry",
    when: "Pack these for reporting day",
    accent: "var(--c-cyan)",
    items: [
      {
        text: "Printout of your Provisional Admission Letter (download it from the Freshers' Portal).",
        sources: ["onboarding"],
      },
      {
        text: "Printout of your Application Form (download it from the Student Application Portal).",
        sources: ["onboarding"],
      },
      {
        text: "Self-attested photocopy of your Class XII / HSC mark sheet.",
        sources: ["onboarding"],
      },
      {
        text: "Self-attested photocopy of your Transfer Certificate (TC).",
        sources: ["onboarding"],
      },
      {
        text: "The original Common Affidavit for the student, parent/guardian and hostel, executed on ₹200 non-judicial stamp paper.",
        sources: ["onboarding"],
        link: {
          label: "Affidavit template",
          href: "https://vit.ac.in/sites/default/files/ug/Affidavits-General-Student-Parent-Hostel-2026.pdf",
        },
      },
      {
        text: "VIT's separate document checklist page asks for more, including passport-size colour photos, a physical fitness certificate from a physician and an undertaking form. The two lists differ, so check that page too and follow your admission letter if they conflict.",
        sources: ["documents"],
        link: { label: "Full checklist", href: "https://vit.ac.in/document-submission" },
      },
    ],
  },
  {
    id: "packing",
    title: "What to pack",
    when: "For the hostel",
    accent: "var(--c-pink)",
    items: [
      {
        text: "Mattress, pillow, bed sheets, a bucket and a mug.",
        sources: ["hostel"],
      },
      {
        text: "Two locks: one for your cupboard and one for your room. If you share a room, the room lock needs one key per occupant.",
        sources: ["hostel"],
      },
      {
        text: "Forgot something? All of these are sold at shops near the hostel blocks.",
        sources: ["hostel"],
      },
    ],
  },
  {
    id: "reporting",
    title: "Reporting day",
    when: "Arriving on campus",
    accent: "var(--c-indigo)",
    items: [
      {
        text: "Report for the Induction Programme on the date in VIT's published schedule.",
        sources: ["onboarding"],
        link: { label: "Induction schedule", href: "https://vit.ac.in/freshers-induction-schedule-2026" },
      },
      {
        text: "Hostellers can arrive one day before their orientation, between 9:00 AM and 6:00 PM only. Stick to the reporting time in your hostel allotment order.",
        sources: ["hostel", "onboarding"],
      },
      {
        text: "Entry gates: Men's N, P and Q blocks and Ladies' S block use Gate 11. Ladies' B, F, G, H and J blocks use Gate 3.",
        sources: ["onboarding"],
      },
      {
        text: "After hostel check-in, go for document submission, biometric verification and your ID-card photo: men at Chill Out Plaza behind P block, women at J block, day scholars at CS hall behind Anna Auditorium.",
        sources: ["onboarding"],
      },
      {
        text: "Install VIT Nav, the official campus navigation app.",
        sources: ["onboarding"],
        link: { label: "VIT Nav on Play Store", href: "https://play.google.com/store/apps/details?id=edu.vit.nav" },
      },
    ],
  },
  {
    id: "first-week",
    title: "First week",
    when: "Once you've moved in",
    accent: "var(--c-green)",
    items: [
      {
        text: "Open a savings bank account with Indian Bank (VIT Branch) or City Union Bank (VIT Branch). It is required for transactions with the Finance Office.",
        sources: ["hostel"],
      },
      {
        text: "Hostel affidavit (₹200 non-judicial stamp paper, signed by student and parent): men's hostel submits it to the UG Admission Office when reporting; ladies' hostel submits it to the block supervisor, and local guardian details are optional.",
        sources: ["hostel"],
      },
      {
        text: "Hostel questions: freshers.mh@vit.ac.in for the men's hostel, freshers.lh@vit.ac.in for the ladies' hostel.",
        sources: ["hostel"],
      },
    ],
  },
];

/** Stable id for an item, used by the checklist and by the guide's citations. */
export function journeyItemId(stageId: string, index: number) {
  return `${stageId}.${index + 1}`;
}

/** The journey flattened into the plain-text context the guide model reads. */
export function journeyContext(): string {
  return JOURNEY.map((stage) =>
    [
      `## ${stage.title} (${stage.when})`,
      ...stage.items.map(
        (item, i) =>
          `[J:${journeyItemId(stage.id, i)}] ${item.text}` +
          (item.link ? ` (link: ${item.link.label})` : ""),
      ),
    ].join("\n"),
  ).join("\n\n");
}

/** Sources cited by a set of journey item ids, deduped, in journey order. */
export function sourcesFor(itemIds: string[]) {
  const wanted = new Set(itemIds);
  const seen = new Set<SourceId>();
  const links: { label: string; href: string }[] = [];

  JOURNEY.forEach((stage) =>
    stage.items.forEach((item, i) => {
      if (!wanted.has(journeyItemId(stage.id, i))) return;
      // A specific action link (the portal itself) beats the document it came from.
      if (item.link && !links.some((l) => l.href === item.link!.href)) {
        links.push(item.link);
      }
      for (const s of item.sources) {
        if (seen.has(s)) continue;
        seen.add(s);
        // An item's own link can already point at its source document.
        if (links.some((l) => l.href === SOURCES[s].url)) continue;
        links.push({ label: SOURCES[s].label, href: SOURCES[s].url });
      }
    }),
  );

  return links;
}
