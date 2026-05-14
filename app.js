/* ============================================================
   SECUREDATA — app.js
   Interactividad para los 3 tutoriales
   ============================================================ */

/* ---- Navbar scroll effect ---- */
window.addEventListener('scroll', () => {
  const nav = document.getElementById('mainNav');
  if (window.scrollY > 50) {
    nav.style.borderBottomColor = 'rgba(255,255,255,0.12)';
  } else {
    nav.style.borderBottomColor = 'rgba(255,255,255,0.07)';
  }
});

/* ============================================================
   TUTORIAL 1 — Simulador de permisos
   ============================================================ */

let selectedUser = 'auditor';

document.querySelectorAll('.user-btn[data-user]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.user-btn[data-user]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedUser = btn.dataset.user;

    const terminal = document.getElementById('terminal1');
    terminal.innerHTML = `
      <div class="term-prompt">$ whoami</div>
      <div class="term-line">${selectedUser}</div>
      <div class="term-prompt" style="margin-top:0.5rem">$ ls /datos_financieros</div>
      <div class="term-hint">Presiona "Intentar acceso" para continuar...</div>
    `;
  });
});

function simulateAccess() {
  const terminal = document.getElementById('terminal1');
  const userMap = {
    auditor:       { access: 'full',  group: 'finanzas', role: 'propietario' },
    finanzas_user: { access: 'read',  group: 'finanzas', role: 'miembro del grupo' },
    invitado:      { access: 'none',  group: 'otros',    role: 'sin privilegios' },
    root:          { access: 'full',  group: 'root',     role: 'superusuario' }
  };

  const user = userMap[selectedUser];
  const timestamp = new Date().toLocaleTimeString('es-MX', { hour12: false });

  let output = `<div class="term-prompt">$ whoami</div>
<div class="term-line">${selectedUser}</div>
<div class="term-prompt" style="margin-top:0.5rem">$ ls /datos_financieros</div>`;

  if (user.access === 'full') {
    output += `
<div class="term-success">balance_2024.xlsx  facturas/  reportes/  auditoria.log</div>
<div class="term-prompt" style="margin-top:0.5rem">$ cat /datos_financieros/auditoria.log</div>
<div class="term-success">[${timestamp}] ACCESO CONCEDIDO · usuario: ${selectedUser} · rol: ${user.role}</div>
<div class="term-line" style="margin-top:0.5rem;color:#555"># Registro guardado en /var/log/audit/audit.log</div>`;
  } else if (user.access === 'read') {
    output += `
<div class="term-success">balance_2024.xlsx  facturas/  reportes/  auditoria.log</div>
<div class="term-prompt" style="margin-top:0.5rem">$ touch /datos_financieros/nuevo.txt</div>
<div class="term-error">touch: no se puede crear '/datos_financieros/nuevo.txt': Permiso denegado</div>
<div class="term-line" style="margin-top:0.5rem;color:#555"># Rol: ${user.role} — permisos r-x (solo lectura + ejecución)</div>`;
  } else {
    output += `
<div class="term-error">ls: no se puede abrir el directorio '/datos_financieros': Permiso denegado</div>
<div class="term-line" style="margin-top:0.5rem">[AUDIT] [${timestamp}] ACCESO DENEGADO · usuario: ${selectedUser} · recurso: /datos_financieros</div>
<div class="term-line" style="color:#555"># Principio de Mínimo Privilegio aplicado correctamente. ✓</div>`;
  }

  terminal.innerHTML = output;

  /* Highlight perms */
  document.querySelectorAll('.perm-block').forEach(b => b.style.opacity = '0.4');
  if (user.access === 'full') {
    const target = selectedUser === 'root'
      ? document.querySelector('.perm-owner')
      : document.querySelector('.perm-owner');
    if (target) target.style.opacity = '1';
  } else if (user.access === 'read') {
    const grp = document.querySelector('.perm-group');
    if (grp) grp.style.opacity = '1';
  } else {
    const oth = document.querySelector('.perm-other');
    if (oth) oth.style.opacity = '1';
  }
  setTimeout(() => {
    document.querySelectorAll('.perm-block').forEach(b => b.style.opacity = '1');
  }, 3000);
}

/* ============================================================
   TUTORIAL 2 — Simulador de borrado seguro
   ============================================================ */

const SECTORS = 48;
let deleteMethod = 'rm';
let simRunning = false;

/* Init disk grid */
function initDisk() {
  const grid = document.getElementById('diskGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < SECTORS; i++) {
    const s = document.createElement('div');
    s.className = 'disk-sector data';
    s.id = `sector-${i}`;
    s.title = `Sector ${i}`;
    grid.appendChild(s);
  }
}

initDisk();

function selectDeleteMethod(method) {
  deleteMethod = method;
  document.getElementById('btn-rm').classList.toggle('active', method === 'rm');
  document.getElementById('btn-shred').classList.toggle('active', method === 'shred');
}

async function startShredSim() {
  if (simRunning) return;
  simRunning = true;

  initDisk();
  const terminal = document.getElementById('terminal2');
  const progress = document.getElementById('shredProgress');
  const fill = document.getElementById('progressFill');
  const label = document.getElementById('progressLabel');

  if (deleteMethod === 'rm') {
    /* Simulate simple rm — only removes file reference, data remains */
    terminal.innerHTML = `
<div class="term-prompt">$ rm secretos.txt</div>
<div class="term-line">$</div>
<div class="term-hint" style="margin-top:0.5rem"># Referencia del archivo eliminada</div>
<div class="term-hint"># ⚠ Los datos SIGUEN en el disco físico (sectores sin sobrescribir)</div>`;

    /* Mark as "deleted ref" but data still there visually */
    await sleep(400);
    for (let i = 0; i < SECTORS; i++) {
      const s = document.getElementById(`sector-${i}`);
      s.className = 'disk-sector deleted-ref';
      await sleep(18);
    }

    terminal.innerHTML += `
<div class="term-error" style="margin-top:0.75rem">⚠ Recuperación posible con herramientas forenses (e.g. foremost, photorec)</div>`;

  } else {
    /* shred -u -z -n 3 */
    progress.style.display = 'block';
    const passes = [
      { label: 'Pasada 1/3 — patrón aleatorio', color: '#ff7f00' },
      { label: 'Pasada 2/3 — patrón aleatorio', color: '#e040fb' },
      { label: 'Pasada 3/3 — patrón aleatorio', color: '#ff4f6d' },
      { label: 'Pasada final — relleno de ceros (-z)', color: '#00e5a0' },
    ];

    const randomColors = ['#ff7f00','#e040fb','#ff4f6d','#0077ff','#ff6b6b','#ffd700'];

    for (let p = 0; p < passes.length; p++) {
      const pass = passes[p];
      label.textContent = pass.label;
      terminal.innerHTML = `
<div class="term-prompt">$ shred -u -z -v -n 3 secretos.txt</div>
<div class="term-cmd">shred: secretos.txt: ${pass.label.replace('Pasada', 'pass').toLowerCase()}</div>`;

      for (let i = 0; i < SECTORS; i++) {
        const s = document.getElementById(`sector-${i}`);
        s.className = 'disk-sector wiping';
        s.style.background = pass.color;
        s.style.borderColor = pass.color;
        await sleep(25);
        const pct = ((p * SECTORS + i + 1) / (passes.length * SECTORS)) * 100;
        fill.style.width = pct.toFixed(1) + '%';
      }

      if (p === passes.length - 1) {
        /* zeros pass */
        document.querySelectorAll('.disk-sector').forEach(s => {
          s.className = 'disk-sector zeros';
          s.style.background = '';
          s.style.borderColor = '';
        });
      }
    }

    /* Delete file reference */
    label.textContent = 'Eliminando referencia del sistema de archivos (-u)...';
    await sleep(500);
    for (let i = 0; i < SECTORS; i++) {
      const s = document.getElementById(`sector-${i}`);
      s.className = 'disk-sector empty';
      await sleep(15);
    }
    fill.style.width = '100%';
    label.textContent = '✓ Borrado seguro completado';

    terminal.innerHTML += `
<div class="term-success" style="margin-top:0.5rem">shred: secretos.txt: eliminado</div>
<div class="term-line" style="margin-top:0.5rem;color:#555"># 3 pasadas de sobrescritura + relleno de ceros + referencia eliminada</div>
<div class="term-success"># Recuperación forense: prácticamente imposible ✓</div>`;
  }

  simRunning = false;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ============================================================
   TUTORIAL 3 — Simulador DLP drag & drop
   ============================================================ */

const fileData = {
  file1: { name: 'Menú de la cafetería', correct: 'publico',       icon: '📄' },
  file2: { name: 'Reporte ventas (tarjetas crédito)', correct: 'restringido', icon: '📊' },
  file3: { name: 'Código fuente interno', correct: 'confidencial', icon: '💻' }
};

let draggedId = null;

function dragStart(e) {
  draggedId = e.target.id || e.target.closest('.dlp-file').id;
  e.dataTransfer.setData('text/plain', draggedId);
}

function allowDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

document.querySelectorAll('.dlp-cat').forEach(cat => {
  cat.addEventListener('dragleave', () => cat.classList.remove('drag-over'));
});

function drop(e) {
  e.preventDefault();
  const cat = e.currentTarget;
  cat.classList.remove('drag-over');
  const fileId = e.dataTransfer.getData('text/plain') || draggedId;
  if (!fileId) return;

  const file = document.getElementById(fileId);
  if (!file) return;

  const catName = cat.dataset.cat;
  const dropZone = document.getElementById(`dropped-${catName}`);

  /* Check if already placed somewhere and remove */
  document.querySelectorAll('.cat-files').forEach(cf => {
    const existing = cf.querySelector(`[data-fileid="${fileId}"]`);
    if (existing) existing.remove();
  });

  /* Create badge */
  const badge = document.createElement('div');
  badge.className = 'dropped-file-badge';
  badge.dataset.fileid = fileId;
  badge.innerHTML = `${fileData[fileId].icon} ${fileData[fileId].name}`;
  dropZone.appendChild(badge);

  /* Hide original */
  file.style.opacity = '0.4';
  file.style.pointerEvents = 'none';

  /* Update drop zone hint */
  const hint = cat.querySelector('.cat-drop-zone');
  if (hint) hint.style.display = 'none';
}

function sendEmail() {
  const result = document.getElementById('dlpResult');
  result.style.display = 'block';

  /* Check each file's placement */
  let score = 0;
  let details = [];
  let blocked = false;

  for (const [id, data] of Object.entries(fileData)) {
    let placed = null;
    document.querySelectorAll('.cat-files').forEach(cf => {
      if (cf.querySelector(`[data-fileid="${id}"]`)) {
        placed = cf.id.replace('dropped-', '');
      }
    });

    if (!placed) {
      details.push(`⚠ "${data.name}" no fue clasificado.`);
      continue;
    }

    if (placed === data.correct) {
      score++;
      details.push(`✓ "${data.name}" → clasificación correcta (${placed})`);
    } else {
      details.push(`✗ "${data.name}" → clasificación incorrecta. Debería ser: ${data.correct}`);
    }

    if (id === 'file2' && placed !== 'publico') {
      blocked = true;
    }
  }

  let blockedMsg = '';
  if (blocked || score < 3) {
    if (document.querySelector('[data-fileid="file2"]')) {
      blockedMsg = `
<div style="background:rgba(255,60,60,0.15);border:1px solid rgba(255,60,60,0.4);border-radius:8px;padding:1rem;margin-bottom:1rem;font-family:var(--mono);font-size:0.82rem;color:#ff6b6b">
  🛑 <strong>ALERTA DLP:</strong> Intento de exfiltración de datos financieros detectado y bloqueado en tránsito.<br>
  Archivo: ventas_Q3_cc.xlsx — Contiene datos de tarjetas de crédito (PCI-DSS Nivel 1)
</div>`;
    }
  }

  const allCorrect = score === 3;
  result.className = 'dlp-result ' + (allCorrect ? 'success' : (score >= 1 ? 'partial' : 'blocked'));

  result.innerHTML = blockedMsg + `
<strong>${allCorrect ? '✅ ¡Excelente! Clasificación perfecta.' : score + '/3 archivos clasificados correctamente.'}</strong><br><br>
${details.map(d => `<div>${d}</div>`).join('')}
${allCorrect ? '<br><div style="color:var(--accent);font-family:var(--mono);font-size:0.8rem">Sistema DLP: correo procesado y enviado de forma segura.</div>' : ''}`;
}

function resetDLP() {
  /* Restore files */
  Object.keys(fileData).forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.opacity = '1';
      el.style.pointerEvents = '';
    }
  });

  /* Clear drop zones */
  document.querySelectorAll('.cat-files').forEach(cf => cf.innerHTML = '');
  document.querySelectorAll('.cat-drop-zone').forEach(dz => dz.style.display = '');

  const result = document.getElementById('dlpResult');
  result.style.display = 'none';
  result.innerHTML = '';
}
