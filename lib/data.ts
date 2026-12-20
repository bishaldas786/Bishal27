// Every figure on the site comes from here, and every figure here comes from
// Bishal's X Analytics (90-day window ending December 2026) or his own rate card.

export const SITE = "https://bishal27.vercel.app";

export const contact = {
  x: { handle: "@27_bishal", url: "https://x.com/27_bishal" },
  telegram: { handle: "@Bishal2714", url: "https://t.me/Bishal2714" },
  email: "bishal271327@gmail.com",
};

export const source = "X Analytics · 90-day window ending December 2026";

export type Stat = { id: string; value: number; dec: number; suffix: string; label: string; note?: string };

export const stats: Record<string, Stat> = {
  impressions: { id: "impressions", value: 6.1, dec: 1, suffix: "M", label: "Impressions", note: "Last 90 days on X" },
  bookmarks: { id: "bookmarks", value: 62.2, dec: 1, suffix: "K", label: "Bookmarks", note: "Saved to come back to" },
  engagements: { id: "engagements", value: 122.3, dec: 1, suffix: "K", label: "Engagements", note: "In 90 days" },
  likes: { id: "likes", value: 41.5, dec: 1, suffix: "K", label: "Likes" },
  followers: { id: "followers", value: 3.8, dec: 1, suffix: "K", label: "Followers" },
  verified: { id: "verified", value: 1.5, dec: 1, suffix: "K", label: "Verified followers", note: "39% of audience" },
  active: { id: "active", value: 3.4, dec: 1, suffix: "K", label: "Active followers", note: "89% of 3.8K" },
  visits: { id: "visits", value: 7.6, dec: 1, suffix: "K", label: "Profile visits", note: "Went looking for more" },
  shares: { id: "shares", value: 4.2, dec: 1, suffix: "K", label: "Shares", note: "Sent on to someone else" },
  reposts: { id: "reposts", value: 3.5, dec: 1, suffix: "K", label: "Reposts", note: "Put on their own timeline" },
  replies: { id: "replies", value: 3.1, dec: 1, suffix: "K", label: "Replies", note: "Started a conversation" },
  rate: { id: "rate", value: 1.9, dec: 1, suffix: "%", label: "Engagement rate", note: "Across 6.1M impressions" },
};

/** What the 122.3K engagements are made of (all from the same window). */
export const engagementParts = [
  { label: "Bookmarks", value: 62.2 },
  { label: "Likes", value: 41.5 },
  { label: "Shares", value: 4.2 },
  { label: "Reposts", value: 3.5 },
  { label: "Replies", value: 3.1 },
];

export const countries = [
  { name: "United States", code: "US", share: 33.0, lon: -98, lat: 39 },
  { name: "Japan", code: "JP", share: 13.0, lon: 138, lat: 37 },
  { name: "United Kingdom", code: "GB", share: 9.5, lon: -2, lat: 53.5 },
  { name: "India", code: "IN", share: 8.9, lon: 79, lat: 22 },
  { name: "Indonesia", code: "ID", share: 7.0, lon: 113, lat: -1 },
  { name: "Germany", code: "DE", share: 3.0, lon: 10, lat: 51 },
  { name: "France", code: "FR", share: 2.8, lon: 2.5, lat: 46.5 },
];

export type Film = {
  id: string;
  n: string;
  title: string;
  kind: string;
  src: string;
  poster: string;
  w: number;
  h: number;
  duration: string;
  blurb: string;
};

export const films: Film[] = [
  {
    id: "identity",
    n: "01",
    title: "Identity system",
    kind: "7s · vertical",
    src: "/v-openai.mp4",
    poster: "/p-openai.jpg",
    w: 720,
    h: 1280,
    duration: "0:07",
    blurb: "An identity system around the OpenAI mark — logo, palette and interface pieces, cut for a vertical feed.",
  },
  {
    id: "glider",
    n: "02",
    title: "Glider — product teaser",
    kind: "20s · 1080p",
    src: "/v-glider.mp4",
    poster: "/p-glider.jpg",
    w: 1280,
    h: 720,
    duration: "0:20",
    blurb: "Glider's teaser — low-fee investing, points while holding, the dashboard — told in 3D, type and UI.",
  },
  {
    id: "launch",
    n: "03",
    title: "Hooja — launch film",
    kind: "25s · 1080p",
    src: "/v-hooja.mp4",
    poster: "/p-hooja.jpg",
    w: 1280,
    h: 720,
    duration: "0:25",
    blurb: "Hooja's launch: 4,444 hand-drawn characters, the mint flow and the $HOOJA economy, cut as one piece.",
  },
  {
    id: "unvault",
    n: "04",
    title: "Unvault — product film",
    kind: "30s · 16:9",
    src: "/v-unvault.mp4",
    poster: "/p-unvault.jpg",
    w: 1280,
    h: 720,
    duration: "0:30",
    blurb: "Unvault's product film: one NFT across eight chains, the launchpad, discovery and trading, in 3D and UI.",
  },
];

export type Service = {
  id: string;
  name: string;
  tag: string;
  price: number | null; // USD one-off; null = bundled
  price2?: number;
  unit?: "/mo";
  priceLabel: string;
  line: string;
  deliverables: string[];
  turnaround: string;
  icon: "promo" | "motion" | "post" | "quote" | "launch" | "partner";
  featured?: boolean;
};

export const services: Service[] = [
  {
    id: "motion",
    name: "Motion graphics",
    tag: "Video + post",
    price: 80,
    priceLabel: "$80",
    line: "Custom motion graphics — the file is yours to keep.",
    deliverables: [
      "Script, animation and sound from scratch, 15–30 seconds",
      "Posted to my audience, and yours to reuse on every channel you own",
      "Performance report 72 hours after it goes live",
    ],
    turnaround: "Typically 3–4 days",
    icon: "motion",
    featured: true,
  },
  {
    id: "post",
    name: "Original X posts",
    tag: "Post",
    price: 60,
    priceLabel: "$60",
    line: "Written by me, original angle.",
    deliverables: [
      "Written in my voice, not pasted from your press release",
      "Performance report 72 hours after it goes live",
    ],
    turnaround: "Typically live within 48 hours",
    icon: "post",
  },
  {
    id: "quote",
    name: "Quote posts",
    tag: "Quote",
    price: 50,
    priceLabel: "$50",
    line: "Your post with my own take attached.",
    deliverables: [
      "Your post stays intact, with my take on top",
      "Performance report 72 hours after it goes live",
    ],
    turnaround: "Typically live within 48 hours",
    icon: "quote",
  },
  {
    id: "repost",
    name: "AI product promotion",
    tag: "Repost",
    price: 30,
    priceLabel: "$30",
    line: "Your post, amplified to my timeline.",
    deliverables: [
      "In front of 3.8K followers — 1.5K of them verified",
      "Performance report 72 hours after it goes live",
    ],
    turnaround: "Typically live within 48 hours",
    icon: "promo",
  },
  {
    id: "launch",
    name: "Product launches",
    tag: "Bundle",
    price: null,
    priceLabel: "Bundle",
    line: "Teaser, launch video and follow-ups, planned as one arc.",
    deliverables: [
      "Built from the rows above — pick them and the total writes itself",
      "So your week reads like a campaign instead of three unrelated posts",
      "Bundles and repeat work come down from the listed prices — just ask",
    ],
    turnaround: "Planned around your launch date",
    icon: "launch",
  },
  {
    id: "retainer",
    name: "Long-term partnerships",
    tag: "Retainer",
    price: 200,
    price2: 300,
    unit: "/mo",
    priceLabel: "$200–300",
    line: "Monthly retainer — scope depends on volume.",
    deliverables: [
      "Launch-day sequences: teaser, launch video and follow-ups",
      "Model and tool breakdowns — what my audience actually follows me for",
      "Posts and threads on X, written in my voice",
    ],
    turnaround: "Per month",
    icon: "partner",
  },
];

export const terms = "USD. Half upfront, half on delivery. Bundles and repeat work come down from here — just ask.";

export const partners = [
  { name: "Google Labs", handle: "GoogleLabs", logo: "/logos/googlelabs.webp", bio: "Google's home for its latest AI tools and experiments." },
  { name: "Lebrel AI", handle: "LebrelAI", logo: "/logos/lebrelai.webp", bio: "A verifiable AI hub — encrypted, attested, with signed receipts on Solana." },
  { name: "Morse", handle: "AskMorse", logo: "/logos/askmorse.webp", bio: "The private way to use AI — unrestricted and yours." },
  { name: "Lutheos", handle: "uselutheos", logo: "/logos/uselutheos.webp", bio: "Abliterated AI, without the refusals." },
  { name: "Refuseless", handle: "refuselessai", logo: "/logos/refuselessai.webp", bio: "Abliterated models through an OpenAI-compatible API." },
  { name: "Ima Studio", handle: "ImaStudio_AI1", logo: "/logos/imastudio_ai1.webp", bio: "A next-gen AI video and media agent." },
  { name: "Silk Compute", handle: "silkcompute", logo: "/logos/silkcompute.webp", bio: "An abliterated AI API serving uncensored Kimi, DeepSeek, GLM and more for agents." },
  { name: "Backdrop", handle: "meetbackdrop", logo: "/logos/meetbackdrop.webp", bio: "" },
];

export const roles = [
  { role: "Affiliate", org: "AlphaX", handle: "AlphaX_DEX", logo: "/logos/alphax_dex.webp" },
  { role: "Ambassador", org: "Glider", handle: "glider__", logo: "/logos/glider.webp" },
];

export const pages = [
  { href: "/partners", label: "Partners" },
  { href: "/pricing", label: "Pricing" },
  { href: "/rates", label: "Rates" },
  { href: "/audience", label: "Audience" },
  { href: "/followers", label: "Followers" },
];

export const chapters = [
  { id: "surface", n: "00", label: "Surface" },
  { id: "reach", n: "01", label: "Reach" },
  { id: "audience", n: "02", label: "Audience" },
  { id: "reel", n: "03", label: "Reel" },
  { id: "services", n: "04", label: "Services" },
  { id: "partners", n: "05", label: "Partners" },
  { id: "contact", n: "06", label: "Sunset" },
];

export function fmt(v: number, dec: number) {
  return v.toFixed(dec);
}
