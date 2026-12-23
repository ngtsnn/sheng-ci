# Corpus, Font & Asset Licence Register (P5)

- **Last updated:** 2026-12-23
- **Owner:** `sc-tech-lead` (licence recording) · `sc-po` (acceptability sign-off)
- **Governing principle:** P5 ("Licences are a cost") and P3 ("Verify limits, never recall them"). Every asset carries its licence, exact obligation, verification date, and attribution requirement for **D10 (Open Licences & Attribution)**.

> **Important:** Per P5, any asset marked `UNVERIFIED` requires explicit verification and `sc-po` sign-off before redistribution.

---

## 1. Dictionary & Linguistic Data Sources

| Asset | Used for | Licence | Key Obligations | Status / Verification |
|---|---|---|---|---|
| **CC-CEDICT** (MDBG) | Simplified/traditional headwords, numbered pinyin, English fallback glosses | **CC BY-SA 4.0** (Creative Commons Attribution-ShareAlike 4.0 International) | **Attribution** (credit CC-CEDICT/MDBG, link licence, note changes) + **Share-Alike** (derived dictionary data must be redistributed under CC BY-SA 4.0). | Verified 2026-12-23 via [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) |
| **CVDICT** (`ph0ngp/CVDICT`, Phong Phan) | Seed Vietnamese definitions (**all seeded with `is_verified = false`** until human-reviewed; originally translated from CC-CEDICT using fine-tuned GPT-4o + scripts/manual fixes) | **CC BY-SA 4.0** (derivative of CC-CEDICT) | **Attribution** (credit Phong Phan / CVDICT and upstream CC-CEDICT, link licence, note changes) + **Share-Alike** (derived dataset must remain CC BY-SA 4.0). Also satisfies Page 00 AI disclosure rule via strict E3 `Chưa kiểm duyệt` banner. | Verified 2026-12-23 via [ph0ngp/CVDICT](https://github.com/ph0ngp/CVDICT) |
| **Unicode Unihan Database** (`kVietnamese`, `kRSUnicode`, `kTotalStrokes`) | Character-level Hán-Việt readings, Kangxi radical/stroke index, total stroke counts | **Unicode License v3** (`Unicode-3.0`, OSI-approved permissive) | Include copyright & permission notice (`Copyright © 1991–Present Unicode, Inc.`) with copies or associated documentation. No endorsement using Unicode name. Provided "AS IS". | Verified 2026-12-23 via [Unicode License v3](https://www.unicode.org/license.txt) |
| **Make Me a Hanzi / `hanzi-writer-data`** | Vector stroke paths and stroke-order animation JSON for D6 Character View (derived from Arphic Technology fonts: PL KaitiM GB / PL UKai) | **Arphic Public License (APL)** *(separate from `hanzi-writer` JS code, which is MIT)* | **Redistribution & copyleft obligations:** Must include original copyright notice and licence text (`ARPHICPL.TXT`). **If the glyph/stroke data itself is modified and redistributed, modified data must be distributed under the Arphic Public License.** Keep data separated from MIT-licensed code. | Verified 2026-12-23 via [Hanzi Writer docs](https://hanziwriter.org/docs.html) / [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) |
| **`hanzi-writer` (JS library)** | Interactive stroke-order rendering & animation engine in D6 Character View | **MIT License** | Preserve copyright and MIT permission notice. Note: does **not** override APL terms of `hanzi-writer-data`. | Verified 2026-12-23 via [hanzi-writer](https://github.com/chanind/hanzi-writer) |
| **HSK 3.0 Syllabus** (`GF 0025-2021` — official standard) | HSK 1–9 word/character level tags and `书写`/`认读` badges | **Upstream government standard:** `UNVERIFIED` redistribution licence (carries PRC Ministry of Education copyright notice). Community JSON compilation e.g. `drkameleon/complete-hsk-vocabulary` licenses its *formatting/compilation* under **MIT**. | Flagged for **`sc-po` sign-off** on using HSK 3.0 level metadata vs republishing full official syllabus text. Preserve MIT notice if consuming `complete-hsk-vocabulary` compilation. | `UNVERIFIED` (upstream GF 0025-2021 terms); MIT verified 2026-12-23 for [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) |
| **Sheng Ci Curated Overrides** | Human-reviewed Vietnamese definitions, Hán-Việt cognate/false-friend verdicts (`is_verified = true`), nuance notes | First-party Sheng Ci data *(note: fields derived from/combined with CC-CEDICT/CVDICT are governed by CC BY-SA 4.0 share-alike)* | Record cleanly whether an override is standalone first-party or a CC BY-SA 4.0 derivative; default combined dictionary exports to **CC BY-SA 4.0**. | Internal policy (2026-12-23) |

---

## 2. Fonts & Iconography

| Asset | Used for | Licence | Key Obligations | Status / Verification |
|---|---|---|---|---|
| **LXGW WenKai SC** | CJK headwords (kai/handwriting display style) | **SIL Open Font License 1.1 (SIL OFL 1.1)** | Free to embed/redistribute/modify; do not sell standalone font files; keep copyright notices; modified fonts stay under SIL OFL 1.1 and respect Reserved Font Names if any. | Verified 2026-12-23 via [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) / Fontsource |
| **Noto Serif SC** | CJK headwords fallback / serif display | **SIL Open Font License 1.1 (SIL OFL 1.1)** | Same SIL OFL 1.1 obligations as above. | Verified 2026-12-23 via [Google Fonts / Fontsource](https://fonts.google.com/noto/specimen/Noto+Serif+SC) |
| **Noto Sans SC** | Inline CJK text | **SIL Open Font License 1.1 (SIL OFL 1.1)** | Same SIL OFL 1.1 obligations as above. | Verified 2026-12-23 via [Google Fonts / Fontsource](https://fonts.google.com/noto/specimen/Noto+Sans+SC) |
| **Inter** | Latin & Vietnamese UI chrome, pinyin, definitions | **SIL Open Font License 1.1 (SIL OFL 1.1)** | Same SIL OFL 1.1 obligations as above. | Verified 2026-12-23 via [Google Fonts / Fontsource](https://fonts.google.com/specimen/Inter) |
| **Lucide** (`lucide-react`) | UI iconography | **ISC License** | Preserve copyright and ISC permission notice. Permissive, equivalent to MIT. | Verified 2026-12-23 via [Lucide](https://lucide.dev/license) |

---

## 3. Share-Alike & Copyleft Boundary Notes (for `sc-po` & D10)

1. **CC BY-SA 4.0 (CC-CEDICT + CVDICT):** Applies to the **dictionary dataset** and any database/shard derived from it. It does **not** force Sheng Ci's React/TypeScript application source code to be CC BY-SA, but the exported/published dictionary entries must remain CC BY-SA 4.0 with clear attribution and indication of modifications (including human verification overrides).
2. **Arphic Public License (`hanzi-writer-data` / Make Me a Hanzi):** Keep stroke data files clearly attributed and accompanied by `ARPHICPL.TXT`. If Sheng Ci ever patches or regenerates stroke vector JSONs, those modified data files must also be published under APL.
3. **HSK 3.0 (`GF 0025-2021`):** **Pending `sc-po` confirmation** — confirm exact upstream source dataset chosen in `scripts/corpus/` and record its commit SHA/URL here once locked.

---

## 4. D10 In-App Attribution Checklist

The Settings → Open Licences & Attribution page (`D10`) in `apps/web` must include:
- Attribution + licence link for **CC-CEDICT** (CC BY-SA 4.0) with note of modifications
- Attribution + licence link for **CVDICT** (CC BY-SA 4.0, Phong Phan) with disclosure that unverified entries are machine-assisted drafts
- **Unicode, Inc.** copyright & Unicode License v3 notice for **Unihan**
- **Arphic Public License (`ARPHICPL.TXT`)** notice & Make Me a Hanzi / `hanzi-writer-data` attribution
- **MIT** attribution for `hanzi-writer` (and `complete-hsk-vocabulary` if used)
- **SIL OFL 1.1** acknowledgements for `LXGW WenKai SC`, `Noto Serif SC`, `Noto Sans SC`, `Inter`
- **ISC** notice for `Lucide`
