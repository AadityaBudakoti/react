<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/civic

[![npm](https://img.shields.io/npm/v/@aadi-ui/civic?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/civic) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui civic components for React, in English and Hindi: report a problem, follow it, see your ward, read notices and services.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Filing: `ComplaintForm`, `CategoryPicker`, `EvidencePhotos`, `LocationField`, `SimilarReports`, `ComplaintReceipt`, `EmergencyNote`. Following: `ComplaintTracker`, `ComplaintCard`, `Deadline`, `ResolutionReview`. Information: `WardMap`, `OfficerCard`, `PublicNotice`, `ServiceGuide`, `HelplineList`. Language: `CivicProvider`, `LanguageSwitch`.

It includes no map data, government symbols or phone numbers: bring your own, and check them.

## Install

```bash
npm install @aadi-ui/civic motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11. It installs `@aadi-ui/core`, `@aadi-ui/icons` and `@aadi-ui/react` for you.

## Use

```jsx
import "@aadi-ui/react/styles.css";
import "@aadi-ui/civic/styles.css";
import { CivicProvider, ComplaintForm } from "@aadi-ui/civic";

<CivicProvider lang="hi">
  <ComplaintForm
    categories={[{ id: "light", name: { en: "Streetlight", hi: "स्ट्रीटलाइट" } }]}
    wards={wards /* [{ id, name, number, shape: GeoJSON geometry }] */}
    emergencyNumber="112"
    onSubmit={async (complaint) => {
      // complaint.clientId is the same on every retry: treat a repeat as the same complaint.
      const res = await fetch("/api/complaints", { method: "POST", body: toFormData(complaint) });
      if (!res.ok) throw new Error();
      return res.json(); // { id, dueBy }
    }}
  />
</CivicProvider>
```

For another language, pass `lang`, `locale` and `strings` to `CivicProvider`.
