  const STORE_KEY = 'asset_dispatches_standalone_v1';
  let entries = [];
  try { entries = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch(e) { entries = []; }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(entries));
      document.getElementById('last-updated').textContent = new Date().toLocaleString();
    } catch(e) {}
  }

  function badgeClass(t) { return {Laptop:'b-laptop',Tablet:'b-tablet',Phone:'b-phone',Other:'b-other'}[t]||'b-other'; }
  function statusClass(s) { return {'In use':'s-out','Returned':'s-returned','Lost':'s-lost'}[s]||'s-out'; }
  function fmt(d) { if(!d) return ''; const [y,m,dd]=d.split('-'); return `${dd}/${m}/${y}`; }

  function clearAlerts() {
    ['alert-empty','alert-serial','alert-person'].forEach(id => document.getElementById(id).style.display='none');
    document.getElementById('btn-force').style.display = 'none';
    document.getElementById('f-serial').classList.remove('err-field');
  }

  function getForm() {
    return {
      date:     document.getElementById('f-date').value,
      name:     document.getElementById('f-name').value.trim(),
      asset:    document.getElementById('f-asset').value,
      model:    document.getElementById('f-model').value.trim(),
      serial:   document.getElementById('f-serial').value.trim(),
      status:   document.getElementById('f-status').value,
      location: document.getElementById('f-location').value.trim()
    };
  }

  function saveEntry(force) {
    clearAlerts();
    const v = getForm();

    if (!v.date || !v.name || !v.asset || !v.model || !v.location) {
      document.getElementById('alert-empty').style.display = 'block';
      return;
    }

    if (v.serial) {
      const match = entries.find(e => e.serial && e.serial.toLowerCase() === v.serial.toLowerCase());
      if (match) {
        document.getElementById('alert-serial').style.display = 'block';
        document.getElementById('f-serial').classList.add('err-field');
        render(match.id);
        return;
      }
    }

    if (!force) {
      const pm = entries.find(e =>
        e.name.toLowerCase() === v.name.toLowerCase() &&
        e.asset === v.asset &&
        e.status === 'In use'
      );
      if (pm) {
        document.getElementById('warn-msg').textContent =
          `${v.name} already has a ${v.asset} marked as "In use" (${pm.model}, sent to ${pm.location} on ${fmt(pm.date)})`;
        document.getElementById('alert-person').style.display = 'block';
        document.getElementById('btn-force').style.display = 'inline-block';
        return;
      }
    }

    entries.unshift({ ...v, id: Date.now() });
    persist(); clearForm(); render();
  }

  function del(idx) {
    if (confirm('Remove this dispatch record?')) { entries.splice(idx,1); persist(); render(); }
  }

  function updateStatus(idx, val) {
    entries[idx].status = val; persist(); render();
  }

  function clearForm() {
    ['f-name','f-model','f-serial','f-location'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('f-asset').value = '';
    document.getElementById('f-status').value = 'In use';
    document.getElementById('f-date').valueAsDate = new Date();
    clearAlerts();
  }

  function updateStats() {
    document.getElementById('s-total').textContent  = entries.length;
    document.getElementById('s-laptop').textContent = entries.filter(e=>e.asset==='Laptop').length;
    document.getElementById('s-tablet').textContent = entries.filter(e=>e.asset==='Tablet').length;
    document.getElementById('s-phone').textContent  = entries.filter(e=>e.asset==='Phone').length;
    document.getElementById('s-out').textContent    = entries.filter(e=>e.status==='In use').length;
    document.getElementById('s-ret').textContent    = entries.filter(e=>e.status==='Returned').length;
    document.getElementById('s-lost').textContent   = entries.filter(e=>e.status==='Lost').length;
  }

  function render(highlightId) {
    const q  = document.getElementById('search').value.toLowerCase();
    const ft = document.getElementById('f-type').value;
    const fs = document.getElementById('f-sf').value;
    const filtered = entries.filter(e => {
      const mq = !q || [e.name,e.location,e.model,e.serial].some(v=>(v||'').toLowerCase().includes(q));
      return mq && (!ft||e.asset===ft) && (!fs||e.status===fs);
    });

    const tbody = document.getElementById('tbl-body');
    document.getElementById('empty').style.display = filtered.length ? 'none' : 'block';

    tbody.innerHTML = filtered.map(e => {
      const ri = entries.indexOf(e);
      const hl = highlightId && e.id === highlightId ? ' dup-row' : '';
      return `<tr class="${hl}" id="row-${e.id}">
        <td style="white-space:nowrap">${fmt(e.date)}</td>
        <td><strong>${e.name}</strong></td>
        <td><span class="badge ${badgeClass(e.asset)}">${e.asset}</span></td>
        <td>${e.model}</td>
        <td class="mono">${e.serial||'—'}</td>
        <td style="color:var(--text-muted)">${e.location}</td>
        <td>
          <select class="s-select ${statusClass(e.status)}" onchange="updateStatus(${ri},this.value)">
            <option ${e.status==='In use'?'selected':''}>In use</option>
            <option ${e.status==='Returned'?'selected':''}>Returned</option>
            <option ${e.status==='Lost'?'selected':''}>Lost</option>
          </select>
        </td>
        <td><button class="del-btn" onclick="del(${ri})" title="Delete">✕</button></td>
      </tr>`;
    }).join('');

    if (highlightId) {
      setTimeout(() => {
        const el = document.getElementById(`row-${highlightId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
    updateStats();
  }

  document.getElementById('f-date').valueAsDate = new Date();
  if (entries.length) document.getElementById('last-updated').textContent = new Date().toLocaleString();
  render();

  function exportCSV() {
    const q  = document.getElementById('search').value.toLowerCase();
    const ft = document.getElementById('f-type').value;
    const fs = document.getElementById('f-sf').value;
    const rows = entries.filter(e => {
      const mq = !q || [e.name,e.location,e.model,e.serial].some(v=>(v||'').toLowerCase().includes(q));
      return mq && (!ft||e.asset===ft) && (!fs||e.status===fs);
    });
    const header = ['Date','Person','Asset Type','Model / Name','Serial / Tag','Location','Status'];
    const csv = [header, ...rows.map(e=>[fmt(e.date),e.name,e.asset,e.model,e.serial||'',e.location,e.status])]
      .map(r => r.map(c => `"${(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `asset_dispatch_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  }
