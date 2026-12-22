(function () {
  const scriptEl = document.currentScript;
  const baseUrl = scriptEl && scriptEl.src
    ? scriptEl.src.replace(/\/widget\.js(\?.*)?$/, '')
    : 'https://hasyirul.github.io/furward-triage';

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function scoreNLP(text, nlp) {
    const tokens = (String(text || '').toLowerCase().match(/\b[a-z]{3,}\b/g)) || [];
    const counts = {};
    for (const t of tokens) {
      if (Object.prototype.hasOwnProperty.call(nlp.terms, t)) counts[t] = (counts[t] || 0) + 1;
    }
    let normSq = 0;
    const raw = {};
    for (const t of Object.keys(counts)) {
      const w = (1 + Math.log(counts[t])) * nlp.terms[t][0];
      raw[t] = w;
      normSq += w * w;
    }
    let logit = nlp.intercept;
    if (normSq > 0) {
      const norm = Math.sqrt(normSq);
      for (const t of Object.keys(raw)) logit += (raw[t] / norm) * nlp.terms[t][1];
    }
    return 1 / (1 + Math.exp(-logit));
  }

  async function mountWidgets() {
    const nodes = document.querySelectorAll('#furward-widget, [data-furward-widget]');
    if (!nodes.length) return;

    let bundle = null;
    try {
      const res = await fetch(baseUrl + '/furward_model_bundle.json');
      if (res.ok) bundle = await res.json();
    } catch (_) {}

    nodes.forEach(el => {
      const name = el.getAttribute('data-pet-name') || 'Kopi';
      const type = Number(el.getAttribute('data-pet-type') || 1);
      const age = clamp(Number(el.getAttribute('data-age') || 42), 0, 240);
      const health = clamp(Number(el.getAttribute('data-health') || 2), 1, 3);
      const vacc = Number(el.getAttribute('data-vacc') || 2);
      const deworm = Number(el.getAttribute('data-deworm') || 1);
      const steril = Number(el.getAttribute('data-steril') || 2);
      const photos = clamp(Number(el.getAttribute('data-photos') || 2), 0, 30);
      const desc = el.getAttribute('data-desc') ||
        'Rescued adult mixed breed needing vaccination, spay surgery, and wound recovery support.';
      let raised = Math.max(0, Number(el.getAttribute('data-raised') || 95));

      let prob = 0.45;
      let goal = 668;
      let milestones = [
        { label: 'Core Vaccine', rm: 50 },
        { label: type === 1 ? 'Subsidised Dog Spay/Neuter' : 'Subsidised Cat Spay/Neuter', rm: type === 1 ? 180 : 120 },
        { label: 'Injury & Care Runway', rm: 438 }
      ];

      if (bundle) {
        const isDog = type === 1;
        const nlpProb = scoreNLP(desc, bundle.nlp);
        const featMap = {
          is_dog: isDog ? 1 : 0, age_months: age, log_age: Math.log1p(age),
          is_mixed_breed: 1, gender_male: 1, gender_female: 0,
          maturity_size: 2, fur_length: 1,
          vacc_yes: vacc === 1 ? 1 : 0, vacc_no: vacc === 2 ? 1 : 0,
          deworm_yes: deworm === 1 ? 1 : 0, deworm_no: deworm === 2 ? 1 : 0,
          steril_yes: steril === 1 ? 1 : 0, steril_no: steril === 2 ? 1 : 0,
          health_severity: health,
          unmet_care_count: (vacc !== 1 ? 1 : 0) + (deworm !== 1 ? 1 : 0) + (steril !== 1 ? 1 : 0) + (health > 1 ? 1 : 0),
          quantity: 1, is_free: 1, fee_rm: 0, photo_amt: photos, video_amt: 0,
          has_name: 1, desc_words: desc.split(/\s+/).length, color_count: 2,
          story_nlp_risk: nlpProb,
          breed_prior_risk: bundle.global_prior,
          state_prior_risk: bundle.global_prior
        };
        const row = bundle.feature_names.map(fn => featMap[fn] ?? 0);
        let raw = 0;
        for (const tree of bundle.trees) {
          let cur = tree;
          while (Array.isArray(cur)) cur = row[cur[0]] <= cur[1] ? cur[2] : cur[3];
          raw += cur;
        }
        prob = 1 / (1 + Math.exp(-raw));

        const bm = bundle.spca_milestones_rm;
        milestones = [];
        if (deworm !== 1) milestones.push({ label: 'Deworming', rm: bm.deworming });
        if (vacc !== 1) milestones.push({ label: 'Core Vaccine', rm: bm.vaccine_core });
        if (steril !== 1 && age >= 4) milestones.push({ label: isDog ? 'Dog Spay/Neuter' : 'Cat Spay/Neuter', rm: isDog ? bm.spay_vacc_dog : bm.spay_vacc_cat });
        if (health === 2) milestones.push({ label: 'Minor Injury Care', rm: bm.minor_injury_vet });
        if (health === 3) milestones.push({ label: 'Serious Injury Care', rm: bm.serious_injury_vet });
        milestones.push({ label: 'Care Runway', rm: Math.round((isDog ? bm.monthly_housing_dog : bm.monthly_housing_cat) * Math.max(0.3, prob)) });
        goal = milestones.reduce((s, m) => s + m.rm, 0);
      }

      function render() {
        const pct = Math.min(100, Math.round((raised / Math.max(1, goal)) * 100));
        el.innerHTML = `
          <div style="font-family:system-ui,sans-serif;border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#fff;max-width:460px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <strong style="color:#0f172a;">FurWard Medical Gauge: ${esc(name)}</strong>
              <span style="background:#fef2f2;color:#dc2626;font-size:12px;font-weight:700;padding:3px 8px;border-radius:999px;">
                ML Risk: ${(prob * 100).toFixed(1)}%
              </span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:#1e293b;margin-bottom:4px;">
              <span>RM ${raised} raised of RM ${goal}</span><span>${pct}%</span>
            </div>
            <div style="height:10px;background:#cbd5e1;border-radius:999px;overflow:hidden;margin-bottom:10px;">
              <div style="height:100%;width:${pct}%;background:#059669;transition:width 0.3s;"></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
              ${milestones.map(m => `<button type="button" data-rm="${m.rm}" style="border:1px solid #a7f3d0;background:#ecfdf5;color:#047857;font-size:12px;font-weight:600;padding:4px 8px;border-radius:6px;cursor:pointer;">+ ${esc(m.label)} · RM ${m.rm}</button>`).join('')}
            </div>
            <div style="font-size:11px;color:#64748b;display:flex;justify-content:space-between;">
              <span>Sandbox preview · $0 browser ML</span>
              <a href="${baseUrl}/" target="_blank" rel="noopener" style="color:#059669;font-weight:600;text-decoration:none;">Open Full Hub →</a>
            </div>
          </div>`;
        el.querySelectorAll('button[data-rm]').forEach(btn => {
          btn.addEventListener('click', () => {
            raised = Math.min(goal, raised + Number(btn.getAttribute('data-rm')));
            render();
          });
        });
      }
      render();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWidgets);
  else mountWidgets();
})();
