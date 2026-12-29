<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/landing

[![npm](https://img.shields.io/npm/v/@aadi-ui/landing?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/landing) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui landing page sections for React.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Top: `LandingHeader`, `Hero`. Explain: `SectionHeading`, `FeatureRows`, `FeatureTabs`, `HowItWorks`, `BeforeAfter`, `VideoEmbed`. Prove: `LogoStrip`, `StatBand`, `Testimonials`, `TeamGrid`. Decide: `PlanCompare`, `PriceEstimator`, `Countdown`, `SignupForm`, `CallToAction`, `StickyCta`. End: `SiteFooter`.

Everything is readable in the server's HTML, before any JavaScript runs.

## Install

```bash
npm install @aadi-ui/landing motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11. It installs `@aadi-ui/core`, `@aadi-ui/icons` and `@aadi-ui/react` for you.

## Use

```jsx
import "@aadi-ui/react/styles.css";
import "@aadi-ui/landing/styles.css";
import { Hero, SignupForm } from "@aadi-ui/landing";

<main style={{ "--lkl-accent": "#1f5a43", "--lkl-on-accent": "#fff", "--lkl-link": "#1f5a43" }}>
  <Hero
    title="Four rooms, one long view"
    text="A family house above the last village on the road."
    layout="cover"
    image={{ src: "/ridge.jpg", alt: "" }}
    actions={[{ label: "Ask for dates", href: "/dates" }]}
  />
  <SignupForm
    onSubmit={async (email) => {
      const res = await fetch("/api/list", { method: "POST", body: JSON.stringify({ email }) });
      if (res.status === 409) return "already";
      if (!res.ok) throw new Error();
    }}
  />
</main>
```
