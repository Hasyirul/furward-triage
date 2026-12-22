# FurWard Triage — Clinical ML Shelter Fundraising System

**Live Demo:** https://hasyirul.github.io/furward-triage/  
**Embeddable PetFinder.my Widget Script:** https://hasyirul.github.io/furward-triage/widget.js  
**License:** MIT (Software Code) · CC BY 4.0 (Documentation)

## 1. Problem & Clinical Motivation
In standard animal crowdfunding, charismatic puppies and kittens attract rapid donations while older, injured, or poorly photographed rescues frequently remain unadopted past 100 days (`28.0%` baseline prolonged-stay prevalence across `N = 14,993` Malaysian shelter profiles). Naive preventive-care heuristics fail due to **Simpson's Paradox (age confounding)**: young animals are adopted rapidly before vaccination, making unvaccinated animals appear lower-risk in unstratified averages (`23.1%` vs. `32.1%`), whereas age stratification reveals older unvaccinated adults (`46.7%`) and seniors (`47.8%`) face substantially elevated prolonged-stay risk.

## 2. System Architecture & Zero-Server Unit Economics
- **Multimodal Browser ML (`furward_model_bundle.json`, 60.9 KB):** Combines a 200-tree regularized `LightGBM` classifier, a 220-term `TF-IDF + L2 Logistic` rescue-story NLP scorer, and empirical-Bayes smoothed breed/state risk priors (`5-fold StratifiedGroupKFold` grouped by `5,595` unique `RescuerID`s: **`ROC_AUC = 0.7611`**, **`PR_AUC = 0.5515`**, **`Brier = 0.1662`**, Python-to-JS tree parity `Max Diff = 0.000028`).
- **Dual Revenue Loop:**
  1. **GoFundMe-Style Itemized Medical Gauges:** Anchored in published SPCA Selangor & Malaysian clinic benchmarks (Deworming RM 15, Core Vaccine RM 50, Subsidised Spay/Neuter RM 120–180, Injury Care RM 200–550, plus ML-sized housing runway) with automated spillover routing to underfunded high-risk rescues.
  2. **Pet-Owner Preventive Wellness Pass (RM 10 Micro-Unlock):** Generates a personalized Malaysian preventive roadmap and downloadable 12-month `.ics` vet reminder calendar while crediting RM 10 to a matched high-risk Shelter Twin.
- **Anti-Abuse & Clinical Safeguards:** Hybrid `IsolationForest` + 99th-percentile fee cap, lexical spam check, client-side checkout velocity shield (`F1 = 0.909` on held-out audit mix), species-text mismatch intake check, and low-sample subgroup warning for Senior Cats (`Age >= 61m`, training `n = 65`).
- **Operating Cost per 1,000 Active Users:** Hosted statically on GitHub Pages with client-side browser inference (`RM 0.00` monthly server and AI inference cost), retaining an estimated **`97.8%` net shelter margin** after an illustrative `2.2%` Malaysian FPX/DuitNow gateway fee.

## 3. Reproducing the Model & Web Bundle
1. Run the attached Kaggle Notebook (`furward-triage-clinical-ml`) end-to-end on the `PetFinder.my - AI Fur Good` competition dataset (`Python 3`, `numpy`, `pandas`, `scikit-learn`, `lightgbm`, `matplotlib`).
2. Cell 3 exports `furward_model_bundle.json` (60.9 KB) and `furward_validation_panel.png`.
3. Serve `index.html`, `widget.js`, and `furward_model_bundle.json` from any static file host or GitHub Pages. No API keys or backend servers are required.
