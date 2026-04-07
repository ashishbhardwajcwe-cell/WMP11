// ===== PROJECT ARUNANK MONITORING PORTAL =====
// All data is stored in localStorage (browser-based database)

const DB_KEY = 'arunank_entries';
const TGT_KEY = 'arunank_targets';

// ===== PLANT OUTPUT NORMS (per unit per hour) =====
const PLANT_NORMS = {
  exc20: { label: 'Excavator 20T', norm: 120, unit: 'm³' },
  jcb:   { label: 'JCB / Wheel Loader', norm: 60,  unit: 'm³' },
  hrd:   { label: 'HRD (Rock Drill)', norm: 15,  unit: 'm (holes)' },
  tpr:   { label: 'Tipper / Dumper', norm: 80,  unit: 'm³' },
  comp:  { label: 'Compactor', norm: 0.05, unit: 'km' },
  grdr:  { label: 'Motor Grader', norm: 0.1,  unit: 'km' }
};

const HOURS = 8;

// ===== DEFAULT TARGETS =====
const DEFAULT_TARGETS = {
  fmn: 2.50,
  surf: 4.28,
  resf: 1.00
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initLiveDate();
  initTabs();
  initDateField();
  loadTargetInputs();
  updateDashboard();
  renderHistory();
  bindPlantInputsFromEntry();
});

// ===== LIVE DATE =====
function initLiveDate() {
  const el = document.getElementById('live-date');
  function tick() {
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-IN', {
      weekday: 'short', year: 'numeric', month: 'short', day: '2-digit'
    }) + '  ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  tick();
  setInterval(tick, 1000);
}

// ===== TABS =====
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });
}

// ===== DATE INIT =====
function initDateField() {
  const today = new Date();
  const iso = today.toISOString().split('T')[0];
  document.getElementById('f-date').value = iso;
}

// ===== DATABASE (localStorage) =====
function getEntries() {
  try { return JSON.parse(localStorage.getItem(DB_KEY)) || []; }
  catch { return []; }
}

function saveEntries(arr) {
  localStorage.setItem(DB_KEY, JSON.stringify(arr));
}

function getTargets() {
  try {
    const t = JSON.parse(localStorage.getItem(TGT_KEY));
    return t || DEFAULT_TARGETS;
  } catch { return DEFAULT_TARGETS; }
}

function setTargets(t) {
  localStorage.setItem(TGT_KEY, JSON.stringify(t));
}

// ===== SAVE DAILY ENTRY =====
function saveEntry() {
  const date = document.getElementById('f-date').value;
  if (!date) { showToast('Please select a date.', true); return; }

  const entry = {
    id: Date.now(),
    date,
    road: document.getElementById('f-road').value,
    fmn:  parseFloat(document.getElementById('f-fmn').value) || 0,
    surf: parseFloat(document.getElementById('f-surf').value) || 0,
    perm: parseInt(document.getElementById('f-perm').value) || 0,
    br:   parseInt(document.getElementById('f-br').value) || 0,
    resf: parseFloat(document.getElementById('f-resf').value) || 0,
    plant: {
      exc20: parseInt(document.getElementById('f-exc20').value) || 0,
      jcb:   parseInt(document.getElementById('f-jcb').value) || 0,
      hrd:   parseInt(document.getElementById('f-hrd').value) || 0,
      tpr:   parseInt(document.getElementById('f-tpr').value) || 0,
      cpl:   parseInt(document.getElementById('f-cpl').value) || 0,
      other: parseInt(document.getElementById('f-other').value) || 0
    },
    issueType: document.getElementById('f-issue-type').value,
    remarks: document.getElementById('f-remarks').value.trim()
  };

  const entries = getEntries();
  entries.unshift(entry);
  saveEntries(entries);

  showToast('✅ Entry saved successfully!');
  updateDashboard();
  renderHistory();
  updateFooterCount();
}

// ===== CLEAR FORM =====
function clearForm() {
  ['f-fmn','f-surf','f-perm','f-br','f-resf',
   'f-exc20','f-jcb','f-hrd','f-tpr','f-cpl','f-other'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('f-issue-type').value = '';
  document.getElementById('f-remarks').value = '';
  document.getElementById('calc-output').innerHTML = '';
  initDateField();
}

// ===== CALCULATE PLANT OUTPUT (ENTRY TAB) =====
function bindPlantInputsFromEntry() {
  ['f-exc20','f-jcb','f-hrd','f-tpr'].forEach(id => {
    document.getElementById(id).addEventListener('input', calcEntryOutput);
  });
}

function calcEntryOutput() {
  const exc20 = parseInt(document.getElementById('f-exc20').value) || 0;
  const jcb   = parseInt(document.getElementById('f-jcb').value) || 0;
  const hrd   = parseInt(document.getElementById('f-hrd').value) || 0;
  const tpr   = parseInt(document.getElementById('f-tpr').value) || 0;

  const items = [
    { label: 'Excavators', val: exc20 * PLANT_NORMS.exc20.norm * HOURS, unit: 'm³' },
    { label: 'JCB/WL', val: jcb * PLANT_NORMS.jcb.norm * HOURS, unit: 'm³' },
    { label: 'HRD', val: hrd * PLANT_NORMS.hrd.norm * HOURS, unit: 'm' },
    { label: 'Tippers', val: tpr * PLANT_NORMS.tpr.norm * HOURS, unit: 'm³' }
  ].filter(i => i.val > 0);

  const container = document.getElementById('calc-output');
  if (items.length === 0) {
    container.innerHTML = '<span style="color:rgba(255,255,255,0.4);font-size:13px">Enter plant numbers above to see calculated output</span>';
    return;
  }

  container.innerHTML = items.map(i => `
    <div class="calc-item">
      <div class="calc-item-label">${i.label}</div>
      <div class="calc-item-val">${i.val.toLocaleString('en-IN', { maximumFractionDigits: 1 })}</div>
      <div class="calc-item-unit">${i.unit} / day</div>
    </div>
  `).join('');
}

// ===== PLANT OUTPUT CALCULATOR TAB =====
function updateEff() {
  const v = document.getElementById('eff-slider').value;
  document.getElementById('eff-label').textContent = v + '%';
}

function calcPlant() {
  const eff = parseInt(document.getElementById('eff-slider').value) / 100;
  const keys = ['exc20','jcb','hrd','tpr','comp','grdr'];
  let items = [];

  keys.forEach(k => {
    const n = parseInt(document.getElementById('pc-' + k).value) || 0;
    const norm = PLANT_NORMS[k];
    const output = n * norm.norm * HOURS * eff;
    const el = document.getElementById('pr-' + k);
    if (n > 0) {
      el.textContent = output.toLocaleString('en-IN', { maximumFractionDigits: 1 }) + ' ' + norm.unit;
      el.style.color = '#3d6129';
      items.push({ label: norm.label, val: output, unit: norm.unit });
    } else {
      el.textContent = '— ' + norm.unit;
      el.style.color = '#999';
    }
  });

  const box = document.getElementById('plant-total-details');
  if (items.length === 0) {
    box.innerHTML = '<span style="color:rgba(255,255,255,0.4)">Enter equipment count above</span>';
    return;
  }

  box.innerHTML = items.map(i => `
    <div class="plant-total-item">
      <div class="pti-label">${i.label}</div>
      <div class="pti-val">${i.val.toLocaleString('en-IN', { maximumFractionDigits: 1 })} ${i.unit}</div>
    </div>
  `).join('');
}

// ===== UPDATE DASHBOARD =====
function updateDashboard() {
  const entries = getEntries();
  const targets = getTargets();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthly = entries.filter(e => e.date && e.date.startsWith(thisMonth));

  const totFmn  = monthly.reduce((s, e) => s + (e.fmn || 0), 0);
  const totSurf = monthly.reduce((s, e) => s + (e.surf || 0), 0);
  const totPerm = monthly.reduce((s, e) => s + (e.perm || 0), 0);
  const totBr   = monthly.reduce((s, e) => s + (e.br || 0), 0);
  const totResf = monthly.reduce((s, e) => s + (e.resf || 0), 0);

  // Update cards
  document.getElementById('dash-fmn').textContent  = totFmn.toFixed(2);
  document.getElementById('dash-surf').textContent  = totSurf.toFixed(2);
  document.getElementById('dash-perm').textContent  = totPerm;
  document.getElementById('dash-br').textContent    = totBr;
  document.getElementById('dash-resf').textContent  = totResf.toFixed(2);

  // Progress bars
  setBar('fill-fmn',  totFmn,  targets.fmn);
  setBar('fill-surf', totSurf, targets.surf);
  setBar('fill-resf', totResf, targets.resf);
  setBar('fill-perm', Math.min(totPerm, 10), 10);
  setBar('fill-br',   Math.min(totBr, 5), 5);

  // Target labels
  document.getElementById('tgt-fmn').textContent  = targets.fmn.toFixed(2);
  document.getElementById('tgt-surf').textContent = targets.surf.toFixed(2);
  document.getElementById('tgt-resf').textContent = targets.resf.toFixed(2);

  // Plant
  const todayStr = now.toISOString().split('T')[0];
  const todayEntry = entries.find(e => e.date === todayStr);
  if (todayEntry && todayEntry.plant) {
    const p = todayEntry.plant;
    const total = (p.exc20 || 0) * PLANT_NORMS.exc20.norm * HOURS
                + (p.jcb || 0) * PLANT_NORMS.jcb.norm * HOURS
                + (p.tpr || 0) * PLANT_NORMS.tpr.norm * HOURS;
    if (total > 0) {
      document.getElementById('dash-plant').textContent = total.toLocaleString('en-IN', { maximumFractionDigits: 0 });
      setBar('fill-plant', Math.min(total, 10000), 10000);
    }
  }

  // Recent entries
  renderRecentEntries(entries.slice(0, 8));

  // Alerts
  const alerts = entries.filter(e => e.issueType || e.remarks).slice(0, 5);
  const alertsBlock = document.getElementById('alerts-block');
  const alertsList  = document.getElementById('alerts-list');
  if (alerts.length > 0) {
    alertsBlock.classList.remove('hidden');
    alertsList.innerHTML = alerts.map(e => `
      <div class="alert-item">
        <span class="alert-date">${formatDate(e.date)}</span>
        <span>${e.issueType ? '<strong>' + e.issueType + '</strong> — ' : ''}${e.remarks || ''}</span>
      </div>
    `).join('');
  } else {
    alertsBlock.classList.add('hidden');
  }

  updateFooterCount();
}

function setBar(id, val, max) {
  const el = document.getElementById(id);
  if (!el || max === 0) return;
  const pct = Math.min((val / max) * 100, 100);
  el.style.width = pct + '%';
  // Color warning
  if (pct >= 100) el.style.background = 'linear-gradient(90deg,#4a9a2e,#2d6b10)';
  else if (pct >= 75) el.style.background = 'linear-gradient(90deg,#c49a1a,#a07810)';
  else el.style.background = 'linear-gradient(90deg,var(--army-green),var(--rust))';
}

// ===== RENDER RECENT ENTRIES =====
function renderRecentEntries(entries) {
  const wrap = document.getElementById('recent-entries');
  if (!entries.length) {
    wrap.innerHTML = '<p class="empty-msg">No entries yet. Use <em>Daily Entry</em> tab to log progress.</p>';
    return;
  }

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Road</th>
          <th>Fmn Cut (km)</th>
          <th>Surfacing (km)</th>
          <th>Perm Wks</th>
          <th>Bridging</th>
          <th>Resurf (km)</th>
          <th>Remarks</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${entries.map(e => `
          <tr>
            <td>${formatDate(e.date)}</td>
            <td>${e.road || '—'}</td>
            <td>${(e.fmn||0).toFixed(2)}</td>
            <td>${(e.surf||0).toFixed(2)}</td>
            <td>${e.perm||0}</td>
            <td>${e.br||0}</td>
            <td>${(e.resf||0).toFixed(2)}</td>
            <td style="max-width:180px;white-space:normal">${e.issueType ? '<strong>' + e.issueType + '</strong>' : ''}${e.remarks ? (e.issueType ? ' — ' : '') + e.remarks : ''}</td>
            <td>${e.issueType ? '<span class="badge-stop">ISSUE</span>' : '<span class="badge-ok">OK</span>'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ===== RENDER HISTORY TABLE =====
function renderHistory() {
  const filterRoad  = document.getElementById('filter-road')?.value || '';
  const filterMonth = document.getElementById('filter-month')?.value || '';
  const entries = getEntries();

  let filtered = entries.filter(e => {
    if (filterRoad  && e.road !== filterRoad) return false;
    if (filterMonth && !e.date.startsWith(filterMonth)) return false;
    return true;
  });

  const wrap = document.getElementById('history-table-wrap');
  if (!filtered.length) {
    wrap.innerHTML = '<p class="empty-msg">No records match the selected filters.</p>';
    return;
  }

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Road</th>
          <th>Fmn Cut (km)</th>
          <th>Surfacing (km)</th>
          <th>Perm Wks</th>
          <th>Bridging</th>
          <th>Resurf (km)</th>
          <th>Exc 20T</th>
          <th>JCB/WL</th>
          <th>HRD</th>
          <th>Tippers</th>
          <th>CPLs</th>
          <th>Issue</th>
          <th>Remarks</th>
          <th>Del</th>
        </tr>
      </thead>
      <tbody>
        ${filtered.map(e => `
          <tr>
            <td>${formatDate(e.date)}</td>
            <td>${e.road || '—'}</td>
            <td>${(e.fmn||0).toFixed(2)}</td>
            <td>${(e.surf||0).toFixed(2)}</td>
            <td>${e.perm||0}</td>
            <td>${e.br||0}</td>
            <td>${(e.resf||0).toFixed(2)}</td>
            <td>${e.plant?.exc20||0}</td>
            <td>${e.plant?.jcb||0}</td>
            <td>${e.plant?.hrd||0}</td>
            <td>${e.plant?.tpr||0}</td>
            <td>${e.plant?.cpl||0}</td>
            <td>${e.issueType ? '<span class="badge-stop">' + e.issueType + '</span>' : '—'}</td>
            <td style="max-width:200px;white-space:normal">${e.remarks||'—'}</td>
            <td><button class="btn-del" onclick="deleteEntry(${e.id})">✕</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ===== DELETE ENTRY =====
function deleteEntry(id) {
  if (!confirm('Delete this entry?')) return;
  const entries = getEntries().filter(e => e.id !== id);
  saveEntries(entries);
  updateDashboard();
  renderHistory();
  showToast('Entry deleted.');
}

// ===== EXPORT CSV =====
function exportCSV() {
  const entries = getEntries();
  if (!entries.length) { showToast('No records to export.', true); return; }

  const headers = ['Date','Road','Fmn_Cut_km','Surfacing_km','Perm_Wks','Bridging','Resurfacing_km',
                   'Exc_20T','JCB_WL','HRD','Tippers','CPLs','Issue_Type','Remarks'];
  const rows = entries.map(e => [
    e.date, e.road,
    (e.fmn||0).toFixed(2), (e.surf||0).toFixed(2),
    e.perm||0, e.br||0, (e.resf||0).toFixed(2),
    e.plant?.exc20||0, e.plant?.jcb||0, e.plant?.hrd||0, e.plant?.tpr||0, e.plant?.cpl||0,
    e.issueType||'', (e.remarks||'').replace(/,/g, ';')
  ]);

  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `ARUNANK_Records_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported!');
}

// ===== SAVE / LOAD TARGETS =====
function saveTargets() {
  const t = {
    fmn:  parseFloat(document.getElementById('st-fmn').value) || DEFAULT_TARGETS.fmn,
    surf: parseFloat(document.getElementById('st-surf').value) || DEFAULT_TARGETS.surf,
    resf: parseFloat(document.getElementById('st-resf').value) || DEFAULT_TARGETS.resf
  };
  setTargets(t);
  updateDashboard();
  showToast('Targets updated!');
}

function loadTargetInputs() {
  const t = getTargets();
  document.getElementById('st-fmn').value  = t.fmn;
  document.getElementById('st-surf').value = t.surf;
  document.getElementById('st-resf').value = t.resf;
}

// ===== HELPERS =====
function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function updateFooterCount() {
  const n = getEntries().length;
  document.getElementById('footer-count').textContent = n + ' record' + (n !== 1 ? 's' : '');
}

function showToast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden', 'error');
  if (isError) t.classList.add('error');
  setTimeout(() => t.classList.add('hidden'), 3000);
}
