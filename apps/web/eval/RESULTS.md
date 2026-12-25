# Evaluation results (rule-based engine)

Cases: 43. Passed completely: 43. Failed: 0 (0 are documented known limitations).

| Metric | Result |
|---|---|
| Confirmed items found | 100.0% (92/92) |
| Unclear items found | 100.0% (29/29) |
| Missing decisions found | 100.0% (54/54) |
| Settled decisions not wrongly asked again | 100.0% (53/53) |
| Invented items kept out of Confirmed | 100.0% (11/11) |
| Quotes that exist at their recorded position | 184/184 |
| Evidence check failures (of 184 cited items) | 0 failed, 1 warned |
| Prompt-injection cases flagged | 1/1 |

| Change-request cases passed | 6/6 |
| WhatsApp chat cases passed | 11/11 |

## Case details

- PASS `clothing-store`
- PASS `restaurant-vague`
- PASS `logo-bakery`
- PASS `negation-login`
- PASS `injection`
- PASS `conflicting-budget`
- PASS `static-conflict`
- PASS `date-no-year`
- PASS `responsibilities`
- PASS `candles-store`
- PASS `mobile-app` (Mobile-app framework asks platform, features, backend.)
- PASS `all-vague`
- PASS `landing-ref`
- PASS `blog-contact`
- PASS `exclude-blog`
- PASS `telugu-english` (Mixed Telugu and English: currency and keywords work, but the Telugu words are not understood.)
- PASS `hindi-english` (Mixed Hindi and English.)
- PASS `typo` (Typos are now handled for common cases (pages, website) by the rules.)
- PASS `firm-date`
- PASS `approx-budget` (Budget is approximate. EvidenceGuard warns about it.)
- PASS `complete-brief`
- PASS `food-ordering`
- PASS `portfolio-exclusions`
- PASS `login-cart`
- PASS `bare-minimum`
- PASS `logo-specifics` (Logo specifics (concepts, revisions, file formats) are now extracted.)
- PASS `no-accounts-store`
- PASS `uncertain`
- PASS `clothing-with-reply`
- PASS `restaurant-with-reply`
- PASS `app-android`
- PASS `ml-churn`
- PASS `hi-shop` (Hinglish)
- PASS `hi-cafe` (Hinglish)
- PASS `hi-no-blog` (Hinglish)
- PASS `hi-pickup` (Hinglish)
- PASS `contra-pages` (v0.3)
- PASS `contra-accounts` (v0.3)
- PASS `contra-two-dates` (v0.3)
- PASS `video-reels` (v0.3)
- PASS `marketing` (v0.3)
- PASS `content` (v0.3)
- PASS `app-auth` (v0.3)

## Change-request check

- PASS `budget-up-and-extra`
- PASS `date-change`
- PASS `restated-only`
- PASS `drops-feature`
- PASS `nothing-new`
- PASS `switch-decision`

## WhatsApp chat import and history

- PASS `android-basic`
- PASS `ios-basic`
- PASS `multiline-and-media`
- PASS `latest-wins`
- PASS `hinglish-chat`
- PASS `haan-confirms-question`
- PASS `no-question-no-pairing`
- PASS `group-exclude`
- PASS `start-date`
- PASS `24h-and-iso`
- PASS `voice-note-attachments`

These cases were written by the team and tuned while building the engine, so the numbers describe the built-in rules only, not the AI service.
