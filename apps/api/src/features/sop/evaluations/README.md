# sop/evaluations

The daily multi-pilot SOP evaluation log (the October PDF), plus its report.

## Flow

```
input checks ─▶ snapshot labels ─▶ complianceScore / evaluationStatus (@hedge/shared) ─▶ evaluations
```

## Endpoints

```
GET    /sop/evaluations?userId&from&to&status   pilots: always their own
GET    /sop/evaluations/report?…                 summary, previous period, per-pilot (+ trend), per-rule failures, per-day compliance
GET    /sop/evaluations/:id
POST   /sop/evaluations      {userId,sessionDate,outcome,checks:[{key,passed}],notes?}  upsert per pilot+day (admin)
POST   /sop/evaluations/bulk {sessionDate, entries:[…]}                                 a whole day, one transaction (admin)
PUT    /sop/evaluations/:id  (admin)        DELETE /sop/evaluations/:id (admin)
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Score = passed / checks × 100. Status: news day → pending, 100% → compliant, else breach. Report figures match the spreadsheet (overall compliance averages unrounded scores; win rate = wins / (wins + losses)). `npm run seed:demo` loads the October 2026 log; test/october-log.test.ts checks its headline numbers. With both `from` and `to`, `previous` summarises the equally long period just before (a whole calendar month compares with the previous month; `previousPeriod` in @hedge/shared), same filters and scoping; otherwise it is null. Each pilot's `trend` is their daily compliance, oldest first, news-only days left out.
