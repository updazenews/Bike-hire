import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brand kit | Updaze Mobility",
  description: "Official Updaze Mobility logo, colors, typography and marketing references.",
};

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const palette = [
  { name: "Deep Navy", hex: "#142B3B", usage: "Primary brand color" },
  { name: "Electric Teal", hex: "#12B8A6", usage: "Primary accent" },
  { name: "Amber", hex: "#F5A623", usage: "Highlight and action accent" },
  { name: "Off White", hex: "#F5F7F6", usage: "Light backgrounds" },
  { name: "Charcoal", hex: "#263238", usage: "Supporting dark color" },
];

export default function BrandKitPage() {
  return <main className="site-home brand-kit-page">
    <header className="site-header"><a className="site-brand" href={`${base}/`} aria-label="Updaze Mobility home"><Image className="site-logo" src={`${base}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility — Rent, Ride, Deliver"/></a><nav className="site-nav" aria-label="Brand kit navigation"><a href="#logo">Logo</a><a href="#colours">Colours</a><a href="#type">Typography</a><a href="#graphics">Graphics</a></nav><div className="site-actions"><a className="site-signin" href={`${base}/login/`}>Sign in</a><a className="secondary-button site-apply" href={`${base}/apply/`}>Apply to rent</a></div></header>
    <section className="brand-kit-hero"><div className="site-section-kicker">MARKETING REFERENCE · VERSION 1.0</div><h1>Updaze Mobility<br/><span>Brand kit</span></h1><p>Use these references to keep Updaze Mobility communications consistent across digital and print materials.</p><div className="brand-kit-slashes" aria-hidden="true"><i/><i/><i/></div></section>

    <section className="brand-kit-section" id="logo"><div className="brand-kit-heading"><div className="site-section-kicker">01 · LOGO</div><h2>Primary logo</h2><p>Use the supplied artwork at its original proportions on light backgrounds. Keep the logo clear and legible; don’t stretch, redraw or add effects.</p></div><div className="brand-logo-card"><Image src={`${base}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility primary logo with Rent, Ride, Deliver tagline"/><div className="brand-download-row"><span>Primary logo · PNG</span><a className="secondary-button" href={`${base}/brand/updaze-primary-logo.png`} download="updaze-mobility-primary-logo.png">Download logo</a></div></div><div className="brand-logo-card brand-motorcycle-card"><Image src={`${base}/brand/updaze-branded-motorcycle.png`} width={520} height={300} alt="Updaze Mobility branded motorcycle concept artwork"/><div className="brand-download-row"><span>Branded motorcycle artwork · PNG</span><a className="secondary-button" href={`${base}/brand/updaze-branded-motorcycle.png`} download="updaze-branded-motorcycle.png">Download artwork</a></div></div></section>

    <section className="brand-kit-section brand-palette-section" id="colours"><div className="brand-kit-heading"><div className="site-section-kicker">02 · COLOUR PALETTE</div><h2>Five core colours</h2><p>Use the listed hex values when creating campaign, product and presentation materials.</p></div><div className="brand-palette-grid">{palette.map(color => <article className="brand-palette-card" key={color.hex}><div className="brand-swatch" style={{ backgroundColor: color.hex }}/><div className="brand-color-copy"><h3>{color.name}</h3><code>{color.hex}</code><p>{color.usage}</p></div></article>)}</div></section>

    <section className="brand-kit-section" id="type"><div className="brand-kit-heading"><div className="site-section-kicker">03 · TYPOGRAPHY</div><h2>Typography</h2></div><div className="brand-type-grid"><article className="brand-type-card"><span>HEADLINES & BRANDING</span><h3 className="brand-montserrat">Montserrat</h3><p>Use Montserrat for headlines, campaign titles and prominent brand text.</p><div className="brand-type-sample brand-montserrat">Your Ride.<br/>Our Mobility.</div></article><article className="brand-type-card"><span>BODY TEXT & UI</span><h3 className="brand-inter">Inter</h3><p>Use Inter for paragraphs, labels, interface text and supporting information.</p><div className="brand-type-sample brand-inter">Clear information for riders and partners.</div></article></div></section>

    <section className="brand-kit-section brand-graphics-section" id="graphics"><div className="brand-kit-heading"><div className="site-section-kicker">04 · GRAPHIC ELEMENTS</div><h2>Movement in the details</h2><p>Use directional shapes to suggest speed and forward motion. Keep the palette anchored in navy, teal, amber and off-white.</p></div><div className="brand-graphic-grid"><article><div className="brand-slash-sample"><i/><i/><i/></div><h3>Teal and amber slashes</h3><p>Use diagonal marks as a compact accent beside headings, cards or section breaks.</p></article><article><div className="brand-chevron-sample" aria-hidden="true"><i/><i/><i/></div><h3>Directional chevrons</h3><p>Use pale chevrons to add motion without competing with the message.</p></article><article><div className="brand-speed-sample" aria-hidden="true"><i/><i/><i/><i/><i/></div><h3>Speed pattern</h3><p>Use repeated angled lines as a light background detail.</p></article></div></section>

    <section className="brand-kit-tagline"><span className="site-section-kicker">BRAND LINE</span><h2>RENT <i>•</i> RIDE <i>•</i> DELIVER</h2><p>Supporting message: “Your Ride. Our Mobility.”</p></section>
    <footer className="site-footer"><a className="site-brand" href={`${base}/`}><Image className="site-logo" src={`${base}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility — Rent, Ride, Deliver"/></a><p>Official marketing reference for Updaze Mobility.</p><div><a href="mailto:info@updaze.co.za">info@updaze.co.za</a><a href={`${base}/privacy/`}>Privacy & POPIA</a><a href={`${base}/terms/`}>Terms</a></div><small>© {new Date().getFullYear()} Updaze Mobility</small></footer>
  </main>;
}
