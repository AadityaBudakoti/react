# Civic pack: edge cases

Written before the components, and used as the checklist while building them. **UI** means the component deals with it. **Yours** means only your server or your content can, and the component gives you what you need for it.

## Everywhere

| Case | What happens | Who |
| --- | --- | --- |
| Hindi text | Taller lines and no letter spacing, so matras aren't clipped and the headline of a word isn't broken | UI |
| A third language | Pass `strings` and a `locale`; anything missing falls back to English | UI |
| Text you supply (category names, notices) | `t(en, hi)` picks one; content in another language carries its own `lang` | UI + Yours |
| Server in UTC, reader abroad, citizen in India | Every date is worked out in one time zone, `Asia/Kolkata` by default | UI |
| "Due in 2 days" | Counted in calendar days, not 24-hour blocks, so "today" is right at 11 pm | UI |
| Public holidays | Not guessed. Send the due date your office is held to | Yours |
| Server rendering | Relative times appear after mount, so markup always matches | UI |
| Colour-blind readers | Status is always a word and an icon, never only a colour | UI |

## Filing a complaint

| Case | What happens | Who |
| --- | --- | --- |
| Someone is in danger | Categories marked `urgent` show an emergency number before anything else | UI |
| Another body handles it | Categories with `elsewhere` send the person there, before they fill in a form for nothing | UI |
| Double tap on Submit | Second tap is ignored | UI |
| Reply lost, person tries again | The same `clientId` is sent each time, so your server can recognise the repeat | UI + Yours |
| Offline | Says so, keeps everything typed, sends when the connection is back and the person agrees | UI |
| Leaving halfway | `onDraftChange` gives you the text to store; the browser warns before closing | UI |
| Aadhaar number typed into the description | Checked with its check digit, then a warning with one-tap removal. A 12-digit bill number doesn't trigger it | UI |
| Mobile written as +91, 091, with spaces or in Devanagari digits | All understood, stored as ten digits | UI |
| Wants to stay unnamed | Allowed where you allow it, with a plain note that updates then need the reference number | UI |
| Harassment, corruption | Mark the category `sensitive`: the form says it won't be listed publicly, and skips the similar-reports check | UI + Yours |
| Someone already reported it | Similar reports show before details are written. If that check fails, filing carries on | UI |

## Photos

| Case | What happens | Who |
| --- | --- | --- |
| Photo carries GPS of the person's home | Every photo is redrawn as a new JPEG, which leaves all hidden data behind | UI |
| 12 MB phone photo on a slow network | Shrunk to 1600 px first | UI |
| HEIC the browser can't open | Turned away with a reason. It isn't passed on as it is, since its hidden data would go too | UI |
| Same photo twice, empty file, not an image, too many | Each has its own message | UI |
| Transparent screenshot | White behind it, not black | UI |
| Removed while still being prepared | Doesn't come back | UI |
| Faces and number plates | A reminder. Nothing is blurred automatically | Yours |

## Location

| Case | What happens | Who |
| --- | --- | --- |
| Permission refused, no signal, timeout, page not on HTTPS, no support | Its own message each time, and the address box still works | UI |
| Accurate only to 800 m | Says so and asks for the pin to be moved | UI |
| Outside the area served | Says so. Whether that blocks filing is your choice (`outsideBlocks`) | UI |
| Reporting from home, later | Pin and address are both editable; "my location" is never assumed | UI |
| Address lookup slow, or two in a row | Only the latest answer counts, and it never overwrites typed text | UI |
| Can't use a map | Address, landmark and a ward list are enough | UI |

## After filing

| Case | What happens | Who |
| --- | --- | --- |
| Late | "3 days late", in words | UI |
| Waiting on the citizen | Shown at the top with what's needed; the deadline line says it's paused | UI |
| Sent to another office, more time taken, merged, rejected | Each is its own event with its reason | UI |
| Rejected with no reason sent | Says plainly that no reason was given | UI |
| Marked fixed but it isn't | "Not fixed" is as easy to press as "Fixed", and asks why | UI |
| Reopening window passed | Says when it ended and offers the appeal, if there is one | UI |
| Events arrive out of order, or with a bad date | Sorted; the bad one keeps its place without a date | UI |

## Ward map

| Case | What happens | Who |
| --- | --- | --- |
| No data for a ward | Hatched and called "No data", never the palest colour | UI |
| Zero everywhere, or one huge outlier | One flat colour; steps by rank, so the outlier doesn't wash out the rest | UI |
| Tiny ward on a phone | A tap just outside picks the nearest ward; zoom buttons | UI |
| Page scrolling over the map | One finger scrolls the page until you zoom in | UI |
| 100 wards on a keyboard | One Tab stop, then arrows go to the ward in that direction | UI |
| Can't use a map at all | The same data as a list with search | UI |
| Map of India's borders | None included. Use official boundaries for anything that shows them | Yours |

## Officers, notices, services

| Case | What happens | Who |
| --- | --- | --- |
| Post is vacant, on leave, extra charge | Shown with who to go to instead | UI |
| Personal mobile numbers | The card has fields for office numbers only | Yours |
| Open now | Worked out in Indian time, including hours past midnight | UI |
| Notice not started, ending today, over, withdrawn, replaced | Each looks and reads differently; a replaced one links to the new one | UI |
| Only in one language | Says which one, and marks the text with its language | UI |
| Forwarded fakes | Optional QR code and address to check the original | UI + Yours |
| Fee is zero, or unknown | "Free" is not the same as "Ask the office" | UI |
