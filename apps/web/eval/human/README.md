# Test cases written by people

Copy `template.csv` (open it in Excel or Google Sheets) or `template.jsonl`, delete the example rows, and add your own.

1. Write or paste one chat per row. `R` is the client, `A` is the freelancer.
2. Write what the right answer is, **before** you look at what BriefReady says.
3. A second person checks the labels, writes their initials in `reviewer`, and changes `draft` to `checked`. Drafts are not scored.
4. Put about half of the cases in `held-out`. Nobody who changes the app should read them. They are opened once, at the end, with `--held-out`.
5. From `apps/web`: `npm run eval:cases -- eval/human/mine.csv`, then the command it prints.

| Column | What to write |
|---|---|
| `id` | `hu-01`, `hu-02` … each one only once |
| `source` | `real-anonymised`, `written-by-person` or `role-play` |
| `language` | `en`, `hi`, `te`, `hi-Latn` (Hinglish), `te-Latn` |
| `project_type` | website, ecommerce, restaurant, logo, app, ml, video, marketing, content |
| `conversation` | one message per line, each starting with who speaks |
| `expected_requirements` | `pages=5; contact=yes`. Known words: budget, deadline, pages, content, hosting, pay, gateway, accounts, admin, blog, contact, booking, count, platform |
| `expected_missing` | what must stay open: `hosting; deadline` |
| `expected_price` | `budget=18000; quote=20000; agreed=no` |
| `expected_dates` | `deadline=2027-02-20` |
| `expected_exclusions` | `blog=no; accounts=later` |
| `expected_change` | only for a later request with two lines: `dashboard=new`. More than one right answer: `new\|over` |
| `split` | `development` or `held-out` |

**Real chats:** ask the client first. Take out names, phone numbers, emails, addresses, account numbers and links. The check refuses a file with some of these in it, but it cannot find every name, so read it yourself too. Files in this folder are **not** saved in Git, except this page and the two empty templates.
