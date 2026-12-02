import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/legal-page";
import { legalFrom } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy", description: "What PeakSift collects and how it is used." };

export default function PrivacyPolicyPage() {
  // The operator's facts (LEGAL_* settings, read when the site is built); missing ones show as [placeholders].
  const legal = legalFrom(process.env);
  const { entity, contactEmail, postalAddress, minimumAge, backupDays, hosting, storage, aiProviders } = legal.text;
  return (
    <LegalPage
      title="Privacy Policy"
      updated={legal.updated}
      reviewed={legal.reviewed}
      incomplete={legal.missing.length > 0}
      intro={`This policy explains what personal data ${entity} (“PeakSift”, “we”) collects when you use PeakSift, why, who it is shared with, and the choices you have.`}
      sections={[
        { heading: "What we collect", body: ["Account: your email address and your password, stored only as a secure hash.", "Your content: the videos, images and audio you upload, their transcripts, and the clips, Shorts and settings you create.", "Connections: when you connect YouTube, TikTok or Instagram, the access tokens those platforms give us, stored encrypted.", "Analytics: if you grant read-only access, the views and watch time YouTube reports for Shorts you published with PeakSift.", "Technical data: server logs with a request id, with sensitive values removed."] },
        { heading: "How we use it", body: ["To run the service for you: to sign you in, transcribe your videos, find moments, render clips and Shorts, post them where you ask, show you how they are doing, and email you a link when you ask to reset your password.", "We do not sell your data, do not show ads, and do not use your content to train AI models."] },
        { heading: "AI processing", body: [`Face framing and visual search run on PeakSift's own servers. Transcription, moment finding and the assistant run on a model chosen by the server: either one on our servers or a hosted provider, in which case the audio or transcript needed for that task is sent to that provider. Providers used in production: ${aiProviders}.`] },
        { heading: "Who we share it with", body: [`Hosting and storage providers that run PeakSift for us: ${hosting}, ${storage}.`, "The email provider that delivers password reset emails, only your address and the message.", "The platforms you connect (Google/YouTube, TikTok, Meta/Instagram), only when you ask PeakSift to post or read your analytics.", "Authorities, when the law requires it."] },
        { heading: "Cookies and storage", body: ["PeakSift uses one essential cookie to keep you signed in. Your browser also remembers small preferences, such as whether the sidebar is collapsed. There are no advertising or tracking cookies."] },
        { heading: "How long we keep it", body: [`Your content and account data are kept until you delete them or your account (Settings → Delete your account). Deleted files are removed from storage; backups are kept for up to ${backupDays} days.`, "You can delete collected analytics at any time."] },
        { heading: "Security", body: ["Media is stored privately and only streamed to you after an ownership check; there are no public links. Platform tokens are encrypted, connections use HTTPS, and access is limited to what each feature needs."] },
        { heading: "Your rights", body: [`You can see, correct and delete your data in the app, download a copy of all of it (Settings → Download your data), delete your whole account in Settings, and disconnect platforms there too. To exercise any other right you have under the law where you live, contact ${contactEmail}.`] },
        { heading: "Children", body: [`PeakSift is not meant for children under ${minimumAge} and we do not knowingly collect their data.`] },
        { heading: "Changes and contact", body: ["We will tell you about important changes to this policy before they take effect.", `Data controller: ${entity}, ${postalAddress}. Questions: ${contactEmail}.`] },
      ]}
    />
  );
}
