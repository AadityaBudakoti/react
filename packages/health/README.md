# @aadi-ui/health

Family profiles, medicines, readings, lab reports, records, vaccines and consent for React, in English and Hindi. Part of [aadi ui](https://github.com/AadityaBudakoti/react).

```tsx
import { HealthProvider, MedicineToday } from "@aadi-ui/health";

<HealthProvider lang="hi">
  <MedicineToday doses={doses} onMark={(id, status, at) => api.mark(id, status, at)} />
</HealthProvider>
```

**This is interface code, not a medical device.** It never diagnoses, and it has no "normal" ranges or dose advice of its own. Ranges come from the lab, targets and limits from the prescriber, vaccine dates from your schedule: you pass them in. The limits in `ReadingEntry` only look for typing slips. If your app gives medical advice or alarms, check which medical-device and data-protection rules apply before you ship.

- Say `allergies={[]}` only when someone asked and there are none. Leave it out when nobody has asked: it then shows "Not recorded".
- The components encrypt and store nothing. `ShareRecords` and `AccessList` show choices; your server has to enforce them, including the end time.
- `AbhaField` checks the length of an ABHA number, not whether it exists.
- The Hindi was not checked by a native-speaking clinician. Have yours reviewed.
