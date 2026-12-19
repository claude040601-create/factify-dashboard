const $ = id => document.getElementById(id);
const fmt = n => n == null ? '—' : Intl.NumberFormat('en-IN', {notation: n >= 100000 ? 'compact' : 'standard', maximumFractionDigits: 1}).format(n);
const DAY = 864e5;
const START = '2026-11-14';                      /* day one of Factify Hindi tracking */
const C = {ink: '#1b1240', mut: '#5d5282', soft: '#ddd2ff', surf: '#efeaff', gold: '#d18f00', y: '#ffd23f', up: '#0f8a5f', miss: '#e5345b', violet: '#7a5cf0'};
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const dshort = iso => new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
let yt = null, chart;
const store = (k, d) => { try { return localStorage.getItem(k) || d; } catch(e){ return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
let show = store('fh_show2', 'subs');

const istNow = () => new Date(Date.now() + 5.5 * 3600e3);
const daysAgo = d => new Date(istNow() - d * DAY).toISOString().slice(0, 10);
const istDay = iso => new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
function past(hist, key, days){
  const target = daysAgo(days), ds = Object.keys(hist || {}).filter(d => d <= target).sort();
  return ds.length ? hist[ds[ds.length - 1]][key] : null;
}
function delta(cur, prev){
  if (cur == null) return '';
  if (prev == null) prev = cur;                  /* first day: 0 until there is history */
  const d = cur - prev;
  return d < 0 ? `<b class="down">▼ ${fmt(-d)}</b> today` : `▲ ${fmt(d)} today`;
}
const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
const getJSON = async f => { try { const r = await fetch(f + '?t=' + Date.now()); return r.ok ? await r.json() : null; } catch(e){ return null; } };

async function load(){
  yt = await getJSON('data.json');
  if (yt){
    const s = yt.latest, vids = yt.videos || [];
    $('subs').textContent = s.subs == null ? 'Hidden' : fmt(s.subs);
    $('views').textContent = fmt(s.views);
    $('subsD').innerHTML = delta(s.subs, past(yt.history, 'subs', 1));
    $('viewsD').innerHTML = delta(s.views, past(yt.history, 'views', 1));
    const today = istDay(new Date().toISOString());
    const postedToday = vids.filter(v => istDay(v.published) === today).length;
    $('shorts').textContent = fmt(s.videos ?? vids.length);
    $('shortsD').innerHTML = `▲ ${postedToday} today`;
    $('avg').textContent = s.videos ? fmt(Math.round(s.views / s.videos)) : '—';
    const best = [...vids].sort((x, y) => y.views - x.views)[0];
    $('avgD').innerHTML = best ? `<span>Best: ${fmt(best.views)}</span>` : '';
  }
  for (const f of [renderPosts, drawChart, renderWeek, renderPerf, renderMiles, renderCal, renderBest]) { try { f(); } catch(e){ console.error(f.name, e); } }
  const t = yt && yt.updatedAt;
  const txt = t ? 'Updated ' + ago(t) : 'No data yet — run the GitHub Action once';
  $('updated').innerHTML = (t ? '<span class="live"></span>' : '') + txt;
  $('updated2').textContent = txt + ' ·';
}

/* ---------- Growth graph ---------- */
function drawChart(){
  document.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === show));
  const yh = (yt && yt.history) || {};
  const dates = Object.keys(yh).filter(d => d >= START).sort().slice(-90);
  const ctx = $('chart').getContext('2d');
  const isSubs = show !== 'views', color = isSubs ? C.gold : C.ink, rgb = isSubs ? '209,143,0' : '27,18,64';
  const label = isSubs ? 'Subscribers' : 'Total views';
  const vals = dates.map(d => yh[d] ? yh[d][isSubs ? 'subs' : 'views'] : null);
  const g = ctx.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, `rgba(${rgb},.22)`); g.addColorStop(1, `rgba(${rgb},0)`);
  $('legend').innerHTML = `<span><i style="background:${color}"></i>${label}</span>`;
  $('chartNote').hidden = dates.length >= 2;
  $('chartNote').textContent = 'Tracking started — a new point is added every day.';
  if (chart) chart.destroy();
  chart = new Chart(ctx, {type: 'line',
    data: {labels: dates.map(d => dshort(d + 'T00:00:00')), datasets: [{label, data: vals, borderColor: color, backgroundColor: g, fill: 'origin', tension: .4, borderWidth: 3, borderCapStyle: 'round',
      pointRadius: vals.map((_, i) => i === vals.length - 1 ? 5 : 0), pointHoverRadius: 6, pointBackgroundColor: color, pointBorderColor: C.surf, pointBorderWidth: 3, spanGaps: true}]},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
      layout: {padding: {top: 8, right: 8}},
      plugins: {legend: {display: false},
        tooltip: {backgroundColor: C.ink, titleColor: '#fff', bodyColor: '#e8e1ff', padding: 10, cornerRadius: 12, boxPadding: 4, usePointStyle: true,
          titleFont: {family: 'Inter', weight: '600'}, bodyFont: {family: 'Inter'}, callbacks: {label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y)}`}}},
      scales: {x: {ticks: {color: C.mut, font: {family: 'Inter', size: 11}, maxRotation: 0, autoSkipPadding: 14}, grid: {display: false}, border: {display: false}},
               y: {beginAtZero: true, ticks: {color: C.mut, font: {family: 'Inter', size: 11}, precision: 0, callback: v => fmt(v), maxTicksLimit: 5},
                   grid: {color: 'rgba(27,18,64,.07)'}, border: {display: false}}}}});
}
document.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { show = b.dataset.show; save('fh_show2', show); drawChart(); });

/* ---------- Milestones ---------- */
const STEPS = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 5000000, 10000000];
const VSTEPS = [1000, 10000, 50000, 100000, 500000, 1000000, 5000000, 10000000, 50000000, 100000000];
function eta(hist, key, cur, next){
  const ds = Object.keys(hist || {}).filter(d => d >= START).sort();
  if (ds.length < 2) return 'keep posting to see an estimate';
  const first = hist[ds[0]][key] || 0, span = Math.max(1, (new Date(ds[ds.length - 1]) - new Date(ds[0])) / DAY);
  const rate = (cur - first) / span;
  if (rate <= 0) return 'keep posting to see an estimate';
  const days = Math.ceil((next - cur) / rate);
  if (days <= 1) return 'about tomorrow';
  return 'around ' + dshort(Date.now() + days * DAY);
}
function ring(cur, steps, color, label, hist, key){
  if (cur == null) return '';
  const next = steps.find(x => x > cur) || cur, prev = [0, ...steps].filter(x => x <= cur).pop();
  const pct = next === prev ? 100 : Math.round((cur - prev) / (next - prev) * 100);
  const L = 2 * Math.PI * 29, on = Math.max(pct, 2) / 100 * L;
  return `<div class="mrow"><svg class="ring" viewBox="0 0 70 70" role="img" aria-label="${pct}% of the way">
      <circle cx="35" cy="35" r="29" fill="none" stroke="${C.soft}" stroke-width="8"/>
      <circle cx="35" cy="35" r="29" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${on} ${L}" transform="rotate(-90 35 35)"/>
      <text x="35" y="40" text-anchor="middle">${pct}%</text></svg>
    <div class="mt"><b>${fmt(cur)} / ${fmt(next)} ${label}</b><span>${fmt(next - cur)} to go · ${eta(hist, key, cur, next)}</span></div></div>`;
}
function renderMiles(){
  const ys = (yt && yt.latest) || {};
  $('miles').innerHTML = (ring(ys.subs, STEPS, C.gold, 'subscribers', yt && yt.history, 'subs') +
    ring(ys.views, VSTEPS, C.ink, 'views', yt && yt.history, 'views') +
    ring(ys.videos, [10, 25, 50, 100, 200, 365, 500, 1000], C.violet, 'Shorts', yt && yt.history, 'videos')) || '<div class="empty">Waiting for data…</div>';
}

/* ---------- Upload calendar (ticks itself when a post goes live) ---------- */
let calYM = null;
function renderCal(){
  const box = $('cal');
  const plan = ((typeof SCHEDULE !== 'undefined' && SCHEDULE) || []).slice().sort((x, y) => (x.date + (x.time || '19:15')).localeCompare(y.date + (y.time || '19:15')));
  if (!plan.length){ box.innerHTML = '<div class="empty">No upload plan loaded.</div>'; return; }
  const pubs = new Map();
  [...((yt && yt.videos) || []).map(v => v.published), ...Object.values((yt && yt.videoHistory) || {}).map(h => h.published)].filter(Boolean).forEach(iso => pubs.set(iso.slice(0, 16), istDay(iso)));
  const ytCount = {}; for (const d of pubs.values()) ytCount[d] = (ytCount[d] || 0) + 1;
  const now = istNow(), today = now.toISOString().slice(0, 10), hm = now.toISOString().slice(11, 16);
  const byDay = {}; plan.forEach(p => (byDay[p.date] = byDay[p.date] || []).push(p));
  const isSched = p => /^(Scheduled|Posted)$/i.test(p.status || '');
  const state = p => {
    if ((ytCount[p.date] || 0) > byDay[p.date].indexOf(p)) return {k: 'done'};
    if (p.date < today) return {k: 'miss'};
    if (p.date === today) return {k: hm >= (p.time || '19:15') ? 'late' : 'today'};
    return {k: isSched(p) ? 'sched' : 'soon'};
  };
  const t12 = t => { const [h, m] = (t || '19:15').split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const dayState = ps => { const ks = ps.map(p => state(p).k); for (const k of ['miss', 'late', 'today']) if (ks.includes(k)) return k; if (ks.every(k => k === 'done')) return 'done'; if (ks.every(k => k === 'done' || k === 'sched')) return 'sched'; return 'soon'; };
  let posted = 0, missed = 0, streak = 0, sched = 0, unsched = 0;
  plan.forEach(p => { const k = state(p).k; if (k === 'done') posted++; if (k === 'miss') missed++; if (k === 'sched') sched++; if (k === 'soon') unsched++; });
  for (const ds of Object.keys(byDay).sort().reverse()){ if (ds > today) continue; const k = dayState(byDay[ds]); if (k === 'done') streak++; else if (ds === today) continue; else break; }
  /* month view with prev / next buttons */
  const curYM = today.slice(0, 7), minYM = plan[0].date.slice(0, 7), lastYM = plan[plan.length - 1].date.slice(0, 7);
  const maxYM = lastYM > curYM ? lastYM : curYM;
  if (!calYM || calYM < minYM || calYM > maxYM) calYM = curYM < minYM ? minYM : curYM > maxYM ? maxYM : curYM;
  const shiftYM = (ym, k) => { const [a, b] = ym.split('-').map(Number); return new Date(Date.UTC(a, b - 1 + k, 1)).toISOString().slice(0, 7); };
  const [yy, mm] = calYM.split('-').map(Number);
  const dim = new Date(Date.UTC(yy, mm, 0)).getUTCDate(), lead = (new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay() + 6) % 7;
  const monthName = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleDateString('en-IN', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const lbl = {done: 'posted', miss: 'missed', today: 'goes live today', late: 'due now', sched: 'scheduled', soon: 'not scheduled yet'};
  let cells = '<div class="cal-c off"><span class="cal-o"></span></div>'.repeat(lead), mPosted = 0, mPlanned = 0;
  for (let dn = 1; dn <= dim; dn++){
    const ds = `${calYM}-${String(dn).padStart(2, '0')}`, ps = byDay[ds], isT = ds === today ? ' is-today' : '';
    if (!ps){ const tip = dshort(ds + 'T00:00:00') + (isT ? ' · today' : '') + ' · no upload planned'; cells += `<div class="cal-c none${isT}"><span class="cal-o" title="${esc(tip)}" aria-label="${esc(tip)}">${dn}</span></div>`; continue; }
    const k = dayState(ps);
    mPlanned += ps.length; mPosted += ps.filter(p => state(p).k === 'done').length;
    const tip = dshort(ds + 'T00:00:00') + ' · ' + ps.map(p => `#${p.n} ${p.title || ''} at ${t12(p.time)} (${lbl[state(p).k]})`).join(' · ');
    const two = ps.length > 1 ? `<sup class="cal-2">${ps.length}</sup>` : '';
    cells += `<div class="cal-c ${k}${isT}"><span class="cal-o" title="${esc(tip)}" aria-label="${esc(tip)}">${dn}${two}</span></div>`;
  }
  const nav = `<div class="cal-nav">
      <button class="cal-btn" type="button" data-cal="-1" aria-label="Previous month"${calYM <= minYM ? ' disabled' : ''}>‹</button>
      <div class="cal-m"><b>${monthName}</b><small>${mPlanned ? mPosted + ' of ' + mPlanned + ' posted' : 'Nothing planned yet'}${calYM !== curYM ? ' · <button class="cal-now" type="button" data-cal="0">Back to this month</button>' : ''}</small></div>
      <button class="cal-btn" type="button" data-cal="1" aria-label="Next month"${calYM >= maxYM ? ' disabled' : ''}>›</button>
    </div>`;
  $('calSub').textContent = `${posted} posted · ${sched} scheduled${unsched ? ' · ' + unsched + ' to schedule' : ''}${missed ? ' · ' + missed + ' missed' : ''}${streak > 1 ? ' · 🔥 ' + streak + '-day streak' : ''}`;
  const next = plan.find(p => p.date > today || (p.date === today && state(p).k !== 'done'));
  const gapI = plan.findIndex(p => p.date > today && !isSched(p)), gap = gapI >= 0 ? plan[gapI] : null, prev = gapI > 0 ? plan[gapI - 1] : null;
  box.innerHTML = nav + `<div class="cal-g">${['M','T','W','T','F','S','S'].map(w => `<div class="cal-w">${w}</div>`).join('')}${cells}</div>
    <div class="cal-key"><span><i style="background:${C.ink}"></i>Posted</span><span><i style="background:${C.y}"></i>Today</span><span><i style="box-shadow:inset 0 0 0 2px ${C.ink}"></i>Scheduled</span><span><i style="background:${C.soft}"></i>Not scheduled yet</span><span><i style="box-shadow:inset 0 0 0 2px ${C.miss}"></i>Missed</span><span><i style="background:${C.y};border-radius:50%;width:10px;height:10px"></i>2 Shorts that day</span></div>
    ${next ? `<div class="cal-next">Next up: <b>#${next.n} ${esc(next.title)}</b> · ${next.date === today ? 'today' : dshort(next.date + 'T00:00:00')} at ${t12(next.time)} · ${isSched(next) ? '✅ scheduled' : '⚠️ not scheduled yet'}</div>` : ''}
    ${gap ? `<div class="cal-gap">Scheduled up to ${prev ? dshort(prev.date + 'T00:00:00') + ', ' + t12(prev.time) : 'nothing yet'}. Schedule <b>#${gap.n}</b> before ${dshort(gap.date + 'T00:00:00')}, ${t12(gap.time)}.</div>` : ''}`;
  box.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => { calYM = +b.dataset.cal ? shiftYM(calYM, +b.dataset.cal) : curYM; renderCal(); });
}

/* ---------- Video performance ---------- */
function spark(vals){
  const v = vals.filter(x => x != null);
  if (v.length < 2) return '<span class="muted">new</span>';
  const w = 64, h = 22, mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - 3 - (y - mn) / r * (h - 6)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function renderPerf(){
  const box = $('perf'), vids = (yt && yt.videos) || [], vh = (yt && yt.videoHistory) || {};
  if (!vids.length){ box.innerHTML = '<div class="empty">Your Shorts will show up here once they go live.</div>'; return; }
  const rows = vids.map(v => {
    const h = vh[v.id] || {}, days = Object.keys(h.daily || {}).sort();
    const eng = v.views ? (v.likes + v.comments) / v.views * 100 : null;
    const ageH = (Date.now() - new Date(v.published)) / 3600e3;
    const f24 = h.first24 != null ? fmt(h.first24) : `<span class="muted">${ageH < 24 ? 'in ' + Math.ceil(24 - ageH) + 'h' : '—'}</span>`;
    return {v, eng, f24, sp: spark(days.map(d => h.daily[d].views))};
  }).sort((a, b) => b.v.views - a.v.views);
  box.innerHTML = `<div class="perf-wrap"><table class="perf"><thead><tr><th>Short</th><th>Views</th><th class="hide-m">First 24h</th><th>Engagement</th><th class="hide-m">Trend</th></tr></thead><tbody>` +
    rows.map(r => `<tr>
      <td><a class="tt" href="https://youtube.com/watch?v=${r.v.id}" target="_blank" rel="noopener">${r.v.thumb ? `<img src="${r.v.thumb}" alt="">` : '<span class="ph"></span>'}
        <span class="name"><span>${esc(r.v.title.replace(/\s*#shorts\b/i, ''))}</span><small>${dshort(r.v.published)}</small></span></a></td>
      <td>${fmt(r.v.views)}</td><td class="hide-m">${r.f24}</td>
      <td>${r.eng == null ? '—' : `<span class="chip${r.eng < 5 ? ' mid' : ''}">${r.eng.toFixed(1)}%</span>`}</td>
      <td class="hide-m">${r.sp}</td></tr>`).join('') +
    `</tbody></table></div><p class="perf-note">Engagement = (likes + comments) ÷ views. Green means above 5%, which is strong for Shorts.</p>`;
}

/* ---------- Best time to post ---------- */
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const slotOf = iso => { const t = new Date(new Date(iso).getTime() + 5.5 * 3600e3); let mins = Math.round((t.getUTCHours() * 60 + t.getUTCMinutes()) / 15) * 15; return mins % 1440; };
const slotLabel = m => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'); return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`; };
function bestBlock(title, cls, items){
  const slots = {};
  items.forEach(x => (slots[slotOf(x.published)] = slots[slotOf(x.published)] || []).push(x.v));
  const rows = Object.entries(slots).map(([k, v]) => ({k: +k, n: v.length, med: median(v)})).sort((a, b) => a.k - b.k);
  if (!rows.length) return `<div class="bt ${cls}"><h3><span class="dot ${cls}"></span>${title}</h3><div class="empty">No first-day numbers yet. They appear 24 hours after each upload.</div></div>`;
  const reliable = rows.filter(r => r.n >= 3), top = Math.max(...rows.map(r => r.med)) || 1;
  const win = reliable.length >= 2 ? reliable.reduce((a, b) => b.med > a.med ? b : a) : null;
  return `<div class="bt ${cls}"><h3><span class="dot ${cls}"></span>${title}</h3>` + rows.map(r => `
    <div class="bt-row"><span class="bt-t">${slotLabel(r.k)}</span><span class="bt-bar"><i style="width:${Math.max(4, r.med / top * 100)}%"></i></span>
      <span class="bt-v"><b>${fmt(Math.round(r.med))}</b>${win && win.k === r.k ? '<span class="bt-win">Best</span>' : ''}<small>${r.n} upload${r.n === 1 ? '' : 's'}${r.n < 3 ? ' · need ' + (3 - r.n) + ' more' : ''}</small></span></div>`).join('') + '</div>';
}
function renderBest(){
  const vh = (yt && yt.videoHistory) || {};
  const ytItems = Object.values(vh).map(h => ({published: h.published, v: h.first24})).filter(x => x.published && x.v != null);
  $('best').innerHTML = bestBlock('YouTube Shorts', 'yt', ytItems) +
    (istNow().toISOString().slice(0, 10) <= '2026-12-06' ? '<p class="bt-note" style="grid-column:1/-1"><b>Time test running 30 Nov – 5 Dec:</b> 2 Shorts a day across 9:00 AM, 1:00 PM, 7:15 PM and 9:30 PM, 3 uploads each. Once all four times have 3 uploads, the winner gets the Best tag.</p>' : '') +
    '<p class="bt-note" style="grid-column:1/-1">Each bar is the typical (middle) first-day views for uploads at that time, so one viral video can\'t skew it. A time needs at least 3 uploads before it can be called Best. Your hook still matters more than the clock.</p>';
}

/* ---------- Latest posts ---------- */
function renderPosts(){
  const items = ((yt && yt.videos) || []).slice().sort((a, b) => new Date(b.published) - new Date(a.published));
  $('vids').innerHTML = items.length ? items.slice(0, 12).map(v => `
    <a class="vid" href="https://youtube.com/shorts/${v.id}" target="_blank" rel="noopener">${v.thumb ? `<img src="${v.thumb}" alt="">` : '<span class="ph"></span>'}
      <div><div class="t">${esc(v.title)}</div><div class="m">${fmt(v.views)} views · ${fmt(v.likes)} likes · ${fmt(v.comments)} comments · ${dshort(v.published)}</div></div></a>`).join('')
    : '<div class="empty">No Shorts yet — your first upload will show up here.</div>';
}

/* ---------- This week ---------- */
function weekAgoVal(hist, key){
  const target = daysAgo(7), ds = Object.keys(hist || {}).filter(d => d >= START).sort();
  if (!ds.length) return null;
  const before = ds.filter(d => d <= target);
  return (before.length ? hist[before[before.length - 1]] : hist[ds[0]])[key];
}
function weekRow(label, tag, cur, prev){
  const d = cur != null && prev != null ? cur - prev : null;
  return `<div class="wk-row"><span class="wk-l"><span class="dot ${tag}"></span>${label}</span>
    <span class="wk-v ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '—' : (d > 0 ? '+' : '') + fmt(d)}</span></div>`;
}
function renderWeek(){
  const yh = (yt && yt.history) || {}, ys = (yt && yt.latest) || {};
  const firstDay = Object.keys(yh).filter(d => d >= START).sort()[0];
  const days = firstDay ? Math.min(7, Math.round((new Date(daysAgo(0)) - new Date(firstDay)) / DAY) + 1) : 0;
  $('weekSub').textContent = days >= 7 ? 'last 7 days' : `first ${days} day${days === 1 ? '' : 's'} of tracking`;
  const rows = weekRow('Subscribers', 'yt', ys.subs, weekAgoVal(yh, 'subs')) + weekRow('Views', 'yt', ys.views, weekAgoVal(yh, 'views')) +
               weekRow('Shorts posted', 'ink', ys.videos, weekAgoVal(yh, 'videos'));
  const since = Date.now() - 7 * DAY;
  const bestYT = ((yt && yt.videos) || []).filter(v => new Date(v.published) >= since).sort((a, b) => b.views - a.views)[0];
  const best = bestYT ? `<a class="wk-best" href="https://youtube.com/watch?v=${bestYT.id}" target="_blank" rel="noopener">
      ${bestYT.thumb ? `<img src="${bestYT.thumb}" alt="">` : '<span class="ph"></span>'}
      <span><span class="wk-cap">Best Short this week</span><span class="wk-t">${esc(bestYT.title)}</span><span class="wk-s">${fmt(bestYT.views)} views · ${fmt(bestYT.likes)} likes</span></span></a>` : '';
  $('week').innerHTML = rows + best;
}

/* swap a broken thumbnail for a plain box */
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && !t.dataset.dead){ t.dataset.dead = 1; const ph = document.createElement('span'); ph.className = 'ph'; t.replaceWith(ph); } }, true);

$('refreshBtn').onclick = load;
load();
setInterval(load, 5 * 60 * 1000);
