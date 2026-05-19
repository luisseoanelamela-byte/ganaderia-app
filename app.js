// ==================== DATA STORE ====================
const STORAGE_KEYS = {
    vacas: 'ganaderia_vacas',
    produccion: 'ganaderia_produccion',
    partos: 'ganaderia_partos',
    sanidad: 'ganaderia_sanidad',
    gastos: 'ganaderia_gastos',
    ingresos: 'ganaderia_ingresos',
    eventos: 'ganaderia_eventos'
};

let data = {
    vacas: loadData(STORAGE_KEYS.vacas),
    produccion: loadData(STORAGE_KEYS.produccion),
    partos: loadData(STORAGE_KEYS.partos),
    sanidad: loadData(STORAGE_KEYS.sanidad),
    gastos: loadData(STORAGE_KEYS.gastos),
    ingresos: loadData(STORAGE_KEYS.ingresos),
    eventos: loadData(STORAGE_KEYS.eventos)
};

let charts = {};
let editingVacaId = null;

function loadData(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
}

function saveData(key) {
    localStorage.setItem(key, JSON.stringify(data[key]));
}

function saveAll() {
    Object.keys(STORAGE_KEYS).forEach(k => saveData(k));
}

// ==================== NOTIFICATIONS ====================
function notify(message, type = 'success') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.className = `notification ${type}`;
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}

// ==================== DATE HELPERS ====================
function today() { return new Date().toISOString().split('T')[0]; }
function currentMonth() { return new Date().getMonth(); }
function currentYear() { return new Date().getFullYear(); }

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatCurrency(n) {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);
}

function getMonthName(m) {
    return ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][m] || '';
}

// ==================== NAVIGATION ====================
const navLinks = document.querySelectorAll('.nav-links li');
const sections = document.querySelectorAll('.section');
const pageTitle = document.getElementById('pageTitle');

const sectionTitles = {
    dashboard: 'Dashboard',
    vacas: 'Gestión del Rebaño',
    produccion: 'Registro de Producción',
    partos: 'Control de Partos',
    sanidad: 'Historial Sanitario',
    gastos: 'Control de Gastos',
    ingresos: 'Control de Ingresos',
    calendario: 'Calendario de Eventos',
    ranking: 'Ranking de Producción',
    informes: 'Informes y Balance'
};

function navigateTo(section) {
    navLinks.forEach(l => l.classList.remove('active'));
    sections.forEach(s => s.classList.remove('active'));

    const link = document.querySelector(`.nav-links li[data-section="${section}"]`);
    if (link) link.classList.add('active');

    const sec = document.getElementById(section);
    if (sec) sec.classList.add('active');

    pageTitle.textContent = sectionTitles[section] || section;

    if (section === 'dashboard') renderDashboard();
    if (section === 'vacas') renderVacas();
    if (section === 'produccion') { renderProduccion(); updateProdResumen(); }
    if (section === 'partos') { renderPartos(); updatePartosResumen(); }
    if (section === 'sanidad') { renderSanidad(); updateSanidadResumen(); }
    if (section === 'gastos') { renderGastos(); updateGastosResumen(); }
    if (section === 'ingresos') { renderIngresos(); updateIngresosResumen(); }
    if (section === 'calendario') renderCalendario();
    if (section === 'ranking') renderRanking();
    if (section === 'informes') initInformeAnios();
}

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(link.dataset.section);
    });
});

// Sidebar toggle
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

function openSidebar() {
    sidebar.classList.add('mobile-open');
    sidebarOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSidebar() {
    sidebar.classList.remove('mobile-open');
    sidebarOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

menuToggle.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
        if (sidebar.classList.contains('mobile-open')) {
            closeSidebar();
        } else {
            openSidebar();
        }
    } else {
        sidebar.classList.toggle('collapsed');
    }
});

sidebarOverlay.addEventListener('click', closeSidebar);

// Close sidebar when clicking nav link on mobile
document.querySelectorAll('.nav-links li a').forEach(link => {
    link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            closeSidebar();
        }
    });
});

// Close sidebar on resize to desktop
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
        closeSidebar();
    }
});

// ==================== THEME ====================
const btnTheme = document.getElementById('btnTheme');
const savedTheme = localStorage.getItem('ganaderia_theme');
if (savedTheme === 'dark') {
    document.body.classList.add('dark');
    btnTheme.textContent = '☀️';
}

btnTheme.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('ganaderia_theme', isDark ? 'dark' : 'light');
    btnTheme.textContent = isDark ? '☀️' : '🌙';
    renderDashboard();
});

// ==================== DATE DISPLAY ====================
document.getElementById('currentDate').textContent = new Date().toLocaleDateString('es-ES', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

// ==================== VACAS ====================
const modalVaca = document.getElementById('modalVaca');
const vacaForm = document.getElementById('vacaForm');

document.getElementById('btnAddVaca').addEventListener('click', () => {
    editingVacaId = null;
    document.getElementById('modalTitle').textContent = 'Añadir Vaca';
    vacaForm.reset();
    document.getElementById('vacaId').value = '';
    document.getElementById('vacaPartos').value = '0';
    modalVaca.classList.add('active');
});

document.getElementById('modalClose').addEventListener('click', () => modalVaca.classList.remove('active'));
document.getElementById('cancelVaca').addEventListener('click', () => modalVaca.classList.remove('active'));

vacaForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const vaca = {
        id: document.getElementById('vacaId').value || Date.now().toString(),
        numero: document.getElementById('vacaNumero').value,
        nombre: document.getElementById('vacaNombre').value,
        raza: document.getElementById('vacaRaza').value,
        fechaNac: document.getElementById('vacaFechaNac').value,
        estado: document.getElementById('vacaEstado').value,
        partos: parseInt(document.getElementById('vacaPartos').value) || 0,
        peso: document.getElementById('vacaPeso').value,
        notas: document.getElementById('vacaNotas').value
    };

    if (editingVacaId) {
        const idx = data.vacas.findIndex(v => v.id === editingVacaId);
        if (idx !== -1) data.vacas[idx] = vaca;
    } else {
        data.vacas.push(vaca);
    }

    saveData('vacas');
    renderVacas();
    modalVaca.classList.remove('active');
    notify(editingVacaId ? 'Vaca actualizada' : 'Vaca añadida');
});

function renderVacas() {
    const grid = document.getElementById('vacasGrid');
    const search = (document.getElementById('searchVaca')?.value || '').toLowerCase();
    const filterEstado = document.getElementById('filterEstado')?.value || '';

    let filtered = data.vacas.filter(v => {
        const matchSearch = !search || v.nombre.toLowerCase().includes(search) || v.numero.toLowerCase().includes(search);
        const matchEstado = !filterEstado || v.estado === filterEstado;
        return matchSearch && matchEstado;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="text-align:center; color:var(--text-secondary); padding:40px; grid-column:1/-1;">No hay vacas registradas</p>';
        return;
    }

    grid.innerHTML = filtered.map(v => `
        <div class="vaca-card estado-${v.estado}" onclick="showDetalleVaca('${v.id}')">
            <div class="vaca-card-header">
                <h4>${v.nombre || v.numero}</h4>
                <span class="estado-badge">${getEstadoLabel(v.estado)}</span>
            </div>
            <div class="vaca-card-body">
                <div>Nº: <strong>${v.numero}</strong></div>
                <div>Raza: <strong>${getRazaLabel(v.raza)}</strong></div>
                ${v.peso ? `<div>Peso: <strong>${v.peso} kg</strong></div>` : ''}
                <div>Partos: <strong>${v.partos}</strong></div>
            </div>
            <div class="vaca-card-actions" onclick="event.stopPropagation()">
                <button class="btn-detail btn-sm" onclick="showDetalleVaca('${v.id}')">📋 Detalle</button>
                <button class="btn-edit btn-sm" onclick="editVaca('${v.id}')">✏️ Editar</button>
                <button class="btn-delete btn-sm" onclick="deleteVaca('${v.id}')">🗑️</button>
            </div>
        </div>
    `).join('');
}

function getEstadoLabel(estado) {
    const labels = { 'ordeño': 'En ordeño', 'seca': 'Seca', 'gestante': 'Gestante', 'ternera': 'Ternera', 'baja': 'Baja' };
    return labels[estado] || estado;
}

function getRazaLabel(raza) {
    const labels = { 'frisona': 'Frisona', 'rubia-gallega': 'Rubia Gallega', 'asturiana': 'Asturiana', 'jersey': 'Jersey', 'parda-alpina': 'Parda Alpina', 'otra': 'Otra' };
    return labels[raza] || raza;
}

function editVaca(id) {
    const v = data.vacas.find(v => v.id === id);
    if (!v) return;

    editingVacaId = id;
    document.getElementById('modalTitle').textContent = 'Editar Vaca';
    document.getElementById('vacaId').value = v.id;
    document.getElementById('vacaNumero').value = v.numero;
    document.getElementById('vacaNombre').value = v.nombre;
    document.getElementById('vacaRaza').value = v.raza;
    document.getElementById('vacaFechaNac').value = v.fechaNac || '';
    document.getElementById('vacaEstado').value = v.estado;
    document.getElementById('vacaPartos').value = v.partos;
    document.getElementById('vacaPeso').value = v.peso || '';
    document.getElementById('vacaNotas').value = v.notas || '';
    modalVaca.classList.add('active');
}

function deleteVaca(id) {
    if (!confirm('¿Eliminar esta vaca y todos sus registros asociados?')) return;

    const v = data.vacas.find(v => v.id === id);
    data.vacas = data.vacas.filter(v => v.id !== id);
    if (v) {
        data.produccion = data.produccion.filter(p => p.vacaId !== id);
        data.partos = data.partos.filter(p => p.vacaId !== id);
        data.sanidad = data.sanidad.filter(p => p.vacaId !== id);
        data.eventos = data.eventos.filter(e => e.vacaId !== id);
    }
    saveAll();
    renderVacas();
    notify('Vaca eliminada');
}

function showDetalleVaca(id) {
    const v = data.vacas.find(v => v.id === id);
    if (!v) return;

    const prodVaca = data.produccion.filter(p => p.vacaId === id);
    const partosVaca = data.partos.filter(p => p.vacaId === id);
    const sanidadVaca = data.sanidad.filter(p => p.vacaId === id);
    const totalLeche = prodVaca.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);

    const content = document.getElementById('detalleVacaContent');
    content.innerHTML = `
        <div class="detalle-header">
            <h3>${v.nombre || v.numero} (${v.numero})</h3>
            <span class="estado-badge" style="font-size:0.9rem; padding:5px 12px;">${getEstadoLabel(v.estado)}</span>
        </div>
        <div class="detalle-info">
            <div class="detalle-info-item"><label>Raza</label><span>${getRazaLabel(v.raza)}</span></div>
            <div class="detalle-info-item"><label>Fecha Nac.</label><span>${formatDate(v.fechaNac)}</span></div>
            <div class="detalle-info-item"><label>Peso</label><span>${v.peso ? v.peso + ' kg' : '-'}</span></div>
            <div class="detalle-info-item"><label>Nº Partos</label><span>${v.partos}</span></div>
            <div class="detalle-info-item"><label>Total Leche</label><span>${totalLeche.toFixed(1)} L</span></div>
            <div class="detalle-info-item"><label>Registros Prod.</label><span>${prodVaca.length}</span></div>
        </div>
        ${v.notas ? `<div style="margin-bottom:20px; padding:10px; background:var(--bg-input); border-radius:8px;"><strong>Notas:</strong> ${v.notas}</div>` : ''}
        <div class="detalle-tabs">
            <button class="detalle-tab active" onclick="showDetalleTab('prod', '${id}')">Producción</button>
            <button class="detalle-tab" onclick="showDetalleTab('partos', '${id}')">Partos</button>
            <button class="detalle-tab" onclick="showDetalleTab('sanidad', '${id}')">Sanidad</button>
        </div>
        <div id="detalleTabContent">
            <div class="detalle-tab-content active" id="tab-prod">
                ${prodVaca.length ? `<table class="data-table"><thead><tr><th>Fecha</th><th>Mañana</th><th>Tarde</th><th>Total</th></tr></thead><tbody>
                    ${prodVaca.map(p => `<tr><td>${formatDate(p.fecha)}</td><td>${p.manana || 0}</td><td>${p.tarde || 0}</td><td>${p.total || 0} L</td></tr>`).join('')}
                </tbody></table>` : '<p style="padding:20px; color:var(--text-secondary);">Sin registros de producción</p>'}
            </div>
            <div class="detalle-tab-content" id="tab-partos">
                ${partosVaca.length ? `<table class="data-table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Cría</th><th>Peso</th></tr></thead><tbody>
                    ${partosVaca.map(p => `<tr><td>${formatDate(p.fecha)}</td><td>${p.tipo}</td><td>${p.cria}</td><td>${p.pesoCria || '-'} kg</td></tr>`).join('')}
                </tbody></table>` : '<p style="padding:20px; color:var(--text-secondary);">Sin registros de partos</p>'}
            </div>
            <div class="detalle-tab-content" id="tab-sanidad">
                ${sanidadVaca.length ? `<table class="data-table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Coste</th></tr></thead><tbody>
                    ${sanidadVaca.map(p => `<tr><td>${formatDate(p.fecha)}</td><td>${p.tipo}</td><td>${p.producto || '-'}</td><td>${formatCurrency(p.coste)}</td></tr>`).join('')}
                </tbody></table>` : '<p style="padding:20px; color:var(--text-secondary);">Sin registros sanitarios</p>'}
            </div>
        </div>
    `;

    document.getElementById('modalDetalleVaca').classList.add('active');
}

function showDetalleTab(tab, vacaId) {
    document.querySelectorAll('.detalle-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.detalle-tab-content').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
}

document.getElementById('modalDetalleClose').addEventListener('click', () => {
    document.getElementById('modalDetalleVaca').classList.remove('active');
});

document.getElementById('searchVaca').addEventListener('input', renderVacas);
document.getElementById('filterEstado').addEventListener('change', renderVacas);

// ==================== PRODUCCIÓN ====================
const prodFormContainer = document.getElementById('produccionFormContainer');

document.getElementById('btnAddProduccion').addEventListener('click', () => {
    prodFormContainer.style.display = prodFormContainer.style.display === 'none' ? 'block' : 'none';
    if (prodFormContainer.style.display === 'block') {
        populateVacaSelect('prodVaca');
        document.getElementById('prodFecha').value = today();
    }
});

document.getElementById('cancelProduccion').addEventListener('click', () => {
    prodFormContainer.style.display = 'none';
    document.getElementById('produccionForm').reset();
});

document.getElementById('prodManana').addEventListener('input', calcProdTotal);
document.getElementById('prodTarde').addEventListener('input', calcProdTotal);

function calcProdTotal() {
    const m = parseFloat(document.getElementById('prodManana').value) || 0;
    const t = parseFloat(document.getElementById('prodTarde').value) || 0;
    document.getElementById('prodTotal').value = (m + t).toFixed(1);
}

document.getElementById('produccionForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const vacaId = document.getElementById('prodVaca').value;
    const vaca = data.vacas.find(v => v.id === vacaId);

    data.produccion.push({
        id: Date.now().toString(),
        vacaId: vacaId,
        vacaNombre: vaca ? vaca.nombre || vaca.numero : '',
        fecha: document.getElementById('prodFecha').value,
        manana: document.getElementById('prodManana').value,
        tarde: document.getElementById('prodTarde').value,
        total: document.getElementById('prodTotal').value,
        notas: document.getElementById('prodNotas').value
    });

    saveData('produccion');
    renderProduccion();
    updateProdResumen();
    document.getElementById('produccionForm').reset();
    document.getElementById('prodFecha').value = today();
    notify('Producción registrada');
});

function renderProduccion() {
    const tbody = document.getElementById('produccionBody');
    const sorted = [...data.produccion].sort((a, b) => b.fecha.localeCompare(a.fecha));

    tbody.innerHTML = sorted.map(p => `
        <tr>
            <td>${formatDate(p.fecha)}</td>
            <td>${p.vacaNombre}</td>
            <td>${p.manana || 0}</td>
            <td>${p.tarde || 0}</td>
            <td><strong>${p.total || 0} L</strong></td>
            <td>${p.notas || '-'}</td>
            <td class="acciones-cell">
                <button class="btn-delete btn-sm" onclick="deleteProduccion('${p.id}')">🗑️</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text-secondary);">Sin registros</td></tr>';
}

function deleteProduccion(id) {
    data.produccion = data.produccion.filter(p => p.id !== id);
    saveData('produccion');
    renderProduccion();
    updateProdResumen();
    notify('Registro eliminado');
}

function updateProdResumen() {
    const t = today();
    const hoy = data.produccion.filter(p => p.fecha === t);
    const totalHoy = hoy.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);
    const vacasHoy = new Set(hoy.map(p => p.vacaId)).size;

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const semana = data.produccion.filter(p => new Date(p.fecha) >= startOfWeek);
    const totalSemana = semana.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);

    const mes = data.produccion.filter(p => {
        const d = new Date(p.fecha);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const totalMes = mes.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);

    document.getElementById('prodTotalHoy').textContent = totalHoy.toFixed(1) + ' L';
    document.getElementById('prodMediaHoy').textContent = vacasHoy ? (totalHoy / vacasHoy).toFixed(1) + ' L' : '0 L';
    document.getElementById('prodTotalSemana').textContent = totalSemana.toFixed(1) + ' L';
    document.getElementById('prodTotalMes').textContent = totalMes.toFixed(1) + ' L';
}

// ==================== PARTOS ====================
const partosFormContainer = document.getElementById('partosFormContainer');

document.getElementById('btnAddParto').addEventListener('click', () => {
    partosFormContainer.style.display = partosFormContainer.style.display === 'none' ? 'block' : 'none';
    if (partosFormContainer.style.display === 'block') {
        populateVacaSelect('partoVaca');
        document.getElementById('partoFecha').value = today();
    }
});

document.getElementById('cancelParto').addEventListener('click', () => {
    partosFormContainer.style.display = 'none';
    document.getElementById('partoForm').reset();
});

document.getElementById('partoForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const vacaId = document.getElementById('partoVaca').value;
    const vaca = data.vacas.find(v => v.id === vacaId);

    data.partos.push({
        id: Date.now().toString(),
        vacaId: vacaId,
        vacaNombre: vaca ? vaca.nombre || vaca.numero : '',
        fecha: document.getElementById('partoFecha').value,
        inseminacion: document.getElementById('partoInseminacion').value,
        tipo: document.getElementById('partoTipo').value,
        cria: document.getElementById('partoCria').value,
        diasSecos: document.getElementById('partoDiasSecos').value,
        pesoCria: document.getElementById('partoPesoCria').value,
        vivo: document.getElementById('partoVivo').value,
        notas: document.getElementById('partoNotas').value
    });

    if (vaca) {
        vaca.partos = (vaca.partos || 0) + 1;
        if (document.getElementById('partoVivo').value === 'si') {
            vaca.estado = 'ordeño';
        }
        saveData('vacas');
    }

    saveData('partos');
    renderPartos();
    updatePartosResumen();
    document.getElementById('partoForm').reset();
    notify('Parto registrado');
});

function renderPartos() {
    const tbody = document.getElementById('partosBody');
    const sorted = [...data.partos].sort((a, b) => b.fecha.localeCompare(a.fecha));

    tbody.innerHTML = sorted.map(p => `
        <tr>
            <td>${formatDate(p.fecha)}</td>
            <td>${p.vacaNombre}</td>
            <td>${formatDate(p.inseminacion)}</td>
            <td>${p.tipo}</td>
            <td>${p.cria}</td>
            <td>${p.diasSecos || '-'}</td>
            <td>${p.pesoCria || '-'} kg</td>
            <td>${p.vivo === 'si' ? '✅' : '❌'}</td>
            <td>${p.notas || '-'}</td>
            <td class="acciones-cell">
                <button class="btn-delete btn-sm" onclick="deleteParto('${p.id}')">🗑️</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="10" style="text-align:center; padding:20px; color:var(--text-secondary);">Sin registros</td></tr>';
}

function deleteParto(id) {
    data.partos = data.partos.filter(p => p.id !== id);
    saveData('partos');
    renderPartos();
    updatePartosResumen();
    notify('Registro eliminado');
}

function updatePartosResumen() {
    const y = currentYear();
    const partosAnio = data.partos.filter(p => new Date(p.fecha).getFullYear() === y);

    const gestantes = data.vacas.filter(v => v.estado === 'gestante').length;

    const diasSecos = partosAnio.filter(p => p.diasSecos).map(p => parseInt(p.diasSecos));
    const mediaDias = diasSecos.length ? (diasSecos.reduce((a, b) => a + b, 0) / diasSecos.length).toFixed(0) : 0;

    const totalVacas = data.vacas.filter(v => v.estado !== 'baja' && v.estado !== 'ternera').length;
    const tasa = totalVacas ? ((partosAnio.length / totalVacas) * 100).toFixed(0) : 0;

    document.getElementById('partosAnio').textContent = partosAnio.length;
    document.getElementById('gestantesAct').textContent = gestantes;
    document.getElementById('diasSecosMedio').textContent = mediaDias;
    document.getElementById('tasaNatalidad').textContent = tasa + '%';
}

// ==================== SANIDAD ====================
const sanidadFormContainer = document.getElementById('sanidadFormContainer');

document.getElementById('btnAddSanidad').addEventListener('click', () => {
    sanidadFormContainer.style.display = sanidadFormContainer.style.display === 'none' ? 'block' : 'none';
    if (sanidadFormContainer.style.display === 'block') {
        populateVacaSelect('sanidadVaca');
        document.getElementById('sanidadFecha').value = today();
    }
});

document.getElementById('cancelSanidad').addEventListener('click', () => {
    sanidadFormContainer.style.display = 'none';
    document.getElementById('sanidadForm').reset();
});

document.getElementById('sanidadForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const vacaId = document.getElementById('sanidadVaca').value;
    const vaca = data.vacas.find(v => v.id === vacaId);

    data.sanidad.push({
        id: Date.now().toString(),
        vacaId: vacaId,
        vacaNombre: vaca ? vaca.nombre || vaca.numero : '',
        fecha: document.getElementById('sanidadFecha').value,
        tipo: document.getElementById('sanidadTipo').value,
        producto: document.getElementById('sanidadProducto').value,
        veterinario: document.getElementById('sanidadVeterinario').value,
        coste: document.getElementById('sanidadCoste').value,
        diagnostico: document.getElementById('sanidadDiagnostico').value,
        notas: document.getElementById('sanidadNotas').value
    });

    saveData('sanidad');
    renderSanidad();
    updateSanidadResumen();
    document.getElementById('sanidadForm').reset();
    notify('Registro sanitario añadido');
});

function renderSanidad() {
    const tbody = document.getElementById('sanidadBody');
    const sorted = [...data.sanidad].sort((a, b) => b.fecha.localeCompare(a.fecha));

    tbody.innerHTML = sorted.map(s => `
        <tr>
            <td>${formatDate(s.fecha)}</td>
            <td>${s.vacaNombre}</td>
            <td>${s.tipo}</td>
            <td>${s.producto || '-'}</td>
            <td>${s.diagnostico || '-'}</td>
            <td>${s.veterinario || '-'}</td>
            <td>${formatCurrency(s.coste)}</td>
            <td class="acciones-cell">
                <button class="btn-delete btn-sm" onclick="deleteSanidad('${s.id}')">🗑️</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--text-secondary);">Sin registros</td></tr>';
}

function deleteSanidad(id) {
    data.sanidad = data.sanidad.filter(s => s.id !== id);
    saveData('sanidad');
    renderSanidad();
    updateSanidadResumen();
    notify('Registro eliminado');
}

function updateSanidadResumen() {
    const y = currentYear();
    const sanidadAnio = data.sanidad.filter(s => new Date(s.fecha).getFullYear() === y);

    const costeTotal = sanidadAnio.reduce((s, r) => s + (parseFloat(r.coste) || 0), 0);
    const vacunas = sanidadAnio.filter(s => s.tipo === 'vacunacion').length;
    const tratamientos = sanidadAnio.filter(s => s.tipo === 'tratamiento').length;

    document.getElementById('sanidadAnio').textContent = sanidadAnio.length;
    document.getElementById('sanidadCosteAnio').textContent = formatCurrency(costeTotal);
    document.getElementById('sanidadVacunas').textContent = vacunas;
    document.getElementById('sanidadTratamientos').textContent = tratamientos;
}

// ==================== GASTOS ====================
const gastoFormContainer = document.getElementById('gastoFormContainer');

document.getElementById('btnAddGasto').addEventListener('click', () => {
    gastoFormContainer.style.display = gastoFormContainer.style.display === 'none' ? 'block' : 'none';
    if (gastoFormContainer.style.display === 'block') {
        document.getElementById('gastoFecha').value = today();
    }
});

document.getElementById('cancelGasto').addEventListener('click', () => {
    gastoFormContainer.style.display = 'none';
    document.getElementById('gastoForm').reset();
});

document.getElementById('gastoForm').addEventListener('submit', (e) => {
    e.preventDefault();

    data.gastos.push({
        id: Date.now().toString(),
        fecha: document.getElementById('gastoFecha').value,
        categoria: document.getElementById('gastoCategoria').value,
        importe: document.getElementById('gastoImporte').value,
        proveedor: document.getElementById('gastoProveedor').value,
        descripcion: document.getElementById('gastoDescripcion').value
    });

    saveData('gastos');
    renderGastos();
    updateGastosResumen();
    document.getElementById('gastoForm').reset();
    notify('Gasto registrado');
});

function renderGastos() {
    const tbody = document.getElementById('gastosBody');
    const sorted = [...data.gastos].sort((a, b) => b.fecha.localeCompare(a.fecha));

    tbody.innerHTML = sorted.map(g => `
        <tr>
            <td>${formatDate(g.fecha)}</td>
            <td>${g.categoria}</td>
            <td>${g.descripcion}</td>
            <td>${g.proveedor || '-'}</td>
            <td><strong>${formatCurrency(g.importe)}</strong></td>
            <td class="acciones-cell">
                <button class="btn-delete btn-sm" onclick="deleteGasto('${g.id}')">🗑️</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--text-secondary);">Sin registros</td></tr>';
}

function deleteGasto(id) {
    data.gastos = data.gastos.filter(g => g.id !== id);
    saveData('gastos');
    renderGastos();
    updateGastosResumen();
    notify('Gasto eliminado');
}

function updateGastosResumen() {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    const gastosMes = data.gastos.filter(g => { const d = new Date(g.fecha); return d.getMonth() === m && d.getFullYear() === y; });
    const gastosAnio = data.gastos.filter(g => new Date(g.fecha).getFullYear() === y);

    const totalMes = gastosMes.reduce((s, g) => s + (parseFloat(g.importe) || 0), 0);
    const totalAnio = gastosAnio.reduce((s, g) => s + (parseFloat(g.importe) || 0), 0);

    const mesesConDatos = new Set(gastosAnio.map(g => new Date(g.fecha).getMonth())).size || 1;

    document.getElementById('gastoTotalMes').textContent = formatCurrency(totalMes);
    document.getElementById('gastoTotalAnio').textContent = formatCurrency(totalAnio);
    document.getElementById('gastoMediaMensual').textContent = formatCurrency(totalAnio / mesesConDatos);
}

// ==================== INGRESOS ====================
const ingresoFormContainer = document.getElementById('ingresoFormContainer');

document.getElementById('btnAddIngreso').addEventListener('click', () => {
    ingresoFormContainer.style.display = ingresoFormContainer.style.display === 'none' ? 'block' : 'none';
    if (ingresoFormContainer.style.display === 'block') {
        document.getElementById('ingresoFecha').value = today();
    }
});

document.getElementById('cancelIngreso').addEventListener('click', () => {
    ingresoFormContainer.style.display = 'none';
    document.getElementById('ingresoForm').reset();
});

document.getElementById('ingresoForm').addEventListener('submit', (e) => {
    e.preventDefault();

    data.ingresos.push({
        id: Date.now().toString(),
        fecha: document.getElementById('ingresoFecha').value,
        categoria: document.getElementById('ingresoCategoria').value,
        importe: document.getElementById('ingresoImporte').value,
        cliente: document.getElementById('ingresoCliente').value,
        descripcion: document.getElementById('ingresoDescripcion').value
    });

    saveData('ingresos');
    renderIngresos();
    updateIngresosResumen();
    document.getElementById('ingresoForm').reset();
    notify('Ingreso registrado');
});

function renderIngresos() {
    const tbody = document.getElementById('ingresosBody');
    const sorted = [...data.ingresos].sort((a, b) => b.fecha.localeCompare(a.fecha));

    tbody.innerHTML = sorted.map(i => `
        <tr>
            <td>${formatDate(i.fecha)}</td>
            <td>${i.categoria}</td>
            <td>${i.descripcion}</td>
            <td>${i.cliente || '-'}</td>
            <td><strong>${formatCurrency(i.importe)}</strong></td>
            <td class="acciones-cell">
                <button class="btn-delete btn-sm" onclick="deleteIngreso('${i.id}')">🗑️</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--text-secondary);">Sin registros</td></tr>';
}

function deleteIngreso(id) {
    data.ingresos = data.ingresos.filter(i => i.id !== id);
    saveData('ingresos');
    renderIngresos();
    updateIngresosResumen();
    notify('Ingreso eliminado');
}

function updateIngresosResumen() {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    const ingresosMes = data.ingresos.filter(i => { const d = new Date(i.fecha); return d.getMonth() === m && d.getFullYear() === y; });
    const ingresosAnio = data.ingresos.filter(i => new Date(i.fecha).getFullYear() === y);

    const totalMes = ingresosMes.reduce((s, i) => s + (parseFloat(i.importe) || 0), 0);
    const totalAnio = ingresosAnio.reduce((s, i) => s + (parseFloat(i.importe) || 0), 0);

    const mesesConDatos = new Set(ingresosAnio.map(i => new Date(i.fecha).getMonth())).size || 1;

    document.getElementById('ingresoTotalMes').textContent = formatCurrency(totalMes);
    document.getElementById('ingresoTotalAnio').textContent = formatCurrency(totalAnio);
    document.getElementById('ingresoMediaMensual').textContent = formatCurrency(totalAnio / mesesConDatos);
}

// ==================== CALENDARIO ====================
const eventoFormContainer = document.getElementById('eventoFormContainer');

document.getElementById('btnAddEvento').addEventListener('click', () => {
    eventoFormContainer.style.display = eventoFormContainer.style.display === 'none' ? 'block' : 'none';
    if (eventoFormContainer.style.display === 'block') {
        populateVacaSelect('eventoVaca', true);
        document.getElementById('eventoFecha').value = today();
    }
});

document.getElementById('cancelEvento').addEventListener('click', () => {
    eventoFormContainer.style.display = 'none';
    document.getElementById('eventoForm').reset();
});

document.getElementById('eventoForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const vacaId = document.getElementById('eventoVaca').value;
    const vaca = data.vacas.find(v => v.id === vacaId);

    data.eventos.push({
        id: Date.now().toString(),
        vacaId: vacaId || '',
        vacaNombre: vaca ? vaca.nombre || vaca.numero : 'General',
        fecha: document.getElementById('eventoFecha').value,
        tipo: document.getElementById('eventoTipo').value,
        descripcion: document.getElementById('eventoDescripcion').value
    });

    saveData('eventos');
    renderCalendario();
    document.getElementById('eventoForm').reset();
    notify('Evento añadido');
});

function renderCalendario() {
    const t = today();
    const proximos = data.eventos
        .filter(e => e.fecha >= t)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .slice(0, 20);

    const vencidos = data.eventos
        .filter(e => e.fecha < t)
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .slice(0, 10);

    const todos = [...data.eventos].sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 30);

    document.getElementById('proximosEventos').innerHTML = proximos.length ? proximos.map(e => `
        <div class="evento-item">
            <div class="evento-fecha">${formatDate(e.fecha)}</div>
            <div><strong>${e.descripcion}</strong></div>
            <div class="evento-tipo">${e.vacaNombre} · ${e.tipo}</div>
            <button class="btn-delete btn-sm" style="margin-top:5px;" onclick="deleteEvento('${e.id}')">Eliminar</button>
        </div>
    `).join('') : '<p style="padding:15px; color:var(--text-secondary);">No hay eventos próximos</p>';

    document.getElementById('eventosVencidos').innerHTML = vencidos.length ? vencidos.map(e => `
        <div class="evento-item vencido">
            <div class="evento-fecha">${formatDate(e.fecha)}</div>
            <div><strong>${e.descripcion}</strong></div>
            <div class="evento-tipo">${e.vacaNombre} · ${e.tipo}</div>
            <button class="btn-delete btn-sm" style="margin-top:5px;" onclick="deleteEvento('${e.id}')">Eliminar</button>
        </div>
    `).join('') : '<p style="padding:15px; color:var(--text-secondary);">No hay eventos vencidos</p>';

    document.getElementById('todosEventos').innerHTML = todos.length ? todos.map(e => `
        <div class="evento-item ${e.fecha < t ? 'vencido' : ''}">
            <div class="evento-fecha">${formatDate(e.fecha)}</div>
            <div><strong>${e.descripcion}</strong></div>
            <div class="evento-tipo">${e.vacaNombre} · ${e.tipo}</div>
            <button class="btn-delete btn-sm" style="margin-top:5px;" onclick="deleteEvento('${e.id}')">Eliminar</button>
        </div>
    `).join('') : '<p style="padding:15px; color:var(--text-secondary);">No hay eventos</p>';
}

function deleteEvento(id) {
    data.eventos = data.eventos.filter(e => e.id !== id);
    saveData('eventos');
    renderCalendario();
    notify('Evento eliminado');
}

// ==================== RANKING ====================
function renderRanking() {
    const periodo = document.getElementById('rankingPeriodo').value;
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    let filtered = data.produccion;
    if (periodo === 'mes') {
        filtered = data.produccion.filter(p => { const d = new Date(p.fecha); return d.getMonth() === m && d.getFullYear() === y; });
    } else if (periodo === 'anio') {
        filtered = data.produccion.filter(p => new Date(p.fecha).getFullYear() === y);
    }

    const prodByVaca = {};
    filtered.forEach(p => {
        if (!prodByVaca[p.vacaId]) prodByVaca[p.vacaId] = { nombre: p.vacaNombre, total: 0, registros: 0 };
        prodByVaca[p.vacaId].total += parseFloat(p.total) || 0;
        prodByVaca[p.vacaId].registros++;
    });

    const ranking = Object.values(prodByVaca).sort((a, b) => b.total - a.total);

    const partosByVaca = {};
    data.partos.forEach(p => {
        let pf = p;
        if (periodo === 'mes') { const d = new Date(p.fecha); if (d.getMonth() !== m || d.getFullYear() !== y) return; }
        else if (periodo === 'anio') { if (new Date(p.fecha).getFullYear() !== y) return; }
        if (!partosByVaca[p.vacaId]) partosByVaca[p.vacaId] = { nombre: p.vacaNombre, total: 0 };
        partosByVaca[p.vacaId].total++;
    });

    const rankingPartos = Object.values(partosByVaca).sort((a, b) => b.total - a.total);

    document.getElementById('rankingGrid').innerHTML = `
        <div class="ranking-card">
            <h3>🥛 Top Productoras de Leche</h3>
            ${ranking.length ? ranking.map((v, i) => `
                <div class="ranking-item">
                    <span class="ranking-pos ${i < 3 ? 'top-' + (i+1) : ''}">${i + 1}</span>
                    <span class="ranking-nombre">${v.nombre}</span>
                    <span class="ranking-valor">${v.total.toFixed(1)} L</span>
                </div>
            `).join('') : '<p style="padding:20px; color:var(--text-secondary);">Sin datos</p>'}
        </div>
        <div class="ranking-card">
            <h3>🐂 Top Madres (Partos)</h3>
            ${rankingPartos.length ? rankingPartos.map((v, i) => `
                <div class="ranking-item">
                    <span class="ranking-pos ${i < 3 ? 'top-' + (i+1) : ''}">${i + 1}</span>
                    <span class="ranking-nombre">${v.nombre}</span>
                    <span class="ranking-valor">${v.total} partos</span>
                </div>
            `).join('') : '<p style="padding:20px; color:var(--text-secondary);">Sin datos</p>'}
        </div>
    `;
}

document.getElementById('rankingPeriodo').addEventListener('change', renderRanking);

// ==================== INFORMES ====================
function initInformeAnios() {
    const select = document.getElementById('informeAnio');
    const currentY = currentYear();
    if (select.options.length <= 1) {
        for (let y = currentY; y >= currentY - 5; y--) {
            const opt = document.createElement('option');
            opt.value = y;
            opt.textContent = y;
            select.appendChild(opt);
        }
    }
}

document.getElementById('btnGenerarInforme').addEventListener('click', renderInforme);

function renderInforme() {
    const mesFilter = document.getElementById('informeMes').value;
    const anioFilter = document.getElementById('informeAnio').value;

    let ingresosFiltered = data.ingresos;
    let gastosFiltered = data.gastos;
    let prodFiltered = data.produccion;

    if (anioFilter) {
        ingresosFiltered = ingresosFiltered.filter(i => new Date(i.fecha).getFullYear() === parseInt(anioFilter));
        gastosFiltered = gastosFiltered.filter(g => new Date(g.fecha).getFullYear() === parseInt(anioFilter));
        prodFiltered = prodFiltered.filter(p => new Date(p.fecha).getFullYear() === parseInt(anioFilter));
    }

    if (mesFilter !== '') {
        const m = parseInt(mesFilter);
        ingresosFiltered = ingresosFiltered.filter(i => new Date(i.fecha).getMonth() === m);
        gastosFiltered = gastosFiltered.filter(g => new Date(g.fecha).getMonth() === m);
        prodFiltered = prodFiltered.filter(p => new Date(p.fecha).getMonth() === m);
    }

    const totalIngresos = ingresosFiltered.reduce((s, i) => s + (parseFloat(i.importe) || 0), 0);
    const totalGastos = gastosFiltered.reduce((s, g) => s + (parseFloat(g.importe) || 0), 0);
    const beneficio = totalIngresos - totalGastos;
    const totalProd = prodFiltered.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);

    document.getElementById('informeIngresos').textContent = formatCurrency(totalIngresos);
    document.getElementById('informeGastos').textContent = formatCurrency(totalGastos);
    document.getElementById('informeBeneficio').textContent = formatCurrency(beneficio);
    document.getElementById('informeBeneficio').className = `informe-value ${beneficio >= 0 ? 'positivo' : 'negativo'}`;
    document.getElementById('informeProduccion').textContent = totalProd.toFixed(1) + ' L';

    // Gastos por categoría chart
    const gastosByCat = {};
    gastosFiltered.forEach(g => {
        gastosByCat[g.categoria] = (gastosByCat[g.categoria] || 0) + (parseFloat(g.importe) || 0);
    });

    if (charts.gastosCat) charts.gastosCat.destroy();
    charts.gastosCat = new Chart(document.getElementById('chartGastosCategoria'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(gastosByCat).map(c => getCategoryLabel(c)),
            datasets: [{ data: Object.values(gastosByCat), backgroundColor: ['#6366f1','#8b5cf6','#a78bfa','#06b6d4','#10b981','#f59e0b','#ef4444','#3b82f6','#ec4899','#8b5cf6','#14b8a6','#f97316'] }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
    });

    // Ingresos vs Gastos mensual
    const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    const ingByMonth = new Array(12).fill(0);
    const gasByMonth = new Array(12).fill(0);

    ingresosFiltered.forEach(i => { ingByMonth[new Date(i.fecha).getMonth()] += parseFloat(i.importe) || 0; });
    gastosFiltered.forEach(g => { gasByMonth[new Date(g.fecha).getMonth()] += parseFloat(g.importe) || 0; });

    if (charts.ingGas) charts.ingGas.destroy();
    charts.ingGas = new Chart(document.getElementById('chartIngresosGastos'), {
        type: 'bar',
        data: {
            labels: months,
            datasets: [
                { label: 'Ingresos', data: ingByMonth, backgroundColor: '#38a169' },
                { label: 'Gastos', data: gasByMonth, backgroundColor: '#e53e3e' }
            ]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });

    // Producción mensual
    const prodByMonth = new Array(12).fill(0);
    prodFiltered.forEach(p => { prodByMonth[new Date(p.fecha).getMonth()] += parseFloat(p.total) || 0; });

    if (charts.prodMensual) charts.prodMensual.destroy();
    charts.prodMensual = new Chart(document.getElementById('chartProduccionMensual'), {
        type: 'line',
        data: {
            labels: months,
            datasets: [{ label: 'Litros', data: prodByMonth, borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)', fill: true, tension: 0.4 }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });

    // Desglose gastos
    const desglose = document.getElementById('desgloseGastos');
    desglose.innerHTML = Object.entries(gastosByCat)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, total]) => `
            <div class="desglose-item">
                <span>${getCategoryLabel(cat)}</span>
                <strong>${formatCurrency(total)}</strong>
            </div>
        `).join('') || '<p style="padding:15px; color:var(--text-secondary);">Sin datos</p>';
}

function getCategoryLabel(cat) {
    const labels = {
        'veterinario': '🏥 Veterinario', 'piensos': '🌾 Piensos', 'taller': '🔧 Taller',
        'seguros': '📋 Seguros', 'luz': '💡 Luz', 'agua': '💧 Agua',
        'combustible': '⛽ Combustible', 'semillas': '🌱 Semillas', 'personal': '👷 Personal',
        'administracion': '📝 Admin', 'mantenimiento': '🏚️ Mantenimiento', 'otro': '📦 Otro',
        'leche': '🥛 Leche', 'ganado': '🐄 Ganado', 'terneros': '🐂 Terneros', 'subvencion': '🏛️ Subvenciones'
    };
    return labels[cat] || cat;
}

// PDF Export
document.getElementById('btnExportPDF').addEventListener('click', () => {
    const element = document.getElementById('informeContent');
    const opt = {
        margin: 10,
        filename: `informe_ganaderia_${today()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save().then(() => notify('PDF exportado'));
});

// ==================== DASHBOARD ====================
function renderDashboard() {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    const t = today();

    document.getElementById('totalVacas').textContent = data.vacas.filter(v => v.estado !== 'baja').length;

    const prodHoy = data.produccion.filter(p => p.fecha === t);
    const totalHoy = prodHoy.reduce((s, p) => s + (parseFloat(p.total) || 0), 0);
    document.getElementById('prodHoy').textContent = totalHoy.toFixed(1) + ' L';

    const ingMes = data.ingresos.filter(i => { const d = new Date(i.fecha); return d.getMonth() === m && d.getFullYear() === y; });
    const totalIngMes = ingMes.reduce((s, i) => s + (parseFloat(i.importe) || 0), 0);
    document.getElementById('ingresoMes').textContent = formatCurrency(totalIngMes);

    const gasMes = data.gastos.filter(g => { const d = new Date(g.fecha); return d.getMonth() === m && d.getFullYear() === y; });
    const totalGasMes = gasMes.reduce((s, g) => s + (parseFloat(g.importe) || 0), 0);
    document.getElementById('gastoMes').textContent = formatCurrency(totalGasMes);

    document.getElementById('beneficioMes').textContent = formatCurrency(totalIngMes - totalGasMes);
    document.getElementById('beneficioMes').style.color = (totalIngMes - totalGasMes) >= 0 ? 'var(--success)' : 'var(--danger)';

    const proxPartos = data.eventos.filter(e => e.tipo === 'parto' && e.fecha >= t).length;
    document.getElementById('partosProx').textContent = proxPartos;

    // Últimos movimientos
    const movimientos = [];
    data.ingresos.slice(-5).forEach(i => movimientos.push({ tipo: 'Ingreso: ' + i.descripcion, monto: parseFloat(i.importe) || 0, positivo: true, fecha: i.fecha }));
    data.gastos.slice(-5).forEach(g => movimientos.push({ tipo: 'Gasto: ' + g.descripcion, monto: parseFloat(g.importe) || 0, positivo: false, fecha: g.fecha }));
    movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha));

    document.getElementById('ultimosMovimientos').innerHTML = movimientos.slice(0, 8).map(m => `
        <div class="movimiento-item">
            <span class="movimiento-tipo">${m.tipo}</span>
            <span class="movimiento-monto ${m.positivo ? 'positivo' : 'negativo'}">${m.positivo ? '+' : '-'}${formatCurrency(m.monto)}</span>
        </div>
    `).join('') || '<p style="padding:15px; color:var(--text-secondary);">Sin movimientos</p>';

    // Gastos por categoría (mes)
    const gastosByCat = {};
    gasMes.forEach(g => { gastosByCat[g.categoria] = (gastosByCat[g.categoria] || 0) + (parseFloat(g.importe) || 0); });

    if (charts.gastosMes) charts.gastosMes.destroy();
    charts.gastosMes = new Chart(document.getElementById('chartGastosMes'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(gastosByCat).map(c => getCategoryLabel(c)),
            datasets: [{ data: Object.values(gastosByCat), backgroundColor: ['#6366f1','#8b5cf6','#a78bfa','#06b6d4','#10b981','#f59e0b','#ef4444','#3b82f6','#ec4899','#8b5cf6','#14b8a6','#f97316'] }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }
    });

    // Producción semanal
    const dias = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
    const prodSemana = new Array(7).fill(0);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));

    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        data.produccion.filter(p => p.fecha === dateStr).forEach(p => {
            prodSemana[i] += parseFloat(p.total) || 0;
        });
    }

    if (charts.prodSemana) charts.prodSemana.destroy();
    charts.prodSemana = new Chart(document.getElementById('chartProduccionSemana'), {
        type: 'bar',
        data: {
            labels: dias,
            datasets: [{ label: 'Litros', data: prodSemana, backgroundColor: '#6366f1', borderRadius: 6 }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    // Alertas
    const alertas = [];
    data.vacas.filter(v => v.estado === 'gestante').forEach(v => {
        alertas.push({ tipo: 'info', msg: `${v.nombre || v.numero} está gestante - revisar fecha de parto` });
    });
    data.eventos.filter(e => e.fecha === t).forEach(e => {
        alertas.push({ tipo: 'warning', msg: `Evento hoy: ${e.descripcion} (${e.vacaNombre})` });
    });
    const proximos7 = data.eventos.filter(e => {
        const diff = (new Date(e.fecha) - now) / (1000 * 60 * 60 * 24);
        return diff > 0 && diff <= 7;
    });
    proximos7.forEach(e => {
        alertas.push({ tipo: 'info', msg: `Próximo: ${e.descripcion} el ${formatDate(e.fecha)}` });
    });
    if (data.vacas.filter(v => v.estado === 'baja').length > 0) {
        alertas.push({ tipo: 'danger', msg: `${data.vacas.filter(v => v.estado === 'baja').length} vacas de baja` });
    }

    document.getElementById('alertas').innerHTML = alertas.length ? alertas.map(a => `
        <div class="alerta-item ${a.tipo}">${a.msg}</div>
    `).join('') : '<p style="padding:15px; color:var(--text-secondary);">Sin alertas</p>';
}

// ==================== HELPERS ====================
function populateVacaSelect(selectId, includeAll = false) {
    const select = document.getElementById(selectId);
    const activeVacas = data.vacas.filter(v => v.estado !== 'baja');
    select.innerHTML = includeAll ? '<option value="">Todas / General</option>' : '<option value="">Seleccionar vaca...</option>';
    activeVacas.forEach(v => {
        const opt = document.createElement('option');
        opt.value = v.id;
        opt.textContent = `${v.nombre || v.numero} (${v.numero})`;
        select.appendChild(opt);
    });
}

// ==================== BACKUP ====================
document.getElementById('btnBackupRapido').addEventListener('click', () => {
    const backup = {};
    Object.keys(STORAGE_KEYS).forEach(k => { backup[k] = data[k]; });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `backup_ganaderia_${today()}.json`;
    a.click();
    notify('Backup descargado');
});

document.getElementById('btnImport').addEventListener('click', () => {
    document.getElementById('importFile').click();
});

document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const imported = JSON.parse(ev.target.result);
            Object.keys(STORAGE_KEYS).forEach(k => {
                if (imported[k]) {
                    data[k] = imported[k];
                    saveData(k);
                }
            });
            notify('Datos importados correctamente');
            renderDashboard();
        } catch {
            notify('Error al importar: archivo inválido', 'error');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

// ==================== RESET ====================
const modalReset = document.getElementById('modalReset');

document.getElementById('btnReset').addEventListener('click', () => {
    document.getElementById('resetCode').value = '';
    document.getElementById('resetError').style.display = 'none';
    modalReset.classList.add('active');
});

document.getElementById('modalResetClose').addEventListener('click', () => modalReset.classList.remove('active'));
document.getElementById('cancelReset').addEventListener('click', () => modalReset.classList.remove('active'));

document.getElementById('confirmReset').addEventListener('click', () => {
    const code = document.getElementById('resetCode').value;
    if (code !== '12345678') {
        document.getElementById('resetError').style.display = 'block';
        return;
    }

    Object.keys(STORAGE_KEYS).forEach(k => {
        data[k] = [];
        saveData(k);
    });

    modalReset.classList.remove('active');
    notify('Todos los datos han sido eliminados');
    renderDashboard();
});

// ==================== EXCEL EXPORT ====================
document.getElementById('btnExportExcel').addEventListener('click', () => {
    const wb = XLSX.utils.book_new();

    // Vacas
    if (data.vacas.length > 0) {
        const vacasData = data.vacas.map(v => ({
            'Nº': v.numero,
            'Nombre': v.nombre,
            'Raza': getRazaLabel(v.raza),
            'Fecha Nac.': v.fechaNac,
            'Estado': getEstadoLabel(v.estado),
            'Nº Partos': v.partos,
            'Peso (kg)': v.peso,
            'Notas': v.notas
        }));
        const ws = XLSX.utils.json_to_sheet(vacasData);
        XLSX.utils.book_append_sheet(wb, ws, 'Vacas');
    }

    // Producción
    if (data.produccion.length > 0) {
        const prodData = data.produccion.map(p => ({
            'Fecha': p.fecha,
            'Vaca': p.vacaNombre,
            'Mañana (L)': p.manana,
            'Tarde (L)': p.tarde,
            'Total (L)': p.total,
            'Notas': p.notas
        }));
        const ws = XLSX.utils.json_to_sheet(prodData);
        XLSX.utils.book_append_sheet(wb, ws, 'Producción');
    }

    // Partos
    if (data.partos.length > 0) {
        const partosData = data.partos.map(p => ({
            'Fecha': p.fecha,
            'Vaca': p.vacaNombre,
            'Inseminación': p.inseminacion,
            'Tipo Parto': p.tipo,
            'Cría': p.cria,
            'Días Secos': p.diasSecos,
            'Peso Cría (kg)': p.pesoCria,
            'Cría Viva': p.vivo === 'si' ? 'Sí' : 'No',
            'Notas': p.notas
        }));
        const ws = XLSX.utils.json_to_sheet(partosData);
        XLSX.utils.book_append_sheet(wb, ws, 'Partos');
    }

    // Sanidad
    if (data.sanidad.length > 0) {
        const sanidadData = data.sanidad.map(s => ({
            'Fecha': s.fecha,
            'Vaca': s.vacaNombre,
            'Tipo': s.tipo,
            'Producto': s.producto,
            'Diagnóstico': s.diagnostico,
            'Veterinario': s.veterinario,
            'Coste (€)': s.coste,
            'Notas': s.notas
        }));
        const ws = XLSX.utils.json_to_sheet(sanidadData);
        XLSX.utils.book_append_sheet(wb, ws, 'Sanidad');
    }

    // Gastos
    if (data.gastos.length > 0) {
        const gastosData = data.gastos.map(g => ({
            'Fecha': g.fecha,
            'Categoría': getCategoryLabel(g.categoria),
            'Descripción': g.descripcion,
            'Proveedor': g.proveedor,
            'Importe (€)': g.importe
        }));
        const ws = XLSX.utils.json_to_sheet(gastosData);
        XLSX.utils.book_append_sheet(wb, ws, 'Gastos');
    }

    // Ingresos
    if (data.ingresos.length > 0) {
        const ingresosData = data.ingresos.map(i => ({
            'Fecha': i.fecha,
            'Categoría': getCategoryLabel(i.categoria),
            'Descripción': i.descripcion,
            'Cliente': i.cliente,
            'Importe (€)': i.importe
        }));
        const ws = XLSX.utils.json_to_sheet(ingresosData);
        XLSX.utils.book_append_sheet(wb, ws, 'Ingresos');
    }

    // Eventos
    if (data.eventos.length > 0) {
        const eventosData = data.eventos.map(e => ({
            'Fecha': e.fecha,
            'Tipo': e.tipo,
            'Vaca': e.vacaNombre,
            'Descripción': e.descripcion
        }));
        const ws = XLSX.utils.json_to_sheet(eventosData);
        XLSX.utils.book_append_sheet(wb, ws, 'Eventos');
    }

    if (wb.SheetNames.length === 0) {
        const ws = XLSX.utils.json_to_sheet([]);
        XLSX.utils.book_append_sheet(wb, ws, 'Sin Datos');
    }

    XLSX.writeFile(wb, `ganaderia_${today()}.xlsx`);
    notify('Excel exportado correctamente');
});

// ==================== SYNC ====================
const modalSync = document.getElementById('modalSync');

document.getElementById('btnSync').addEventListener('click', () => {
    document.getElementById('syncCodeOutput').value = '';
    document.getElementById('syncCodeInput').value = '';
    modalSync.classList.add('active');
});

document.getElementById('modalSyncClose').addEventListener('click', () => modalSync.classList.remove('active'));

document.getElementById('btnGenerateSync').addEventListener('click', () => {
    const syncData = {
        v: 1,
        d: new Date().toISOString(),
        data: {
            vacas: data.vacas,
            produccion: data.produccion,
            partos: data.partos,
            sanidad: data.sanidad,
            gastos: data.gastos,
            ingresos: data.ingresos,
            eventos: data.eventos
        }
    };

    const json = JSON.stringify(syncData);
    const compressed = btoa(unescape(encodeURIComponent(json)));
    document.getElementById('syncCodeOutput').value = compressed;
    notify('Código generado! Cópialo y pégalo en el otro dispositivo');
});

document.getElementById('btnCopySync').addEventListener('click', () => {
    const code = document.getElementById('syncCodeOutput').value;
    if (!code) { notify('Primero genera un código', 'error'); return; }

    navigator.clipboard.writeText(code).then(() => {
        notify('Código copiado al portapapeles');
    }).catch(() => {
        document.getElementById('syncCodeOutput').select();
        document.execCommand('copy');
        notify('Código copiado');
    });
});

document.getElementById('btnImportSync').addEventListener('click', () => {
    const code = document.getElementById('syncCodeInput').value.trim();
    if (!code) { notify('Pega un código de sincronización', 'error'); return; }

    try {
        const json = decodeURIComponent(escape(atob(code)));
        const imported = JSON.parse(json);

        if (!imported.data) throw new Error('Formato inválido');

        const confirmMsg = imported.d
            ? `Datos del ${new Date(imported.d).toLocaleString('es-ES')}. ¿Sobrescribir tus datos actuales?`
            : '¿Sobrescribir tus datos actuales con los datos importados?';

        if (!confirm(confirmMsg)) return;

        Object.keys(STORAGE_KEYS).forEach(k => {
            if (imported.data[k]) {
                data[k] = imported.data[k];
                saveData(k);
            }
        });

        modalSync.classList.remove('active');
        notify('Datos sincronizados correctamente!');
        renderDashboard();
    } catch (e) {
        notify('Código inválido. Verifica que esté completo.', 'error');
    }
});

// ==================== INIT ====================
renderDashboard();
