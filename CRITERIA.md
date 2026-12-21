# Vehicle Search Criteria: used EVs

Switched from the compact-SUV search on 2026-12-20. The old criteria, listings and price data
are in git history (last SUV commit: 53492f6).

The target: **any used electric vehicle**, as cheap as possible, sold by an Arizona dealer or
delivered to Mesa (Carvana, CarMax and similar).

| Field | Requirement |
| --- | --- |
| Type | Any EV (battery electric). Hatchback, sedan or SUV all fine |
| Examples | Hyundai Ioniq 5 / Ioniq 6 / Kona Electric, Kia EV6 / Niro EV, Tesla Model 3 / Y, Chevy Bolt EV / EUV, Ford Mustang Mach-E, VW ID.4 |
| Condition | Used, clean title |
| Location | Arizona dealers, or delivered to Mesa |
| **Price** | **As low as possible. Hard limit $25,000 sticker.** Scored on a slope: $12k or less is full marks, every dollar above that costs points |
| **Miles** | **25,000-50,000 preferred. Hard limit 60,000** |
| Trim | Any |
| **Excluded 2026-12-20** | **Nissan Leaf**: its CHAdeMO fast-charge port is a dead standard with very few working chargers. Do not add Leafs. (The Ariya uses the normal CCS plug and is fine.) |

## Scoring (assets/criteria.js)

| Part | Points |
| --- | --- |
| Price | 30 |
| Safety / driver assist | 20 |
| Mileage | 20 |
| Title & history | 15 |
| EPA range (250+ mi full marks; under 150 mi flagged) | 10 |
| Year | 5 |

Over $25,000 or over 60,000 miles caps the score at 40 (dealbreaker). Branded titles cap at 35.

## EV-specific checks

- **Battery health report** (state of health). Dealer scan or a third-party report like Recurrent.
- **Battery warranty left.** Most are 8 years / 100,000 miles from the original sale date; confirm it transfers.
- **Cooling.** Liquid-cooled packs handle Phoenix heat well.
- **Fast-charge plug.** CCS or Tesla (NACS) only. No CHAdeMO.
- **Recalls by VIN.** Chevy Bolt battery replacement (2017-2022); Hyundai/Kia/Genesis ICCU (2022-2024 Ioniq 5/6, EV6, GV60).
- **No federal used-EV tax credit** for purchases after Sept 30, 2025.
- **Arizona registration:** the reduced alternative-fuel VLT ends when the car is sold, so budget the normal VLT.
