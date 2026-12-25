# 30 real-life situations

The situations are common in freelance work. **The sentences are made up**, not taken from real clients. The ones marked "test" are checked by `apps/web/tests/real-life.test.ts` every time the tests run. Built-in rules only, no AI.

| # | What the client says or does | What BriefReady understands | What stays open | What it asks or suggests | What happens to the agreement | Checked by |
|---|---|---|---|---|---|---|
| 1 | Goes silent halfway | Nothing new. The freelancer can mark the project as paused | When they come back | A polite reminder to copy | Stays as approved | By hand only |
| 2 | "Cancel the project. We have done 70% already." | Wants to stop | What is done and what is paid | Look at both first, then record it in "Handover and closing" | Nothing changes until the freelancer records it | Test |
| 3 | "Keep changing the design until I like it" | No limit on changes | Number of rounds | A fixed number of rounds, then a small extra cost | Not agreed | Test |
| 4 | "Send me the Figma and PSD files" after delivery | Extra work, unless files were agreed | Included or paid | Decide and say it | Not in the agreement | Test |
| 5 | "You will fix it free, lifetime support na?" | Upkeep | How long | A fixed number of days | Not agreed | Test |
| 6 | "I need this by tomorrow morning" | Rush request | New date, smaller first part or extra cost | Choose one | Date stays the same until a yes | Test |
| 7 | "Instead of 5 pages make it 8" | Changed | Price and days | A priced change link | Old version is kept | Test |
| 8 | Says yes on a phone call | The freelancer records "on a call" | Not checked by anyone | Ask for a yes through the link if you can | Saved as "recorded by you", never as a click | Test (`deal.test.ts`) |
| 9 | "You must guarantee 100 sales" | A promised result | All of it | "I can promise the work, but not the sales" | Not agreed | Test |
| 10 | "Use any images from Google" | Rights are not clear | Who gets permission | Own, free or paid images? | Not agreed | Test |
| 11 | Pastes a password | Private. Hidden from the AI, the links and the agreement | Nothing | "Hide it here too" | Never included | Test |
| 12 | "Same as last project" | Points to something that is not here | What "same" means | Which project, and what exactly? | Not agreed | Test |
| 13 | "By 05/02/2027" | 5 February or 2 May | Which one | Asks with both dates written out | No date is set | Test |
| 14 | "Pages and price are okay, but not the date" | A yes to a part | The date | What should I change there? | Not approved as a whole | Test |
| 15 | "In English, Hindi and Telugu" | Three languages | Who translates | Shown next to the point | Listed once | Test |
| 16 | "A small banner. Also a small popup. Also a small gallery." | Three extras | Price | One priced change | All three are counted together | Test |
| 17 | "Remove the contact form" (already built) | Removed | If the price changes | The freelancer decides | New version after a yes | Test |
| 18 | "5 pages. One page is a dashboard with live charts" | 5 pages. The dashboard is bigger than a page | What the dashboard has | Ask for details | Page count stays 5 | Test |
| 19 | "In 2 weeks" in an old chat | Counted from the day it was written | The exact date | Asks with the date written out | No date is set | Test |
| 20 | "The design looks good, approved" | A nice word about the design | The rest of the work | Nothing | Nothing changes | Test |
| 21 | The owner says no blog, the manager says add a blog | They disagree | Who decides | Quotes both and asks | Neither side is agreed | Test |
| 22 | "I sent the advance yesterday" | They say they paid | If the money arrived | The freelancer marks it after checking | BriefReady never checks bank accounts | Test |
| 23 | "Max budget 25k", your price is ₹22,000, "let me think" | Budget 25k, your price 22k, no yes yet | The price | Get a clear yes | No price is agreed | Test |
| 24 | "If the budget allows, add a blog" | Only if | Now or not | Should I plan for this? | Listed as open | Test |
| 25 | "Android app in phase 2" | For later | Nothing | Nothing | Listed as "for later, not in this price" | Test |
| 26 | "Around 20k, maybe 25k" | Two amounts, neither is firm | The real limit | The most they can spend | No budget is set | Test |
| 27 | "Release depends on Play Store approval" | Depends on somebody else | The date | Is it okay that the date moves too? | Listed as open | Test |
| 28 | "Actually only 3 pages, not 5" after approval | Changed | Price | A change link | The approved version is kept | Test |
| 29 | New wishes after the last payment | Extra work | Price and date | A change link | The old version is kept | Test |
| 30 | "Add chat, but no extra money" | Extra work, hoped for free | The price | The freelancer decides and says it clearly | Not included by itself | Test |

What it cannot do: rules look for words. A new way to say the same thing can be missed, so the freelancer reads every line before sending.
