// Configuração da API para Nuvem e Celular (Render / Produção)
const API_BASE = (function() {
  const saved = localStorage.getItem('espacovida_api_url');
  if (saved) return saved.replace(/\/+$/, '');
  return 'https://espacovida.onrender.com';
})();

function apiFetch(url, options) {
  const finalUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  return fetch(finalUrl, options);
}

﻿// State Store
const state = {
  services: [],
  professionals: [],
  appointments: [],
  patients: [],
  settings: {
    clinicName: "EspaçoVida",
    receptionName: "Débora",
    receptionPhone: "319860668785",
    adminPassword: "admin123"
  },
  currentCategory: 'todos',
  wizard: {
    step: 1,
    serviceId: '',
    professionalId: '',
    date: '',
    time: '',
    patientName: '',
    patientPhone: '',
    patientCpf: '',
    notes: ''
  }
};

// Available time slots base (08:00 to 18:30)
const BASE_TIME_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30"
];

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', async () => {
  await loadAppData();
  setupInitialDates();
  renderServices();
  renderAdminOverview();
});

// Setup default date inputs
function setupInitialDates() {
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('wzDateInput');
  if (dateInput) {
    dateInput.min = today;
    dateInput.value = today;
  }
  const filterDate = document.getElementById('filterAptDate');
  if (filterDate) {
    filterDate.value = today;
  }
}

// Fetch all data from API or LocalStorage Fallback
async function loadAppData() {
  let loaded = false;
  try {
    const res = await apiFetch('/api/data');
    if (res.ok) {
      const data = await res.json();
      state.services = data.services || [];
      if (Array.isArray(state.services)) {
        state.services.forEach(s => {
          if (Number(s.price) === 0 || s.sobConsulta === true) {
            s.sobConsulta = true;
            s.price = 0;
          }
        });
      }
      state.professionals = data.professionals || [];
      state.appointments = data.appointments || [];
      state.patients = data.patients || [];
      if (data.settings) state.settings = data.settings;
      saveLocalBackup();
      loaded = true;
    }
  } catch (err) {
    // Server offline or file:// protocol
  }

  if (!loaded) {
    const local = localStorage.getItem('espacovida_db');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        state.services = parsed.services || [];
        state.professionals = parsed.professionals || [];
        state.appointments = parsed.appointments || [];
        state.patients = parsed.patients || [];
        if (parsed.settings) state.settings = parsed.settings;
        loaded = true;
      } catch (e) {}
    }
  }

  if (!loaded || state.services.length === 0) {
    // Default initial mock database
    state.settings = {
      clinicName: "EspaçoVida",
      receptionName: "Débora",
      receptionPhone: "319860668785"
    };
    state.services = [
      { id: "srv-1", name: "Limpeza de Pele Profunda com Hidratação", category: "Estética Facial", duration: 60, price: 140.00, description: "Higienização profunda, vapor de ozônio, extração manual cuidadosa e máscara calmante.", featured: true },
      { id: "srv-2", name: "Peeling de Diamante + Revitalização", category: "Estética Facial", duration: 50, price: 160.00, description: "Microdermoabrasão suave para renovação celular e estímulo de colágeno.", featured: true },
      { id: "srv-3", name: "Toxina Botulínica (Botox) - Avaliação / Aplicação", category: "Estética Facial", duration: 45, price: 850.00, description: "Prevenção e atenuação de rugas dinâmicas em testa, glabela e pés de galinha.", featured: true },
      { id: "srv-4", name: "Drenagem Linfática Corporal Manual", category: "Estética Corporal", duration: 60, price: 130.00, description: "Técnica suave que reduz retenção de líquidos e melhora a circulação.", featured: true },
      { id: "srv-5", name: "Massagem Relaxante com Aromaterapia", category: "Saúde & Bem-Estar", duration: 60, price: 120.00, description: "Manobras suaves com óleos essenciais para alívio de tensões e estresse.", featured: true },
      { id: "srv-6", name: "Massagem Modeladora Turbo + Termoterapia", category: "Estética Corporal", duration: 50, price: 150.00, description: "Massagem vigorosa voltada para redução de medidas e contorno corporal.", featured: false },
      { id: "srv-7", name: "Consulta Nutricional Clínica & Estética", category: "Saúde & Bem-Estar", duration: 60, price: 200.00, description: "Avaliação nutricional individualizada e acompanhamento com nutróloga.", featured: false }
    ];
    state.professionals = [
      { id: "prof-1", name: "Dra. Camila Santos", role: "Biomédica Estética", registry: "CRBM 34.891", specialties: ["Estética Facial", "Botox", "Harmonização", "Peelings"], avatar: "👩‍⚕️" },
      { id: "prof-2", name: "Dra. Juliana Moura", role: "Fisioterapeuta Dermatofuncional", registry: "CREFITO 112.450-F", specialties: ["Drenagem Linfática", "Pós-Operatório", "Corporal"], avatar: "👩‍🔬" },
      { id: "prof-3", name: "Amanda Silva", role: "Esteticista & Cosmetóloga", registry: "ABEST 5.412", specialties: ["Limpeza de Pele", "Massoterapia", "Massagem Relaxante"], avatar: "💆‍♀️" },
      { id: "prof-4", name: "Dra. Mariana Costa", role: "Médica Dermatologista & Nutróloga", registry: "CRM-MG 188.742", specialties: ["Saúde & Bem-Estar", "Nutrição Clínica", "Consultas Médicas"], avatar: "🩺" }
    ];
    const tomDate = new Date();
    tomDate.setDate(tomDate.getDate() + 1);
    const tomStr = tomDate.toISOString().split('T')[0];
    state.appointments = [
      { id: "apt-101", patientName: "Fernanda Lima de Oliveira", patientPhone: "(31) 98765-4321", patientEmail: "fernanda.lima@email.com", serviceId: "srv-1", serviceName: "Limpeza de Pele Profunda com Hidratação", professionalId: "prof-3", professionalName: "Amanda Silva", date: new Date().toISOString().split('T')[0], time: "14:00", status: "Confirmado", price: 140.00, paymentMethod: "PIX", notes: "Pele sensível." },
      { id: "apt-102", patientName: "Carlos Eduardo Ribeiro", patientPhone: "(31) 99123-8877", patientEmail: "carlos.edu@email.com", serviceId: "srv-5", serviceName: "Massagem Relaxante com Aromaterapia", professionalId: "prof-3", professionalName: "Amanda Silva", date: new Date().toISOString().split('T')[0], time: "15:30", status: "Em Atendimento", price: 120.00, paymentMethod: "Cartão de Crédito", notes: "Dores na lombar." },
      { id: "apt-104", patientName: "Juliana Silveira Ramos", patientPhone: "(31) 98822-1144", patientEmail: "juliana.ramos@email.com", serviceId: "srv-1", serviceName: "Limpeza de Pele Profunda com Hidratação", professionalId: "prof-3", professionalName: "Amanda Silva", date: tomStr, time: "14:00", status: "Confirmado", price: 140.00, paymentMethod: "Pendente", notes: "Primeira consulta.", reminderSent: false, reminderDecision: null }
    ];
    state.patients = [
      { id: "pat-1", name: "Fernanda Lima de Oliveira", phone: "(31) 98765-4321", email: "fernanda.lima@email.com", cpf: "234.567.890-11", birthDate: "1992-05-14", allergies: "Alérgica a sulfatos fortes.", totalAppointments: 4, lastVisit: "2026-11-10", records: [{ id: "rec-1", date: "2026-11-10", professional: "Amanda Silva", service: "Limpeza de Pele Profunda", notes: "Realizada extração e máscara calmante." }] }
    ];
    saveLocalBackup();
  }

  updateReceptionUI();
}

function saveLocalBackup() {
  localStorage.setItem('espacovida_db', JSON.stringify({
    settings: state.settings,
    services: state.services,
    professionals: state.professionals,
    appointments: state.appointments,
    patients: state.patients
  }));
}

// --- ADMIN AUTHENTICATION (SENHA DO ADMINISTRADOR) ---
function requestAdminAccess() {
  const isAuth = sessionStorage.getItem('admin_authenticated') === 'true';
  if (isAuth) {
    switchView('admin');
  } else {
    const input = document.getElementById('adminPasswordInput');
    if (input) input.value = '';
    openModal('adminLoginModal');
    setTimeout(() => {
      if (input) input.focus();
    }, 200);
  }
}

function verifyAdminPassword() {
  const input = document.getElementById('adminPasswordInput');
  const entered = (input ? input.value : '').trim();
  const currentPassword = (state.settings && state.settings.adminPassword) ? state.settings.adminPassword : 'admin123';

  if (entered === currentPassword) {
    sessionStorage.setItem('admin_authenticated', 'true');
    closeModal('adminLoginModal');
    switchView('admin');
    showToast('Acesso de administrador liberado com sucesso!', 'success');
  } else {
    showToast('Senha incorreta! Acesso negado.', 'danger');
    if (input) {
      input.value = '';
      input.focus();
    }
  }
}

function adminLogout() {
  sessionStorage.removeItem('admin_authenticated');
  switchView('patient');
  showToast('Sessão administrativa encerrada.', 'info');
}

// Update reception phone displays
function updateReceptionUI() {
  const phone = state.settings.receptionPhone || '319860668785';
  const name = state.settings.receptionName || 'Débora';
  const pass = state.settings.adminPassword || 'admin123';
  
  const displayElem = document.getElementById('adminZapDisplay');
  if (displayElem) displayElem.innerText = phone;

  const heroZap = document.getElementById('btnZapDeboraHero');
  if (heroZap) {
    heroZap.href = `https://api.whatsapp.com/send?phone=55${phone.replace(/\D/g, '')}&text=${encodeURIComponent(`Olá ${name}! Gostaria de tirar uma dúvida sobre os procedimentos da clínica.`)}`;
    heroZap.innerText = `💬 Falar com ${name} no WhatsApp`;
  }

  const cfgPhone = document.getElementById('cfgReceptionPhone');
  if (cfgPhone) cfgPhone.value = phone;

  const cfgName = document.getElementById('cfgReceptionName');
  if (cfgName) cfgName.value = name;

  const cfgPass = document.getElementById('cfgAdminPassword');
  if (cfgPass) cfgPass.value = pass;

  const cfgClinic = document.getElementById('cfgClinicName');
  if (cfgClinic && state.settings.clinicName) cfgClinic.value = state.settings.clinicName;
}

// --- VIEW SWITCHER (PATIENT vs ADMIN) ---
function switchView(view) {
  const patientView = document.getElementById('patientView');
  const adminView = document.getElementById('adminView');
  const btnPatient = document.getElementById('btnViewPatient');
  const btnAdmin = document.getElementById('btnViewAdmin');

  if (view === 'patient') {
    patientView.style.display = 'block';
    adminView.classList.remove('active');
    btnPatient.classList.add('active');
    btnAdmin.classList.remove('active');
  } else {
    patientView.style.display = 'none';
    adminView.classList.add('active');
    btnPatient.classList.remove('active');
    btnAdmin.classList.add('active');
    loadAdminData();
  }
}

// --- CATEGORY MANAGEMENT & DYNAMIC CHIPS ---
function getUniqueCategories() {
  const set = new Set();
  (state.services || []).forEach(s => {
    if (s.category && s.category.trim()) set.add(s.category.trim());
  });
  if (set.size === 0) {
    set.add('Estética Facial');
    set.add('Estética Corporal');
    set.add('Saúde & Bem-Estar');
  }
  return Array.from(set);
}

function renderCategoryChips() {
  const container = document.getElementById('categoryChips');
  const datalist = document.getElementById('categoriesDatalist');
  const categories = getUniqueCategories();

  // Populate filter chips on patient screen
  if (container) {
    const isTodosActive = state.currentCategory === 'todos';
    let chipsHtml = `
      <button class="chip ${isTodosActive ? 'active' : ''}" onclick="filterServices('todos', this)">
        Todos (${state.services.length})
      </button>
    `;

    categories.forEach(cat => {
      const count = state.services.filter(s => s.category === cat).length;
      const isActive = state.currentCategory === cat;
      chipsHtml += `
        <button class="chip ${isActive ? 'active' : ''}" onclick="filterServices('${escapeHtml(cat)}', this)">
          ${escapeHtml(cat)} (${count})
        </button>
      `;
    });

    container.innerHTML = chipsHtml;
  }

  // Populate datalist in modal
  if (datalist) {
    datalist.innerHTML = categories.map(cat => `<option value="${escapeHtml(cat)}">`).join('');
  }
}

// Rename Category tool
async function promptRenameCategory() {
  const categories = getUniqueCategories();
  if (categories.length === 0) {
    showToast('Nenhuma categoria cadastrada no momento.', 'warning');
    return;
  }

  const oldName = prompt(`Digite o nome exato da categoria que deseja renomear:\n\nCategorias atuais:\n- ${categories.join('\n- ')}`);
  if (!oldName || !oldName.trim()) return;

  const trimmedOld = oldName.trim();
  const exists = categories.some(c => c.toLowerCase() === trimmedOld.toLowerCase());
  if (!exists) {
    showToast('Categoria não encontrada na lista.', 'danger');
    return;
  }

  const newName = prompt(`Digite o NOVO nome para a categoria "${trimmedOld}":`);
  if (!newName || !newName.trim()) return;

  const trimmedNew = newName.trim();
  let affected = 0;

  state.services.forEach(s => {
    if (s.category && s.category.toLowerCase() === trimmedOld.toLowerCase()) {
      s.category = trimmedNew;
      affected++;
    }
  });

  saveLocalBackup();
  renderServices();
  renderServicesAdminTable();
  populateWizardSelects();
  showToast(`Categoria renomeada com sucesso em ${affected} procedimento(s)!`, 'success');

  // Sync with server if online
  try {
    for (const s of state.services) {
      if (s.category === trimmedNew) {
        await apiFetch(`/api/services/${s.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: trimmedNew })
        });
      }
    }
  } catch (e) {}
}

// --- PATIENT VIEW: SERVICES RENDERING & FILTERING ---
function filterServices(category, element) {
  state.currentCategory = category;
  document.querySelectorAll('#categoryChips .chip').forEach(c => c.classList.remove('active'));
  if (element) element.classList.add('active');
  renderServices();
}

function renderServices() {
  renderCategoryChips();
  const grid = document.getElementById('servicesGrid');
  const countBadge = document.getElementById('servicesCountBadge');
  if (!grid) return;

  let list = state.services;
  if (state.currentCategory !== 'todos') {
    list = list.filter(s => s.category === state.currentCategory);
  }

  if (countBadge) {
    countBadge.innerText = `${list.length} procedimentos disponíveis`;
  }

  if (list.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">Nenhum procedimento encontrado nesta categoria.</div>`;
    return;
  }

  grid.innerHTML = list.map(s => `
    <div class="service-card">
      <div>
        <div class="card-category">${escapeHtml(s.category)}</div>
        <h3 class="card-title">${escapeHtml(s.name)}</h3>
        <p class="card-desc">${escapeHtml(s.description || 'Procedimento realizado por especialistas capacitados.')}</p>
      </div>
      <div>
        <div class="card-meta">
          ${(s.sobConsulta || Number(s.price) === 0) ? 
            `<span class="card-price" style="font-size: 1.05rem; color: var(--secondary); font-weight: 700;">💬 Sob Consulta</span>` : 
            `<span class="card-price">R$ ${Number(s.price).toFixed(2).replace('.', ',')}</span>`
          }
          <span class="card-duration">⏱️ ${s.duration} min</span>
        </div>
        <button class="btn-book-service" onclick="startBooking('${s.id}')">
          📅 Agendar Horário
        </button>
      </div>
    </div>
  `).join('');
}

// --- BOOKING WIZARD (AGENDAMENTO PASSO A PASSO) ---
function startBooking(serviceId) {
  state.wizard.step = 1;
  state.wizard.serviceId = serviceId || (state.services[0] ? state.services[0].id : '');
  state.wizard.professionalId = state.professionals[0] ? state.professionals[0].id : '';
  state.wizard.date = new Date().toISOString().split('T')[0];
  state.wizard.time = '';
  state.wizard.patientName = '';
  state.wizard.patientPhone = '';
  state.wizard.patientCpf = '';
  state.wizard.notes = '';

  // Clear inputs in DOM for fresh new booking
  const nameInput = document.getElementById('wzPatientName');
  if (nameInput) nameInput.value = '';
  const phoneInput = document.getElementById('wzPatientPhone');
  if (phoneInput) phoneInput.value = '';
  const cpfInput = document.getElementById('wzPatientCpf');
  if (cpfInput) cpfInput.value = '';
  const notesInput = document.getElementById('wzPatientNotes');
  if (notesInput) notesInput.value = '';

  // Ensure footer buttons are always restored and visible
  const footerButtons = document.getElementById('wizardButtons');
  if (footerButtons) footerButtons.style.display = 'flex';

  populateWizardSelects();
  updateWizardUI();
  openModal('bookingModal');
}

function goToWizardStep(stepNumber) {
  if (stepNumber === 2 && !state.wizard.serviceId) {
    showToast('Selecione primeiro o procedimento.', 'warning');
    return;
  }
  if (stepNumber === 3 && (!state.wizard.serviceId || !state.wizard.professionalId)) {
    showToast('Selecione o procedimento e o profissional.', 'warning');
    return;
  }
  if (stepNumber === 4 && (!state.wizard.serviceId || !state.wizard.professionalId || !state.wizard.date || !state.wizard.time)) {
    showToast('Selecione a data e o horário antes de preencher os dados.', 'warning');
    return;
  }
  state.wizard.step = stepNumber;
  updateWizardUI();
}

function selectDoctor(docId) {
  state.wizard.professionalId = docId;
  const select = document.getElementById('wzDoctorSelect');
  if (select) select.value = docId;
  populateWizardSelects();
  generateTimeSlots();
}

function populateWizardSelects() {
  const serviceSelect = document.getElementById('wzServiceSelect');
  if (serviceSelect) {
    serviceSelect.innerHTML = state.services.map(s => 
      `<option value="${s.id}" ${s.id === state.wizard.serviceId ? 'selected' : ''}>${escapeHtml(s.name)} - ${(s.sobConsulta || Number(s.price) === 0) ? 'Sob Consulta' : 'R$ ' + Number(s.price).toFixed(2).replace('.', ',')}</option>`
    ).join('');
    onWizardServiceChange();
  }

  // Populate Visual Doctor Cards
  const doctorCardsList = document.getElementById('wzDoctorCardsList');
  if (doctorCardsList) {
    if (!state.professionals || state.professionals.length === 0) {
      doctorCardsList.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1rem;">Nenhum profissional cadastrado no momento.</div>`;
    } else {
      doctorCardsList.innerHTML = state.professionals.map(p => {
        const isSelected = p.id === state.wizard.professionalId;
        return `
          <div class="doctor-card-select ${isSelected ? 'selected' : ''}" onclick="selectDoctor('${p.id}')">
            <span style="font-size: 2rem;">${p.avatar || '👩‍⚕️'}</span>
            <div style="flex: 1;">
              <div style="font-weight: 700; color: var(--text-main); font-size: 0.95rem;">${escapeHtml(p.name)}</div>
              <div style="font-size: 0.82rem; color: var(--secondary); font-weight: 600;">${escapeHtml(p.role)}</div>
              ${p.registry ? `<div style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(p.registry)}</div>` : ''}
              <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">${(p.specialties || []).join(', ')}</div>
            </div>
            <div style="font-size: 1.25rem;">${isSelected ? '✅' : '⚪'}</div>
          </div>
        `;
      }).join('');
    }
  }

  // Populate fallback select
  const doctorSelect = document.getElementById('wzDoctorSelect');
  if (doctorSelect) {
    doctorSelect.innerHTML = state.professionals.map(p => 
      `<option value="${p.id}" ${p.id === state.wizard.professionalId ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.role)})</option>`
    ).join('');
    onWizardDoctorChange();
  }
}

function onWizardServiceChange() {
  const select = document.getElementById('wzServiceSelect');
  const details = document.getElementById('wzServiceDetails');
  state.wizard.serviceId = select.value;
  const s = state.services.find(srv => srv.id === select.value);
  if (s && details) {
    const isSob = Boolean(s.sobConsulta) || Number(s.price) === 0;
    const priceDisplay = isSob 
      ? '<span style="color: var(--secondary); font-weight: 700;">💬 Preço Sob Consulta (Avaliação)</span>' 
      : `R$ ${Number(s.price).toFixed(2).replace('.', ',')}`;
    details.innerHTML = `
      <div style="font-weight: 700; color: var(--primary);">${escapeHtml(s.name)}</div>
      <div style="font-size: 0.85rem; color: var(--text-muted); margin: 4px 0;">Categoria: ${escapeHtml(s.category)} | Duração estimada: ${s.duration} min</div>
      <div style="font-size: 1.1rem; font-weight: 800; color: var(--text-main); margin-top: 6px;">Valor: ${priceDisplay}</div>
      <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 6px;">${escapeHtml(s.description || '')}</div>
    `;
  }
}

function onWizardDoctorChange() {
  const select = document.getElementById('wzDoctorSelect');
  const details = document.getElementById('wzDoctorDetails');
  state.wizard.professionalId = select.value;
  const doc = state.professionals.find(p => p.id === select.value);
  if (doc && details) {
    details.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 1.6rem;">${doc.avatar || '👩‍⚕️'}</span>
        <div>
          <div style="font-weight: 700; color: var(--secondary);">${escapeHtml(doc.name)}</div>
          <div style="font-size: 0.85rem; color: var(--text-muted);">${escapeHtml(doc.role)} - ${escapeHtml(doc.registry || 'Atendimento Clínico')}</div>
        </div>
      </div>
      <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 8px;">
        <strong>Especialidades:</strong> ${(doc.specialties || []).join(', ')}
      </div>
    `;
  }
  generateTimeSlots();
}

function generateTimeSlots() {
  const grid = document.getElementById('wzSlotsGrid');
  const dateInput = document.getElementById('wzDateInput');
  if (!grid || !dateInput) return;

  state.wizard.date = dateInput.value;
  const selectedDate = dateInput.value;
  const selectedDoctorId = state.wizard.professionalId;

  // Find booked slots for this doctor on this day
  const bookedTimes = state.appointments
    .filter(a => a.date === selectedDate && a.professionalId === selectedDoctorId && a.status !== 'Cancelado')
    .map(a => a.time);

  grid.innerHTML = BASE_TIME_SLOTS.map(t => {
    const isBooked = bookedTimes.includes(t);
    const isSelected = state.wizard.time === t;
    return `
      <button type="button" 
        class="slot-btn ${isBooked ? 'disabled' : ''} ${isSelected ? 'selected' : ''}" 
        ${isBooked ? 'disabled' : ''}
        onclick="selectSlot('${t}')">
        ${t}
      </button>
    `;
  }).join('');
}

function selectSlot(timeStr) {
  state.wizard.time = timeStr;
  document.querySelectorAll('.slot-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.innerText.trim() === timeStr);
  });
}

function updateWizardUI() {
  const step = state.wizard.step;
  for (let i = 1; i <= 5; i++) {
    const el = document.getElementById(`wizardStep${i}`);
    if (el) el.style.display = i === step ? 'block' : 'none';

    const ind = document.getElementById(`stepIndicator${i}`);
    if (ind) {
      ind.classList.toggle('active', i === step);
      ind.classList.toggle('done', i < step);
    }
  }

  const btnPrev = document.getElementById('btnWzPrev');
  const btnNext = document.getElementById('btnWzNext');
  const footerButtons = document.getElementById('wizardButtons');

  if (footerButtons) {
    footerButtons.style.display = (step === 5) ? 'none' : 'flex';
  }

  if (step === 1) {
    btnPrev.style.display = 'none';
    btnNext.innerText = 'Continuar: Escolher Médico ➔';
    btnNext.style.display = 'inline-flex';
  } else if (step === 2) {
    btnPrev.style.display = 'inline-flex';
    btnNext.innerText = 'Continuar: Data e Horário ➔';
    btnNext.style.display = 'inline-flex';
  } else if (step === 3) {
    btnPrev.style.display = 'inline-flex';
    btnNext.innerText = 'Continuar: Meus Dados ➔';
    btnNext.style.display = 'inline-flex';
    generateTimeSlots();
  } else if (step === 4) {
    btnPrev.style.display = 'inline-flex';
    btnNext.innerText = 'Confirmar Agendamento e Notificar Débora ✨';
    btnNext.style.display = 'inline-flex';
  } else if (step === 5) {
    if (footerButtons) footerButtons.style.display = 'none';
  }
}

function prevWizardStep() {
  if (state.wizard.step > 1) {
    state.wizard.step--;
    updateWizardUI();
  }
}

async function nextWizardStep() {
  const step = state.wizard.step;

  if (step === 1) {
    if (!state.wizard.serviceId) {
      showToast('Selecione um procedimento para continuar.', 'warning');
      return;
    }
    state.wizard.step = 2;
    updateWizardUI();
  } else if (step === 2) {
    if (!state.wizard.professionalId) {
      showToast('Selecione o profissional/médico.', 'warning');
      return;
    }
    state.wizard.step = 3;
    updateWizardUI();
  } else if (step === 3) {
    const dateInput = document.getElementById('wzDateInput');
    state.wizard.date = dateInput.value;
    if (!state.wizard.date) {
      showToast('Selecione a data da consulta.', 'warning');
      return;
    }
    if (!state.wizard.time) {
      showToast('Selecione um horário disponível para a consulta.', 'warning');
      return;
    }
    state.wizard.step = 4;
    updateWizardUI();
  } else if (step === 4) {
    const name = document.getElementById('wzPatientName').value.trim();
    const phone = document.getElementById('wzPatientPhone').value.trim();
    const cpf = document.getElementById('wzPatientCpf').value.trim();
    const notes = document.getElementById('wzPatientNotes').value.trim();

    if (!name || name.length < 3) {
      showToast('Por favor, informe seu nome completo.', 'warning');
      return;
    }
    if (!phone || phone.length < 8) {
      showToast('Por favor, informe um telefone/WhatsApp válido.', 'warning');
      return;
    }

    state.wizard.patientName = name;
    state.wizard.patientPhone = phone;
    state.wizard.patientCpf = cpf;
    state.wizard.notes = notes;

    await submitBooking();
  }
}

// Submit Booking to Backend + WhatsApp Débora trigger
async function submitBooking() {
  const service = state.services.find(s => s.id === state.wizard.serviceId) || {};
  const professional = state.professionals.find(p => p.id === state.wizard.professionalId) || {};

  const localApt = {
    id: 'apt-' + Date.now(),
    patientName: state.wizard.patientName,
    patientPhone: state.wizard.patientPhone,
    patientCpf: state.wizard.patientCpf,
    serviceId: state.wizard.serviceId,
    serviceName: service.name || 'Procedimento',
    professionalId: professional.id,
    professionalName: professional.name || 'Especialista',
    date: state.wizard.date,
    time: state.wizard.time,
    status: 'Confirmado',
    price: Number(service.price || 0),
    paymentMethod: 'Pendente',
    notes: state.wizard.notes
  };

  let whatsappUrl = '';
  let receptionPhone = state.settings.receptionPhone || '319860668785';

  try {
    const res = await apiFetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(localApt)
    });
    if (res.ok) {
      const result = await res.json();
      whatsappUrl = result.whatsappUrl;
      receptionPhone = result.receptionPhone || receptionPhone;
    }
  } catch (err) {
    // Offline fallback
  }

  // If no whatsappUrl from backend, generate client-side
  if (!whatsappUrl) {
    const cleanPhone = receptionPhone.replace(/\D/g, '');
    const target = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const text = 
`🌸 *NOVO AGENDAMENTO - ${state.settings.clinicName || 'EspaçoVida'}* 🌸
Olá Débora! Um novo agendamento foi realizado pelo aplicativo:

👤 *Paciente:* ${localApt.patientName}
📞 *Telefone:* ${localApt.patientPhone}
${localApt.patientCpf ? `📄 *CPF:* ${localApt.patientCpf}\n` : ''}🩺 *Procedimento:* ${localApt.serviceName}
👩‍⚕️ *Profissional:* ${localApt.professionalName}
📅 *Data:* ${localApt.date}
⏰ *Horário:* ${localApt.time}
💰 *Valor:* R$ ${Number(localApt.price).toFixed(2).replace('.', ',')}
${localApt.notes ? `📝 *Observações:* ${localApt.notes}\n` : ''}
Favor confirmar o horário na agenda da clínica! ✨`;

    whatsappUrl = `https://api.whatsapp.com/send?phone=${target}&text=${encodeURIComponent(text)}`;
  }

  // Update local state & storage
  state.appointments.unshift(localApt);
  let pat = state.patients.find(p => p.phone.replace(/\D/g, '') === localApt.patientPhone.replace(/\D/g, ''));
  if (!pat) {
    pat = {
      id: 'pat-' + Date.now(),
      name: localApt.patientName,
      phone: localApt.patientPhone,
      cpf: localApt.patientCpf,
      birthDate: '',
      allergies: 'Nenhuma informada',
      totalAppointments: 1,
      lastVisit: localApt.date,
      records: []
    };
    state.patients.push(pat);
  } else {
    pat.totalAppointments = (pat.totalAppointments || 0) + 1;
    pat.lastVisit = localApt.date;
  }
  saveLocalBackup();

  // Show Step 5 confirmation
  state.wizard.step = 5;
  updateWizardUI();

  const zapBtn = document.getElementById('btnSendZapDebora');
  const summaryCard = document.getElementById('wzSummaryCard');

  if (summaryCard) {
    summaryCard.innerHTML = `
      <div style="margin-bottom: 4px;"><strong>Procedimento:</strong> ${escapeHtml(localApt.serviceName)}</div>
      <div style="margin-bottom: 4px;"><strong>Médico/Especialista:</strong> ${escapeHtml(localApt.professionalName)}</div>
      <div style="margin-bottom: 4px;"><strong>Data e Hora:</strong> ${formatDateBR(localApt.date)} às ${localApt.time}</div>
      <div style="margin-bottom: 4px;"><strong>Paciente:</strong> ${escapeHtml(localApt.patientName)} (${escapeHtml(localApt.patientPhone)})</div>
      <div><strong>Valor:</strong> R$ ${Number(localApt.price).toFixed(2).replace('.', ',')}</div>
    `;
  }

  if (zapBtn) {
    zapBtn.href = whatsappUrl;
    zapBtn.innerText = `💬 Enviar Confirmação para Débora no WhatsApp (${receptionPhone})`;
  }

  showToast('Agendamento registrado com sucesso!', 'success');
  renderAdminOverview();
}

// --- MEUS AGENDAMENTOS (PACIENTE) ---
function openMyBookingsModal() {
  openModal('myBookingsModal');
}

function searchMyBookings() {
  const input = document.getElementById('myPhoneSearchInput');
  const list = document.getElementById('myBookingsList');
  if (!input || !list) return;

  const phone = input.value.replace(/\D/g, '');
  if (!phone) {
    showToast('Digite o seu número de telefone.', 'warning');
    return;
  }

  const matches = state.appointments.filter(a => a.patientPhone && a.patientPhone.replace(/\D/g, '').includes(phone));
  if (matches.length === 0) {
    list.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1.5rem;">Nenhum agendamento encontrado para este número.</div>`;
    return;
  }

  list.innerHTML = matches.map(a => `
    <div style="background: var(--bg-main); padding: 1rem; border-radius: var(--radius-sm); border-left: 4px solid var(--primary);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
        <strong style="color: var(--primary);">${escapeHtml(a.serviceName)}</strong>
        <span class="status-badge ${statusClass(a.status)}">${a.status}</span>
      </div>
      <div style="font-size: 0.85rem; color: var(--text-muted);">
        📅 ${formatDateBR(a.date)} às <strong>${a.time}</strong> com <strong>${escapeHtml(a.professionalName)}</strong>
      </div>
      <div style="font-size: 0.85rem; margin-top: 6px;">
        Valor: R$ ${Number(a.price).toFixed(2).replace('.', ',')} | Pagamento: ${a.paymentMethod}
      </div>
    </div>
  `).join('');
}

// --- ADMIN / RECEPÇÃO PANEL ---
async function loadAdminData() {
  await loadAppData();
  renderAdminOverview();
  loadAppointments();
  renderPatientsTable();
  renderDoctorsTable();
  renderServicesAdminTable();
  checkAndNotifyTomorrowReminders();
}

function checkAndNotifyTomorrowReminders() {
  updateTomorrowReminderSummary();
  const tomorrow = getTomorrowDate();
  const pendingApts = (state.appointments || []).filter(a => a.date === tomorrow && a.status !== 'Cancelado' && !a.reminderSent && a.reminderDecision !== 'nao_enviar');
  if (pendingApts.length > 0) {
    showToast(`🔔 Alerta: Existem ${pendingApts.length} agendamento(s) para amanhã aguardando sua decisão de envio de lembrete!`, 'warning', 6000);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('EspaçoVida', {
          body: `Existem ${pendingApts.length} consultas marcadas para amanhã aguardando decisão de lembrete no WhatsApp.`,
          icon: 'logo.png'
        });
      } catch (_) {}
    }
  }
}

function renderAdminOverview() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  // 7 days ago limit
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().split('T')[0];

  // Current month prefix: YYYY-MM
  const currentMonthPrefix = todayStr.substring(0, 7);

  let dailyTotal = 0;
  let dailyCount = 0;
  let weeklyTotal = 0;
  let weeklyCount = 0;
  let monthlyTotal = 0;
  let monthlyCount = 0;

  const validApts = (state.appointments || []).filter(a => a.status !== 'Cancelado');

  validApts.forEach(apt => {
    const p = Number(apt.price) || 0;
    const d = apt.date;
    if (!d) return;

    if (d === todayStr) {
      dailyTotal += p;
      dailyCount++;
    }
    if (d >= weekAgoStr && d <= todayStr) {
      weeklyTotal += p;
      weeklyCount++;
    }
    if (d.startsWith(currentMonthPrefix)) {
      monthlyTotal += p;
      monthlyCount++;
    }
  });

  const aptsTodayAll = (state.appointments || []).filter(a => a.date === todayStr);

  const elDaily = document.getElementById('statRevenueDaily');
  const elCountDaily = document.getElementById('statCountDaily');
  const elWeekly = document.getElementById('statRevenueWeekly');
  const elCountWeekly = document.getElementById('statCountWeekly');
  const elMonthly = document.getElementById('statRevenueMonthly');
  const elCountMonthly = document.getElementById('statCountMonthly');

  if (elDaily) elDaily.innerText = `R$ ${dailyTotal.toFixed(2).replace('.', ',')}`;
  if (elCountDaily) elCountDaily.innerText = `${dailyCount} atendimento(s) hoje`;

  if (elWeekly) elWeekly.innerText = `R$ ${weeklyTotal.toFixed(2).replace('.', ',')}`;
  if (elCountWeekly) elCountWeekly.innerText = `${weeklyCount} atendimento(s) em 7 dias`;

  if (elMonthly) elMonthly.innerText = `R$ ${monthlyTotal.toFixed(2).replace('.', ',')}`;
  if (elCountMonthly) elCountMonthly.innerText = `${monthlyCount} atendimento(s) este mês`;

  const elTodayCount = document.getElementById('statTodayCount');
  if (elTodayCount) elTodayCount.innerText = aptsTodayAll.length;

  const elPatientsCount = document.getElementById('statPatientsCount');
  if (elPatientsCount) elPatientsCount.innerText = state.patients.length;

  const elDoctorsCount = document.getElementById('statDoctorsCount');
  if (elDoctorsCount) elDoctorsCount.innerText = state.professionals.length;
}

function switchAdminTab(tabName, btn) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.admin-tab-content').forEach(c => c.style.display = 'none');

  if (btn) btn.classList.add('active');

  const tabMap = {
    agenda: 'tabAgenda',
    pacientes: 'tabPacientes',
    medicos: 'tabMedicos',
    servicos: 'tabServicos',
    config: 'tabConfig'
  };

  const target = document.getElementById(tabMap[tabName]);
  if (target) target.style.display = 'block';

  if (tabName === 'agenda') loadAppointments();
  if (tabName === 'pacientes') renderPatientsTable();
  if (tabName === 'medicos') renderDoctorsTable();
  if (tabName === 'servicos') renderServicesAdminTable();
}

// TAB 1: AGENDA TABLE
function loadAppointments() {
  updateTomorrowReminderSummary();
  const tableBody = document.getElementById('appointmentsTableBody');
  const filterDate = document.getElementById('filterAptDate').value;
  const filterStatus = document.getElementById('filterAptStatus').value;
  const countLabel = document.getElementById('appointmentsCountLabel');

  let list = state.appointments;
  if (filterDate) list = list.filter(a => a.date === filterDate);
  if (filterStatus && filterStatus !== 'todos') list = list.filter(a => a.status === filterStatus);

  if (countLabel) countLabel.innerText = `Mostrando ${list.length} consulta(s)`;

  if (list.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhuma consulta agendada para esta data ou filtro.</td></tr>`;
    return;
  }

  tableBody.innerHTML = list.map(a => `
    <tr>
      <td>
        <strong>${a.time}</strong><br>
        <small style="color: var(--text-muted);">${formatDateBR(a.date)}</small>
      </td>
      <td>
        <strong>${escapeHtml(a.patientName)}</strong><br>
        <small style="color: var(--text-muted);">${escapeHtml(a.patientPhone)}</small>
      </td>
      <td>${escapeHtml(a.serviceName)}</td>
      <td>${escapeHtml(a.professionalName)}</td>
      <td><strong>R$ ${Number(a.price).toFixed(2).replace('.', ',')}</strong></td>
      <td><span class="status-badge ${statusClass(a.status)}">${a.status}</span></td>
      <td>
        <div class="action-buttons">
          <button class="btn-icon" title="Enviar Lembrete WhatsApp" onclick="sendWhatsAppReminder('${a.id}')">💬</button>
          <button class="btn-icon" title="Editar Agendamento" onclick="openEditAptModal('${a.id}')">✏️</button>
          <button class="btn-icon" title="Excluir Agendamento" style="color: var(--danger);" onclick="quickDeleteApt('${a.id}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// --- LEMBRETES DO DIA ANTERIOR (WHATSAPP COM CONTROLE DA ADMINISTRADORA) ---
let currentReminderFilter = 'all';
let pendingReminderAptId = null;

function getTomorrowDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function filterTodayAppointments() {
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('filterAptDate');
  if (dateInput) dateInput.value = today;
  loadAppointments();
}

function filterTomorrowAppointments() {
  const tomorrow = getTomorrowDate();
  const dateInput = document.getElementById('filterAptDate');
  if (dateInput) dateInput.value = tomorrow;
  loadAppointments();
}

function updateTomorrowReminderSummary() {
  const tomorrow = getTomorrowDate();
  const tomorrowApts = (state.appointments || []).filter(a => a.date === tomorrow && a.status !== 'Cancelado');
  
  // Pendentes: ainda não enviado e não dispensado pela administradora
  const pendingApts = tomorrowApts.filter(a => !a.reminderSent && a.reminderDecision !== 'nao_enviar');
  const sentApts = tomorrowApts.filter(a => !!a.reminderSent);
  const dismissedApts = tomorrowApts.filter(a => a.reminderDecision === 'nao_enviar');
  
  // 1. Atualiza Botão do Sino de Alerta e Contador
  const bellBtn = document.getElementById('btnTomorrowAlerts');
  const badgeEl = document.getElementById('alertsBadgeCount');
  const btnText = document.getElementById('alertsButtonText');
  
  if (badgeEl && bellBtn) {
    if (pendingApts.length > 0) {
      badgeEl.innerText = pendingApts.length;
      badgeEl.style.display = 'inline-block';
      bellBtn.classList.add('has-alerts');
      if (btnText) btnText.innerText = `Lembretes (${pendingApts.length} pendentes)`;
    } else {
      badgeEl.style.display = 'none';
      bellBtn.classList.remove('has-alerts');
      if (btnText) btnText.innerText = 'Lembretes de Amanhã';
    }
  }

  // 2. Atualiza Banner de Alerta Visual no Topo do Painel
  const alertBanner = document.getElementById('tomorrowAlertBanner');
  const alertBannerText = document.getElementById('tomorrowAlertBannerText');
  const alertBannerCount = document.getElementById('alertBannerCount');
  if (alertBanner) {
    if (pendingApts.length > 0) {
      alertBanner.style.display = 'flex';
      if (alertBannerCount) alertBannerCount.innerText = pendingApts.length;
      if (alertBannerText) {
        alertBannerText.innerText = `Você tem ${pendingApts.length} paciente(s) com consulta amanhã (${formatDateBR(tomorrow)}) aguardando sua decisão de envio de lembrete no WhatsApp.`;
      }
    } else {
      alertBanner.style.display = 'none';
    }
  }

  // 3. Atualiza Resumo no Card da Aba Agenda
  const summaryEl = document.getElementById('tomorrowReminderSummary');
  if (summaryEl) {
    if (tomorrowApts.length === 0) {
      summaryEl.innerText = `Nenhuma consulta agendada para amanhã (${formatDateBR(tomorrow)}).`;
    } else {
      summaryEl.innerText = `${tomorrowApts.length} consulta(s) amanhã: ${sentApts.length} enviado(s), ${pendingApts.length} aguardando sua decisão, ${dismissedApts.length} dispensado(s).`;
    }
  }
}

function dismissAlertBanner() {
  const alertBanner = document.getElementById('tomorrowAlertBanner');
  if (alertBanner) alertBanner.style.display = 'none';
}

function filterReminderList(filter) {
  currentReminderFilter = filter;
  renderTomorrowRemindersList();
}

function openSendTomorrowRemindersModal() {
  currentReminderFilter = 'all';
  renderTomorrowRemindersList();
  openModal('tomorrowRemindersModal');
}

function renderTomorrowRemindersList() {
  const tomorrow = getTomorrowDate();
  const tomorrowApts = (state.appointments || []).filter(a => a.date === tomorrow && a.status !== 'Cancelado');
  const list = document.getElementById('tomorrowRemindersList');
  const subheading = document.getElementById('tomorrowModalSubheading');
  if (!list) return;

  if (subheading) {
    subheading.innerText = `Consultas agendadas para amanhã (${formatDateBR(tomorrow)}) - Total: ${tomorrowApts.length}`;
  }

  if (tomorrowApts.length === 0) {
    list.innerHTML = `
      <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
        📅 Nenhuma consulta agendada para amanhã (${formatDateBR(tomorrow)}).
      </div>
    `;
    return;
  }

  let filtered = tomorrowApts;
  if (currentReminderFilter === 'pending') {
    filtered = tomorrowApts.filter(a => !a.reminderSent && a.reminderDecision !== 'nao_enviar');
  } else if (currentReminderFilter === 'sent') {
    filtered = tomorrowApts.filter(a => !!a.reminderSent);
  } else if (currentReminderFilter === 'dismissed') {
    filtered = tomorrowApts.filter(a => a.reminderDecision === 'nao_enviar');
  }

  if (filtered.length === 0) {
    list.innerHTML = `
      <div style="text-align: center; padding: 2rem 1rem; color: var(--text-muted); font-size: 0.9rem;">
        Nenhum agendamento encontrado no filtro selecionado (${currentReminderFilter}).
      </div>
    `;
    return;
  }

  list.innerHTML = filtered.map(a => {
    let statusClass = 'status-pending';
    let statusTag = '<span class="reminder-status-tag tag-pending">⏳ Aguardando Sua Decisão</span>';
    let buttonsHtml = '';

    if (a.reminderSent) {
      statusClass = 'status-sent';
      const timeSent = a.reminderSentAt ? ` (${a.reminderSentAt})` : '';
      statusTag = `<span class="reminder-status-tag tag-sent">✅ Lembrete Enviado${timeSent}</span>`;
      buttonsHtml = `
        <button class="btn btn-whatsapp" style="font-size: 0.78rem; padding: 5px 10px;" onclick="promptConfirmReminder('${a.id}')">
          🔄 Reenviar Zap
        </button>
        <button class="btn btn-outline" style="font-size: 0.78rem; padding: 5px 8px; color: var(--text-muted);" onclick="setReminderDecision('${a.id}', 'nao_enviar')">
          🚫 Marcar Não Enviar
        </button>
      `;
    } else if (a.reminderDecision === 'nao_enviar') {
      statusClass = 'status-dismissed';
      statusTag = `<span class="reminder-status-tag tag-dismissed">🚫 Decidido Não Enviar</span>`;
      buttonsHtml = `
        <button class="btn btn-whatsapp" style="font-size: 0.78rem; padding: 5px 10px;" onclick="promptConfirmReminder('${a.id}')">
          💬 Decidir Enviar Zap
        </button>
        <button class="btn btn-outline" style="font-size: 0.78rem; padding: 5px 8px;" onclick="setReminderDecision('${a.id}', null)">
          ↩️ Voltar p/ Pendente
        </button>
      `;
    } else {
      // Pendente de decisão
      statusClass = 'status-pending';
      statusTag = '<span class="reminder-status-tag tag-pending">⏳ Aguardando Sua Decisão</span>';
      buttonsHtml = `
        <button class="btn btn-whatsapp" style="font-size: 0.82rem; padding: 6px 12px; font-weight: 700;" onclick="promptConfirmReminder('${a.id}')">
          💬 Decidir Enviar Zap
        </button>
        <button class="btn btn-outline" style="font-size: 0.8rem; padding: 6px 10px; color: #DC2626;" onclick="setReminderDecision('${a.id}', 'nao_enviar')">
          🚫 Não Enviar
        </button>
      `;
    }

    return `
      <div class="reminder-card-item ${statusClass}">
        <div style="flex: 1; min-width: 240px;">
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 3px;">
            <strong style="color: var(--text-main); font-size: 0.95rem;">${escapeHtml(a.patientName)}</strong>
            <span style="font-weight: 800; color: var(--primary);">⏰ ${a.time}</span>
            ${statusTag}
          </div>
          <div style="font-size: 0.82rem; color: var(--text-muted);">
            📞 <strong>${escapeHtml(a.patientPhone)}</strong> | 🩺 ${escapeHtml(a.serviceName)} (${escapeHtml(a.professionalName)})
          </div>
        </div>
        <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap;">
          ${buttonsHtml}
        </div>
      </div>
    `;
  }).join('');
}

// Monta a mensagem personalizada do WhatsApp
function buildReminderMessageText(apt) {
  const clinic = state.settings.clinicName || 'EspaçoVida';
  const isTomorrow = apt.date === getTomorrowDate();
  const diaTexto = isTomorrow ? 'AMANHÃ' : `no dia ${formatDateBR(apt.date)}`;

  return (
`🌿 *LEMBRETE DE CONSULTA - ${clinic}* 🌿
Olá, *${apt.patientName}*! Tudo bem?

Passando para confirmar o seu agendamento conosco para *${diaTexto}*:
📅 *Data:* ${formatDateBR(apt.date)}
⏰ *Horário:* ${apt.time}
🩺 *Procedimento:* ${apt.serviceName}
👩‍⚕️ *Profissional:* ${apt.professionalName}

Por favor, responda a esta mensagem para confirmar seu atendimento:
1️⃣ para *CONFIRMAR* sua presença
2️⃣ para *REAGENDAR* seu horário

A *${clinic}* agradece sua atenção! Até breve. ✨`
  );
}

// Abre janela de confirmação da administradora com prévia da mensagem
function promptConfirmReminder(aptId) {
  const apt = state.appointments.find(a => a.id === aptId);
  if (!apt) return;

  pendingReminderAptId = aptId;
  const nameEl = document.getElementById('confirmPatientName');
  const phoneEl = document.getElementById('confirmPatientPhone');
  const timeEl = document.getElementById('confirmPatientTime');
  const serviceEl = document.getElementById('confirmPatientService');
  const doctorEl = document.getElementById('confirmPatientDoctor');
  const previewEl = document.getElementById('confirmMessagePreview');

  if (nameEl) nameEl.innerText = apt.patientName;
  if (phoneEl) phoneEl.innerText = apt.patientPhone;
  if (timeEl) timeEl.innerText = `${formatDateBR(apt.date)} às ${apt.time}`;
  if (serviceEl) serviceEl.innerText = apt.serviceName;
  if (doctorEl) doctorEl.innerText = apt.professionalName;

  const text = buildReminderMessageText(apt);
  if (previewEl) previewEl.innerText = text;

  openModal('confirmReminderModal');
}

// Disparo real feito SOMENTE após confirmação voluntária da administradora
async function executeSendWhatsAppReminder() {
  if (!pendingReminderAptId) return;
  const apt = state.appointments.find(a => a.id === pendingReminderAptId);
  if (!apt) return;

  const phone = (apt.patientPhone || '').replace(/\D/g, '');
  const target = phone.startsWith('55') ? phone : `55${phone}`;
  const text = buildReminderMessageText(apt);

  apt.reminderSent = true;
  const now = new Date();
  apt.reminderSentAt = `${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} (${formatDateBR(now.toISOString().split('T')[0])})`;
  apt.reminderDecision = 'enviado';

  saveLocalBackup();

  try {
    await apiFetch(`/api/appointments/${apt.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reminderSent: true,
        reminderSentAt: apt.reminderSentAt,
        reminderDecision: 'enviado'
      })
    });
  } catch (err) {
    console.warn('Sync offline:', err);
  }

  // Abre o WhatsApp com a mensagem pronta para enviar
  window.open(`https://api.whatsapp.com/send?phone=${target}&text=${encodeURIComponent(text)}`, '_blank');
  showToast(`✅ Lembrete confirmado e WhatsApp aberto para ${apt.patientName}!`, 'success');

  closeModal('confirmReminderModal');
  renderTomorrowRemindersList();
  updateTomorrowReminderSummary();
  loadAppointments();
}

// Marcar como "Não Enviar" para este paciente específico
async function markReminderAsDoNotSend() {
  if (!pendingReminderAptId) return;
  await setReminderDecision(pendingReminderAptId, 'nao_enviar');
  closeModal('confirmReminderModal');
}

// Atualiza a decisão da administradora (enviar / nao_enviar / pendente)
async function setReminderDecision(aptId, decision) {
  const apt = state.appointments.find(a => a.id === aptId);
  if (!apt) return;

  apt.reminderDecision = decision;
  if (decision === 'nao_enviar') {
    apt.reminderSent = false;
  }
  saveLocalBackup();

  try {
    await apiFetch(`/api/appointments/${apt.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reminderDecision: decision,
        reminderSent: apt.reminderSent
      })
    });
  } catch (err) {
    console.warn('Sync offline:', err);
  }

  if (decision === 'nao_enviar') {
    showToast(`Lembrete para ${apt.patientName} marcado como "Não Enviar".`, 'info');
  } else {
    showToast(`Status de lembrete para ${apt.patientName} retornado para Pendente.`, 'info');
  }

  renderTomorrowRemindersList();
  updateTomorrowReminderSummary();
  loadAppointments();
}

// Dispensar todos os lembretes pendentes de amanhã de uma só vez
async function dismissAllTomorrowReminders() {
  const tomorrow = getTomorrowDate();
  const pendingApts = (state.appointments || []).filter(a => a.date === tomorrow && a.status !== 'Cancelado' && !a.reminderSent && a.reminderDecision !== 'nao_enviar');

  if (pendingApts.length === 0) {
    showToast('Não há lembretes pendentes para dispensar.', 'info');
    return;
  }

  if (!confirm(`Deseja marcar todos os ${pendingApts.length} agendamentos pendentes de amanhã como "Não Enviar"?`)) {
    return;
  }

  pendingApts.forEach(a => {
    a.reminderDecision = 'nao_enviar';
  });

  saveLocalBackup();

  for (const a of pendingApts) {
    try {
      await apiFetch(`/api/appointments/${a.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminderDecision: 'nao_enviar' })
      });
    } catch (_) {}
  }

  showToast(`${pendingApts.length} lembrete(s) marcado(s) como "Não Enviar".`, 'info');
  renderTomorrowRemindersList();
  updateTomorrowReminderSummary();
  loadAppointments();
}

// Redireciona o clique da tabela geral para a confirmação segura
function sendWhatsAppReminder(aptId) {
  promptConfirmReminder(aptId);
}

// EDIT APPOINTMENT MODAL
function openEditAptModal(aptId) {
  const apt = state.appointments.find(a => a.id === aptId);
  if (!apt) return;

  document.getElementById('editAptId').value = apt.id;
  document.getElementById('editAptPatient').value = apt.patientName;
  document.getElementById('editAptPhone').value = apt.patientPhone;
  document.getElementById('editAptDate').value = apt.date;
  document.getElementById('editAptTime').value = apt.time;
  document.getElementById('editAptPrice').value = Number(apt.price || 0).toFixed(2);
  document.getElementById('editAptStatus').value = apt.status;
  document.getElementById('editAptPayment').value = apt.paymentMethod || 'Pendente';
  document.getElementById('editAptNotes').value = apt.notes || '';

  const docSelect = document.getElementById('editAptDoctor');
  docSelect.innerHTML = state.professionals.map(p => 
    `<option value="${p.id}" ${p.id === apt.professionalId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
  ).join('');

  const srvSelect = document.getElementById('editAptService');
  srvSelect.innerHTML = state.services.map(s => 
    `<option value="${s.id}" ${s.id === apt.serviceId ? 'selected' : ''}>${escapeHtml(s.name)} - R$ ${Number(s.price).toFixed(2).replace('.', ',')}</option>`
  ).join('');

  openModal('editAptModal');
}

function onEditAptServiceChange() {
  const srvSelect = document.getElementById('editAptService');
  const priceInput = document.getElementById('editAptPrice');
  const srv = state.services.find(s => s.id === srvSelect.value);
  if (srv && priceInput) {
    priceInput.value = Number(srv.price || 0).toFixed(2);
  }
}

async function saveAppointmentEdit() {
  const aptId = document.getElementById('editAptId').value;
  const customPrice = parseFloat(document.getElementById('editAptPrice').value) || 0;
  const payload = {
    patientName: document.getElementById('editAptPatient').value.trim(),
    patientPhone: document.getElementById('editAptPhone').value.trim(),
    date: document.getElementById('editAptDate').value,
    time: document.getElementById('editAptTime').value.trim(),
    price: customPrice,
    professionalId: document.getElementById('editAptDoctor').value,
    serviceId: document.getElementById('editAptService').value,
    status: document.getElementById('editAptStatus').value,
    paymentMethod: document.getElementById('editAptPayment').value,
    notes: document.getElementById('editAptNotes').value.trim()
  };

  const apt = state.appointments.find(a => a.id === aptId);
  if (apt) {
    Object.assign(apt, payload);
    const doc = state.professionals.find(p => p.id === payload.professionalId);
    if (doc) apt.professionalName = doc.name;
    const srv = state.services.find(s => s.id === payload.serviceId);
    if (srv) {
      apt.serviceName = srv.name;
      apt.price = customPrice;
    }
  }
  saveLocalBackup();

  try {
    await apiFetch(`/api/appointments/${aptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {}

  showToast('Agendamento e valor atualizados com sucesso!', 'success');
  closeModal('editAptModal');
  loadAppointments();
  renderAdminOverview();
}

async function quickDeleteApt(aptId) {
  if (!confirm('Deseja realmente excluir este agendamento?')) return;
  const idx = state.appointments.findIndex(a => a.id === aptId);
  if (idx !== -1) {
    state.appointments.splice(idx, 1);
    saveLocalBackup();
  }
  try {
    await apiFetch(`/api/appointments/${aptId}`, { method: 'DELETE' });
  } catch (err) {}
  showToast('Agendamento excluído.', 'success');
  loadAppointments();
  renderAdminOverview();
}

function deleteAppointment() {
  const aptId = document.getElementById('editAptId').value;
  closeModal('editAptModal');
  quickDeleteApt(aptId);
}

// TAB 2: PACIENTES & PRONTUÁRIO
function renderPatientsTable(list = null) {
  const tableBody = document.getElementById('patientsTableBody');
  const patients = list || state.patients;
  if (!tableBody) return;

  if (patients.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum paciente cadastrado.</td></tr>`;
    return;
  }

  tableBody.innerHTML = patients.map(p => `
    <tr>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td>${escapeHtml(p.phone)}</td>
      <td>${escapeHtml(p.cpf || '-')}</td>
      <td><span style="color: var(--danger); font-size: 0.85rem;">${escapeHtml(p.allergies || 'Nenhuma')}</span></td>
      <td><span class="section-badge">${p.totalAppointments || 1} consulta(s)</span></td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-outline" style="padding: 4px 8px; font-size: 0.8rem;" onclick="openPatientDossier('${p.id}')">
            📋 Ficha & Prontuário
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function searchPatients(query) {
  const q = query.toLowerCase();
  const filtered = state.patients.filter(p => 
    p.name.toLowerCase().includes(q) ||
    p.phone.includes(q) ||
    (p.cpf && p.cpf.includes(q))
  );
  renderPatientsTable(filtered);
}

function openPatientDossier(patientId) {
  const patient = state.patients.find(p => p.id === patientId);
  if (!patient) return;

  document.getElementById('dosPatientId').value = patient.id;
  document.getElementById('dosPatientName').value = patient.name;
  document.getElementById('dosPatientPhone').value = patient.phone;
  document.getElementById('dosPatientCpf').value = patient.cpf || '';
  document.getElementById('dosPatientBirth').value = patient.birthDate || '';
  document.getElementById('dosPatientAllergies').value = patient.allergies || '';
  document.getElementById('patientDossierTitle').innerText = `Ficha do Paciente: ${patient.name}`;

  renderPatientRecords(patient.records || []);
  openModal('patientDossierModal');
}

function renderPatientRecords(records) {
  const container = document.getElementById('patientRecordsList');
  if (!container) return;
  if (records.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1rem;">Nenhuma evolução clínica registrada até o momento.</div>`;
    return;
  }
  container.innerHTML = records.map(r => `
    <div class="record-item">
      <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted);">
        <strong>${formatDateBR(r.date)} - ${escapeHtml(r.professional)}</strong>
        <span>${escapeHtml(r.service)}</span>
      </div>
      <div style="font-size: 0.9rem; color: var(--text-main); margin-top: 4px;">
        ${escapeHtml(r.notes)}
      </div>
    </div>
  `).join('');
}

// NEW PATIENT MODAL & CRUD
function openNewPatientModal() {
  document.getElementById('newPatName').value = '';
  document.getElementById('newPatPhone').value = '';
  document.getElementById('newPatCpf').value = '';
  document.getElementById('newPatBirth').value = '';
  document.getElementById('newPatAllergies').value = '';
  openModal('newPatientModal');
}

async function saveNewPatient() {
  const name = document.getElementById('newPatName').value.trim();
  const phone = document.getElementById('newPatPhone').value.trim();
  const cpf = document.getElementById('newPatCpf').value.trim();
  const birthDate = document.getElementById('newPatBirth').value;
  const allergies = document.getElementById('newPatAllergies').value.trim();

  if (!name || !phone) {
    showToast('Nome completo e Telefone são obrigatórios.', 'warning');
    return;
  }

  const newPat = {
    id: 'pat-' + Date.now(),
    name,
    phone,
    cpf,
    birthDate,
    allergies: allergies || 'Nenhuma informada',
    totalAppointments: 0,
    lastVisit: '',
    records: []
  };

  state.patients.unshift(newPat);
  saveLocalBackup();

  try {
    await apiFetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPat)
    });
  } catch (err) {}

  showToast('Novo paciente cadastrado com sucesso!', 'success');
  closeModal('newPatientModal');
  renderPatientsTable();
  renderAdminOverview();
}

async function deleteCurrentPatient() {
  const patId = document.getElementById('dosPatientId').value;
  if (!confirm('Deseja realmente excluir o cadastro deste paciente e todo o seu prontuário?')) return;

  const idx = state.patients.findIndex(p => p.id === patId);
  if (idx !== -1) {
    state.patients.splice(idx, 1);
    saveLocalBackup();
  }

  try {
    await apiFetch(`/api/patients/${patId}`, { method: 'DELETE' });
  } catch (err) {}

  showToast('Paciente excluído com sucesso.', 'success');
  closeModal('patientDossierModal');
  renderPatientsTable();
  renderAdminOverview();
}

async function savePatientDetails() {
  const patId = document.getElementById('dosPatientId').value;
  const payload = {
    name: document.getElementById('dosPatientName').value.trim(),
    phone: document.getElementById('dosPatientPhone').value.trim(),
    cpf: document.getElementById('dosPatientCpf').value.trim(),
    birthDate: document.getElementById('dosPatientBirth').value,
    allergies: document.getElementById('dosPatientAllergies').value.trim()
  };

  const pat = state.patients.find(p => p.id === patId);
  if (pat) Object.assign(pat, payload);
  saveLocalBackup();

  try {
    await apiFetch(`/api/patients/${patId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {}

  showToast('Dados do paciente atualizados com sucesso!', 'success');
  renderPatientsTable();
}

async function addClinicalRecord() {
  const patId = document.getElementById('dosPatientId').value;
  const notes = document.getElementById('newRecordNotes').value.trim();
  if (!notes) {
    showToast('Digite a anotação da evolução clínica.', 'warning');
    return;
  }

  const newRec = {
    id: 'rec-' + Date.now(),
    date: new Date().toISOString().split('T')[0],
    professional: state.settings.receptionName || 'Especialista',
    service: 'Evolução Clínica',
    notes: notes
  };

  const pat = state.patients.find(p => p.id === patId);
  if (pat) {
    if (!pat.records) pat.records = [];
    pat.records.unshift(newRec);
    saveLocalBackup();
    renderPatientRecords(pat.records);
  }

  try {
    await apiFetch(`/api/patients/${patId}/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRec)
    });
  } catch (err) {}

  document.getElementById('newRecordNotes').value = '';
  showToast('Anotação de prontuário adicionada!', 'success');
}

// --- TAB 3: MÉDICOS & ESPECIALISTAS (CRUD) ---
function renderDoctorsTable() {
  const tableBody = document.getElementById('doctorsTableBody');
  if (!tableBody) return;

  if (state.professionals.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum profissional cadastrado. Clique no botão acima para adicionar.</td></tr>`;
    return;
  }

  tableBody.innerHTML = state.professionals.map(p => `
    <tr>
      <td>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.4rem;">${p.avatar || '👩‍⚕️'}</span>
          <div>
            <strong>${escapeHtml(p.name)}</strong>
          </div>
        </div>
      </td>
      <td>${escapeHtml(p.role)}</td>
      <td>${escapeHtml(p.registry || '-')}</td>
      <td><small style="color: var(--text-muted);">${(p.specialties || []).join(', ')}</small></td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-outline" style="padding: 4px 10px; font-size: 0.8rem;" onclick="openDoctorModal('${p.id}')">
            ✏️ Editar
          </button>
          <button class="btn btn-outline" style="padding: 4px 10px; font-size: 0.8rem; color: var(--danger); border-color: #FCA5A5;" onclick="deleteDoctor('${p.id}')">
            🗑️ Excluir
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openDoctorModal(docId) {
  const isEdit = Boolean(docId);
  document.getElementById('docEditId').value = docId || '';
  document.getElementById('doctorModalTitle').innerText = isEdit ? 'Editar Médico / Especialista' : 'Cadastrar Novo Médico';

  if (isEdit) {
    const doc = state.professionals.find(p => p.id === docId);
    if (doc) {
      document.getElementById('docName').value = doc.name || '';
      document.getElementById('docRole').value = doc.role || '';
      document.getElementById('docRegistry').value = doc.registry || '';
      document.getElementById('docSpecialties').value = (doc.specialties || []).join(', ');
    }
  } else {
    document.getElementById('docName').value = '';
    document.getElementById('docRole').value = '';
    document.getElementById('docRegistry').value = '';
    document.getElementById('docSpecialties').value = '';
  }
  openModal('doctorModal');
}

// --- TAB 4: PROCEDIMENTOS & SERVIÇOS (CRUD) ---
function renderServicesAdminTable() {
  const tableBody = document.getElementById('servicesAdminTableBody');
  if (!tableBody) return;

  if (state.services.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum procedimento cadastrado. Clique no botão acima para adicionar.</td></tr>`;
    return;
  }

  tableBody.innerHTML = state.services.map(s => `
    <tr>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td><span class="section-badge">${escapeHtml(s.category)}</span></td>
      <td>⏱️ ${s.duration} min</td>
      <td>
        ${(s.sobConsulta || Number(s.price) === 0) ? 
          `<span class="status-badge" style="background: #E0F2FE; color: #0284C7; font-weight: 700;">💬 Sob Consulta</span>` : 
          `<strong style="color: var(--primary);">R$ ${Number(s.price).toFixed(2).replace('.', ',')}</strong>`
        }
      </td>
      <td>${s.featured ? '⭐ Sim' : 'Não'}</td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-outline" style="padding: 4px 10px; font-size: 0.8rem;" onclick="openServiceModal('${s.id}')">
            ✏️ Editar
          </button>
          <button class="btn btn-outline" style="padding: 4px 10px; font-size: 0.8rem; color: var(--danger); border-color: #FCA5A5;" onclick="deleteService('${s.id}')">
            🗑️ Excluir
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function toggleSobConsulta(isChecked) {
  const priceInput = document.getElementById('srvPrice');
  const chk = document.getElementById('srvSobConsulta');
  if (chk) chk.checked = Boolean(isChecked);
  if (!priceInput) return;
  if (isChecked) {
    priceInput.value = '0';
    priceInput.placeholder = '💬 Preço Sob Consulta (Avaliação)';
    priceInput.disabled = true;
    priceInput.style.background = '#E0F2FE';
    priceInput.style.color = '#0284C7';
    priceInput.style.fontWeight = '700';
  } else {
    priceInput.disabled = false;
    priceInput.placeholder = '150.00';
    priceInput.style.background = '';
    priceInput.style.color = '';
    priceInput.style.fontWeight = '';
    if (priceInput.value === '0' || priceInput.value === '0.00') {
      priceInput.value = '';
    }
  }
}

function openServiceModal(srvId) {
  const isEdit = Boolean(srvId);
  document.getElementById('srvEditId').value = srvId || '';
  document.getElementById('serviceModalTitle').innerText = isEdit ? 'Editar Procedimento' : 'Novo Procedimento';

  if (isEdit) {
    const s = state.services.find(srv => srv.id === srvId);
    if (s) {
      document.getElementById('srvName').value = s.name || '';
      document.getElementById('srvCategory').value = s.category || '';
      document.getElementById('srvDuration').value = s.duration || 60;
      const isSob = Boolean(s.sobConsulta) || Number(s.price) === 0;
      const chk = document.getElementById('srvSobConsulta');
      if (chk) chk.checked = isSob;
      toggleSobConsulta(isSob);
      if (!isSob) {
        document.getElementById('srvPrice').value = Number(s.price || 0).toFixed(2);
      }
      document.getElementById('srvDesc').value = s.description || '';
    }
  } else {
    document.getElementById('srvName').value = '';
    document.getElementById('srvCategory').value = '';
    document.getElementById('srvDuration').value = '60';
    const chk = document.getElementById('srvSobConsulta');
    if (chk) chk.checked = false;
    toggleSobConsulta(false);
    document.getElementById('srvPrice').value = '';
    document.getElementById('srvDesc').value = '';
  }
  openModal('serviceModal');
}

async function saveDoctor() {
  const docId = document.getElementById('docEditId').value;
  const name = document.getElementById('docName').value.trim();
  const role = document.getElementById('docRole').value.trim();
  const registry = document.getElementById('docRegistry').value.trim();
  const specialties = document.getElementById('docSpecialties').value.trim();

  if (!name || !role) {
    showToast('Nome e Cargo/Especialidade são obrigatórios.', 'warning');
    return;
  }

  const specsArray = specialties ? specialties.split(',').map(s => s.trim()) : [];
  if (docId) {
    const doc = state.professionals.find(p => p.id === docId);
    if (doc) {
      doc.name = name;
      doc.role = role;
      doc.registry = registry;
      doc.specialties = specsArray;
    }
  } else {
    state.professionals.push({
      id: 'prof-' + Date.now(),
      name,
      role,
      registry,
      specialties: specsArray,
      avatar: '👩‍⚕️'
    });
  }
  saveLocalBackup();

  const payload = { name, role, registry, specialties };
  const url = docId ? `/api/professionals/${docId}` : '/api/professionals';
  const method = docId ? 'PATCH' : 'POST';

  try {
    await apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {}

  showToast('Médico salvo com sucesso!', 'success');
  closeModal('doctorModal');
  renderDoctorsTable();
  renderAdminOverview();
  populateWizardSelects();
}

async function deleteDoctor(docId) {
  if (!confirm('Deseja realmente remover este médico?')) return;
  const idx = state.professionals.findIndex(p => p.id === docId);
  if (idx !== -1) {
    state.professionals.splice(idx, 1);
    saveLocalBackup();
  }
  try {
    await apiFetch(`/api/professionals/${docId}`, { method: 'DELETE' });
  } catch (err) {}
  showToast('Médico removido com sucesso.', 'success');
  renderDoctorsTable();
  renderAdminOverview();
  populateWizardSelects();
}

function clearAllDoctors() {
  if (!confirm('Tem certeza que deseja excluir todos os profissionais cadastrados para cadastrar a sua própria equipe?')) return;
  state.professionals = [];
  saveLocalBackup();
  renderDoctorsTable();
  renderAdminOverview();
  populateWizardSelects();
  showToast('Todos os profissionais foram removidos. Cadastre sua equipe!', 'info');
}

async function saveService() {
  const srvId = document.getElementById('srvEditId').value;
  const name = document.getElementById('srvName').value.trim();
  const category = (document.getElementById('srvCategory').value || '').trim() || 'Estética Facial';
  const duration = Number(document.getElementById('srvDuration').value) || 60;
  const chk = document.getElementById('srvSobConsulta');
  const priceVal = (document.getElementById('srvPrice').value || '').trim();
  const sobConsulta = chk ? chk.checked : (priceVal === '0' || priceVal === '');
  const price = sobConsulta ? 0 : (parseFloat(priceVal) || 0);
  const description = document.getElementById('srvDesc').value.trim();

  if (!name) {
    showToast('O nome do procedimento é obrigatório.', 'warning');
    return;
  }
  if (!sobConsulta && (!priceVal || isNaN(price) || price <= 0)) {
    showToast('Informe o preço em R$ ou marque a opção "Sob Consulta".', 'warning');
    return;
  }

  if (srvId) {
    const srv = state.services.find(s => s.id === srvId);
    if (srv) {
      srv.name = name;
      srv.category = category;
      srv.duration = duration;
      srv.price = price;
      srv.sobConsulta = sobConsulta;
      srv.description = description;
    }
  } else {
    state.services.push({
      id: 'srv-' + Date.now(),
      name,
      category,
      duration,
      price,
      sobConsulta,
      description,
      featured: true
    });
  }
  saveLocalBackup();

  const payload = { name, category, duration, price, sobConsulta, description };
  const url = srvId ? ('/api/services/' + srvId) : '/api/services';
  const method = srvId ? 'PATCH' : 'POST';

  try {
    await apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.warn('Erro ao salvar na nuvem:', err);
  }

  showToast(sobConsulta ? 'Procedimento salvo como Sob Consulta!' : 'Procedimento salvo com sucesso!', 'success');
  closeModal('serviceModal');
  renderServices();
  if (typeof renderServicesAdminTable === 'function') renderServicesAdminTable();
  populateWizardSelects();
}

async function deleteService(srvId) {
  if (!confirm('Deseja realmente remover este procedimento?')) return;
  const idx = state.services.findIndex(s => s.id === srvId);
  if (idx !== -1) {
    state.services.splice(idx, 1);
    saveLocalBackup();
  }
  try {
    await apiFetch(`/api/services/${srvId}`, { method: 'DELETE' });
  } catch (err) {}
  showToast('Procedimento removido.', 'success');
  renderServices();
  renderServicesAdminTable();
  populateWizardSelects();
}

function clearAllServices() {
  if (!confirm('Tem certeza que deseja excluir todos os procedimentos cadastrados para cadastrar a sua própria tabela de preços?')) return;
  state.services = [];
  saveLocalBackup();
  renderServices();
  renderServicesAdminTable();
  populateWizardSelects();
  showToast('Tabela de procedimentos limpa. Cadastre seus serviços!', 'info');
}

async function saveSettings() {
  const clinicName = document.getElementById('cfgClinicName').value.trim();
  const receptionName = document.getElementById('cfgReceptionName').value.trim();
  const receptionPhone = document.getElementById('cfgReceptionPhone').value.trim();
  const adminPassword = document.getElementById('cfgAdminPassword') ? document.getElementById('cfgAdminPassword').value.trim() : '';

  if (!receptionPhone) {
    showToast('O número de WhatsApp da recepção é obrigatório.', 'warning');
    return;
  }

  state.settings.clinicName = clinicName;
  state.settings.receptionName = receptionName;
  state.settings.receptionPhone = receptionPhone;
  if (adminPassword) {
    state.settings.adminPassword = adminPassword;
  }
  saveLocalBackup();
  updateReceptionUI();

  try {
    await apiFetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clinicName,
        receptionName,
        receptionPhone,
        adminPassword: state.settings.adminPassword
      })
    });
  } catch (err) {}

  showToast('Telefone do WhatsApp e Configurações atualizados com sucesso!', 'success');
}

// --- MODAL UTILITIES ---
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
  if (id === 'bookingModal') {
    resetWizardState();
  }
}

function finishAndResetBooking() {
  closeModal('bookingModal');
  showToast('Pronto! Você pode realizar novos agendamentos.', 'info');
}

function resetWizardState() {
  state.wizard.step = 1;
  state.wizard.serviceId = state.services[0] ? state.services[0].id : '';
  state.wizard.professionalId = state.professionals[0] ? state.professionals[0].id : '';
  state.wizard.date = new Date().toISOString().split('T')[0];
  state.wizard.time = '';
  state.wizard.patientName = '';
  state.wizard.patientPhone = '';
  state.wizard.patientCpf = '';
  state.wizard.notes = '';

  const nameInput = document.getElementById('wzPatientName');
  if (nameInput) nameInput.value = '';
  const phoneInput = document.getElementById('wzPatientPhone');
  if (phoneInput) phoneInput.value = '';
  const cpfInput = document.getElementById('wzPatientCpf');
  if (cpfInput) cpfInput.value = '';
  const notesInput = document.getElementById('wzPatientNotes');
  if (notesInput) notesInput.value = '';

  const footerButtons = document.getElementById('wizardButtons');
  if (footerButtons) footerButtons.style.display = 'flex';

  populateWizardSelects();
  updateWizardUI();
}

function openDirectBookingModal() {
  startBooking();
}

// --- HELPERS ---
function formatDateBR(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateStr;
}

function statusClass(status) {
  if (!status) return 'confirmado';
  const s = status.toLowerCase();
  if (s.includes('confirm')) return 'confirmado';
  if (s.includes('pend')) return 'pendente';
  if (s.includes('atend')) return 'em-atendimento';
  if (s.includes('concl')) return 'concluido';
  if (s.includes('cancel')) return 'cancelado';
  return 'confirmado';
}

function escapeHtml(text) {
  if (!text) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast`;
  if (type === 'success') toast.style.borderLeft = '4px solid var(--success)';
  if (type === 'warning') toast.style.borderLeft = '4px solid var(--warning)';
  if (type === 'danger') toast.style.borderLeft = '4px solid var(--danger)';

  toast.innerText = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}



// ========================================================
// 🔄 MOTOR DE SINCRONIZAÇÃO EM TEMPO REAL (RENDER.COM)
// ========================================================

function playNotificationBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch(e) {}
}

let lastKnownAptCount = -1;
let isSyncing = false;

async function syncWithCloud() {
  if (isSyncing) return;
  isSyncing = true;
  try {
    const res = await apiFetch('/api/data?_t=' + Date.now());
    if (res.ok) {
      const data = await res.json();

      // 1. Detectar se houve alteração de serviços ou preços feita pela administradora
      const currentServicesJson = JSON.stringify(state.services);
      if (Array.isArray(data.services)) {
        data.services.forEach(incSrv => {
          if (Number(incSrv.price) === 0 || incSrv.sobConsulta === true) {
            incSrv.sobConsulta = true;
            incSrv.price = 0;
          } else {
            incSrv.sobConsulta = false;
          }
        });
      }
      const incomingServicesJson = JSON.stringify(data.services || []);
      const servicesChanged = currentServicesJson !== incomingServicesJson;

      // 2. Detectar se médicos mudaram
      const currentDocsJson = JSON.stringify(state.professionals);
      const incomingDocsJson = JSON.stringify(data.professionals || []);
      const docsChanged = currentDocsJson !== incomingDocsJson;

      // Atualizar estado
      state.services = data.services || state.services;
      state.professionals = data.professionals || state.professionals;
      state.settings = data.settings || state.settings;
      state.patients = data.patients || state.patients;

      if (servicesChanged) {
        renderServices();
        populateWizardSelects();
        if (typeof renderServicesAdminTable === 'function' && document.getElementById('servicesAdminTableBody')) {
          renderServicesAdminTable();
        }
      }

      if (docsChanged) {
        populateWizardSelects();
        if (typeof renderDoctorsAdminTable === 'function' && document.getElementById('doctorsTableBody')) {
          renderDoctorsAdminTable();
        }
      }

      // 3. Detectar novas consultas agendadas pelo cliente
      const newApts = data.appointments || [];
      if (lastKnownAptCount !== -1 && newApts.length > lastKnownAptCount) {
        const diff = newApts.length - lastKnownAptCount;
        const latest = newApts[0] || {};
        playNotificationBeep();
        showToast(`🔔 ${diff > 1 ? diff + ' novos agendamentos recebidos!' : 'Novo agendamento: ' + (latest.patientName || 'Cliente') + ' (' + (latest.serviceName || '') + ')'}!`, 'success');
      }
      lastKnownAptCount = newApts.length;
      state.appointments = newApts;

      // Se a tela do Administrador estiver aberta, atualizar tabelas e lembretes
      const adminView = document.getElementById('adminView');
      if (adminView && (adminView.classList.contains('active') || adminView.style.display === 'block')) {
        renderAdminOverview();
        loadAppointments();
        renderTomorrowRemindersList();
        updateTomorrowReminderSummary();
      }

      saveLocalBackup();
    }
  } catch(e) {
    // Falha silenciosa de conexão móvel
  } finally {
    isSyncing = false;
  }
}

// Iniciar sincronização contínua a cada 5 segundos
setInterval(syncWithCloud, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncWithCloud(); });
window.addEventListener('focus', () => syncWithCloud());
// ========================================================
