import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service — Mega Freshers' Guide",
  description:
    "The rules for posting on the Mega Freshers' Guide and the limits of what the tips here can be relied on for.",
};

const LAST_UPDATED = "15 September 2026";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-mono text-[11px] font-bold uppercase tracking-widest text-purple-light">
        {title}
      </h2>
      <div className="mt-2 space-y-3 text-[14px] leading-relaxed text-secondary">
        {children}
      </div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <Link
        href="/"
        className="font-mono text-[10px] uppercase tracking-widest text-muted transition-colors hover:text-foreground"
      >
        ← Back to the guide
      </Link>

      <h1 className="gradient-text mt-4 text-3xl font-black tracking-tight">
        Terms of Service
      </h1>
      <p className="mt-2 font-mono text-[10px] text-muted">
        Last updated {LAST_UPDATED}
      </p>

      <Section title="What this is">
        <p>
          A student-run site where seniors post informal campus tips for
          freshers. It is <strong>not affiliated with, endorsed by, or operated
          by VIT</strong> or any university, and nothing here is official
          university information.
        </p>
      </Section>

      <Section title="Tips are opinions, not facts">
        <p>
          Everything here is written by students from memory. Timings, prices,
          rules and facilities change constantly, and a tip that was accurate
          last semester may be wrong today.
        </p>
        <p>
          <strong>
            Do not rely on anything here for decisions that matter.
          </strong>{" "}
          Check hostel rules with your warden, academic requirements with your
          faculty, and anything safety-related with the university directly.
        </p>
      </Section>

      <Section title="Posting rules">
        <p>By posting, you agree not to submit:</p>
        <ul className="ml-4 list-disc space-y-1">
          <li>Anything false that you know to be false</li>
          <li>
            Personal information about other people — names, phone numbers, room
            numbers, photos of people who have not agreed
          </li>
          <li>Harassment, abuse, or content targeting an individual</li>
          <li>Content you do not have the right to post</li>
          <li>Advertising or spam</li>
        </ul>
        <p>
          You keep ownership of what you write, and grant us permission to
          display it on the site.
        </p>
      </Section>

      <Section title="Moderation">
        <p>
          Submitted tips are screened by an AI for duplicates and
          contradictions, then reviewed by a human moderator. Moderators can
          reject a tip before it goes live, or take down one that is already
          live if it turns out to be wrong.
        </p>
        <p>
          A written reason is required for both, and it is shown to you — a tip
          never disappears without explanation.
        </p>
      </Section>

      <Section title="Accounts">
        <p>
          Sign-in uses your Google account. You are responsible for what is
          posted from it. Accounts that repeatedly break the posting rules can be
          removed.
        </p>
      </Section>

      <Section title="No warranty">
        <p>
          This is a student project provided as-is, with no guarantee that it
          will be available, accurate, or free of bugs. We are not liable for
          anything that results from relying on a tip posted here.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Reach us at{" "}
          <a
            href="mailto:chaitanya19hk108@gmail.com"
            className="text-purple-light underline decoration-dotted"
          >
            chaitanya19hk108@gmail.com
          </a>
          .
        </p>
      </Section>
    </main>
  );
}
