// Apply dialog: four questions, then pay.html. Answers stay in this browser tab (sessionStorage); nothing is sent anywhere yet.
(() => {
  const dlg = document.getElementById('apply'); if (!dlg || !dlg.showModal) return; // without <dialog>, the buttons still link to pay.html
  const KEY = 'basecamp.apply', form = dlg.querySelector('form'), steps = [...form.querySelectorAll('fieldset')], next = form.querySelector('.ap-next'), back = form.querySelector('.ap-back'), count = form.querySelector('.ap-count'), flag = dlg.querySelector('.ap-flag'), route = dlg.querySelector('.ap-done');
  let at = 0, opener = null, peak = null;
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const digits = v => v.replace(/[^\d]/g, '');
  const checks = {
    name: v => v.trim().length < 2 && 'Please enter your name.',
    age: v => (!/^\d{1,3}$/.test(v.trim()) || +v < 10 || +v > 99) && 'Please enter your age in years, like 28.',
    work: v => !v && 'Please choose the one that fits best.',
    phone: v => { const d = digits(v), abroad = v.trim().startsWith('+') && !d.startsWith('91'), local = d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d[0] === '0' ? d.slice(1) : d; return !(abroad ? d.length >= 8 && d.length <= 15 : /^[6-9]\d{9}$/.test(local)) && 'Please enter a 10-digit mobile number. Outside India, start with + and the country code.'; }
  };
  const value = k => new FormData(form).get(k) || '';
  const fields = i => [...steps[i].querySelectorAll('input')];
  const fault = (i, msg) => { steps[i].querySelector('.ap-err').textContent = msg || ''; fields(i).forEach(f => { if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); }); };
  const climb = done => { const p = done / steps.length, q = route.getPointAtLength(route.getTotalLength() * p); dlg.style.setProperty('--p', p * 100); flag.style.transform = `translate(${q.x}px,${q.y}px)`; if (peak) peak(p); };
  const show = (i, focus = true) => {
    at = i; steps.forEach((s, n) => s.classList.toggle('on', n === i)); back.hidden = i === 0; count.textContent = `Question ${i + 1} of ${steps.length}`; climb(i);
    next.innerHTML = i === steps.length - 1 ? '<span>Continue to payment</span>' : '<span>Continue</span>';
    if (focus) (steps[i].querySelector('input:checked') || fields(i)[0]).focus();
  };
  const save = () => { const o = { name: value('name').trim(), age: value('age').trim(), work: value('work'), phone: value('phone').trim() }; try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode: the payment page then shows no name */ } };
  const open = from => {
    if (dlg.open) return; opener = from; const o = read(), typed = [...document.querySelectorAll('input[data-name]')].map(i => i.value.trim()).find(Boolean);
    if (!form.elements.name.value) form.elements.name.value = o.name || typed || ''; for (const k of ['age', 'phone']) if (!form.elements[k].value && o[k]) form.elements[k].value = o[k]; if (!value('work') && o.work) form.elements.work.value = o.work;
    steps.forEach((_, i) => fault(i)); document.documentElement.classList.add('ap-lock'); dlg.showModal(); if (!peak && window.basecamp && window.basecamp.climb) peak = window.basecamp.climb() || null; show(0);
  };
  document.addEventListener('click', e => { const a = e.target.closest('[data-book]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (a.getAttribute('aria-disabled') !== 'true') open(a); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const k = steps[at].dataset.k, msg = checks[k](value(k)); fault(at, msg); if (msg) { fields(at)[0].focus(); return; }
    save(); if (at < steps.length - 1) { show(at + 1); return; }
    climb(steps.length); next.disabled = true; setTimeout(() => { next.disabled = false; location.href = 'pay.html'; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500);
  });
  form.addEventListener('input', () => { if (steps[at].querySelector('.ap-err').textContent) fault(at); });
  back.addEventListener('click', () => { fault(at); show(at - 1); });
  dlg.querySelector('.ap-x').addEventListener('click', () => dlg.close());
  let down = null; dlg.addEventListener('pointerdown', e => { down = e.target; }); dlg.addEventListener('click', e => { if (e.target === dlg && down === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('ap-lock'); if (opener) opener.focus({ preventScroll: true }); });
  const viaHash = () => { if (location.hash === '#apply') { history.replaceState(null, '', location.pathname + location.search); if (!document.body.classList.contains('closed')) open(null); } };
  addEventListener('hashchange', viaHash); viaHash();
})();
