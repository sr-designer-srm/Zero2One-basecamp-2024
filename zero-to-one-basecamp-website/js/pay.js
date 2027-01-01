// Demo payment page. No payment provider is connected and nothing leaves this browser.
(() => {
  const $ = s => document.querySelector(s); let o = {}; try { o = JSON.parse(sessionStorage.getItem('basecamp.apply')) || {}; } catch { /* no saved answers */ }
  for (const k of ['name', 'age', 'work', 'phone']) { const dd = $(`[data-o="${k}"]`); if (o[k]) dd.textContent = o[k]; else { dd.hidden = true; dd.previousElementSibling.hidden = true; } }
  if (!o.name) $('.pay-none').hidden = false;
  $('.pay-card form').addEventListener('submit', e => {
    e.preventDefault(); const b = $('.pay-card .btn'); if (b.disabled) return; b.disabled = true; b.textContent = 'Processing demo payment…';
    setTimeout(() => { $('.pay-do').hidden = true; $('.pay-ok').hidden = false; const h = $('.pay-ok h1'), first = (o.name || '').split(/\s+/)[0]; if (first) h.textContent = `You’re on the way up, ${first}.`; document.title = 'Demo payment complete · Zero to One Basecamp'; scrollTo(0, 0); h.focus(); }, 1300);
  });
})();
