const { exec } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3040;
const DATA_FILE = path.join(__dirname, 'data', 'database.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// MIME types dictionary
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

// Helper: Database compartilhado em tempo real
const SHARED_DB_PATHS = [
  path.join(__dirname, 'data', 'database.json'),
  'C:\\apk\\EspacoVida-Gestao\\data\\database.json',
  'C:\\apk\\EspacoVida-Cliente\\data\\database.json',
  'C:\\apk\\EspacoVida\\data\\database.json',
  'C:\\apk\\espacovida-app\\data\\database.json'
];

function readDb() {
  const candidates = [
    'C:\\apk\\EspacoVida-Gestao\\data\\database.json',
    path.join(__dirname, 'data', 'database.json')
  ];
  for (const f of candidates) {
    try {
      if (fs.existsSync(f)) {
        const raw = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
        return JSON.parse(raw);
      }
    } catch (err) {}
  }
  return {
    settings: {
      clinicName: "EspaçoVida",
      receptionName: "Débora",
      receptionPhone: "319860668785"
    },
    services: [],
    professionals: [],
    appointments: [],
    patients: []
  };
}

function saveDb(data) {
  const jsonStr = JSON.stringify(data, null, 2);
  let savedAtLeastOne = false;
  SHARED_DB_PATHS.forEach(filePath => {
    try {
      const dir = path.dirname(filePath);
      if (fs.existsSync(dir)) {
        fs.writeFileSync(filePath, jsonStr, 'utf8');
        savedAtLeastOne = true;
      }
    } catch (e) {}
  });
  return savedAtLeastOne;
}

// Helper: Send JSON response
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=UTF-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

// Parse request body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

// Helper to format WhatsApp message for Débora
function buildWhatsAppUrl(phone, apt, settings) {
  const cleanPhone = (phone || '319860668785').replace(/\D/g, '');
  const targetNumber = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
  
  const text = 
`🌸 *NOVO AGENDAMENTO - ${settings.clinicName || 'EspaçoVida'}* 🌸
Olá Débora! Um novo agendamento foi realizado pelo aplicativo:

👤 *Paciente:* ${apt.patientName}
📞 *Telefone:* ${apt.patientPhone}
${apt.patientCpf ? `📄 *CPF:* ${apt.patientCpf}\n` : ''}🩺 *Procedimento:* ${apt.serviceName}
👩‍⚕️ *Profissional:* ${apt.professionalName}
📅 *Data:* ${apt.date}
⏰ *Horário:* ${apt.time}
💰 *Valor:* R$ ${Number(apt.price).toFixed(2).replace('.', ',')}
${apt.notes ? `📝 *Observações:* ${apt.notes}\n` : ''}
Favor confirmar o horário na agenda da clínica! ✨`;

  return `https://api.whatsapp.com/send?phone=${targetNumber}&text=${encodeURIComponent(text)}`;
}

// HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // --- API ROUTES ---
  if (pathname.startsWith('/api/')) {
    const db = readDb();

    // GET /api/data (Full state)
    if (pathname === '/api/data' && req.method === 'GET') {
      (db.services || []).forEach(s => {
        if (Number(s.price) === 0 || s.sobConsulta === true) {
          s.sobConsulta = true;
          s.price = 0;
        } else {
          s.sobConsulta = false;
        }
      });
      return sendJson(res, 200, db);
    }

    // --- SETTINGS (Configurações da Clínica e WhatsApp Débora) ---
    if (pathname === '/api/settings' && req.method === 'GET') {
      return sendJson(res, 200, db.settings || {});
    }
    if (pathname === '/api/settings' && req.method === 'PATCH') {
      try {
        const body = await parseBody(req);
        db.settings = { ...db.settings, ...body };
        saveDb(db);
        return sendJson(res, 200, db.settings);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao atualizar configurações' });
      }
    }

    // --- SERVICES (Procedimentos) CRUD ---
    if (pathname === '/api/services' && req.method === 'GET') {
      return sendJson(res, 200, db.services || []);
    }
    if (pathname === '/api/services' && req.method === 'POST') {
      try {
        const body = await parseBody(req);
        const isSob = Boolean(body.sobConsulta) || Number(body.price) === 0;
        const newService = {
          id: body.id || ('srv-' + Date.now()),
          name: body.name || 'Novo Serviço',
          category: body.category || 'Estética Facial',
          duration: Number(body.duration) || 60,
          price: isSob ? 0 : (Number(body.price) || 0),
          description: body.description || '',
          featured: Boolean(body.featured),
          sobConsulta: isSob
        };
        db.services.push(newService);
        saveDb(db);
        return sendJson(res, 201, newService);
      } catch (err) {
        return sendJson(res, 400, { error: 'Dados inválidos' });
      }
    }
    if (pathname.startsWith('/api/services/') && req.method === 'PATCH') {
      const srvId = pathname.replace('/api/services/', '');
      const srv = db.services.find(s => s.id === srvId);
      if (!srv) return sendJson(res, 404, { error: 'Serviço não encontrado' });
      try {
        const body = await parseBody(req);
        if (body.name !== undefined) srv.name = body.name;
        if (body.category !== undefined) srv.category = body.category;
        if (body.duration !== undefined) srv.duration = Number(body.duration);
        if (body.price !== undefined) srv.price = Number(body.price);
        if (body.description !== undefined) srv.description = body.description;
        if (body.featured !== undefined) srv.featured = Boolean(body.featured);
        if (body.price !== undefined) {
          srv.price = Number(body.price);
          if (srv.price === 0) srv.sobConsulta = true;
        }
        if (body.sobConsulta !== undefined) {
          srv.sobConsulta = Boolean(body.sobConsulta);
          if (srv.sobConsulta) srv.price = 0;
        }
        saveDb(db);
        return sendJson(res, 200, srv);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao atualizar serviço' });
      }
    }
    if (pathname.startsWith('/api/services/') && req.method === 'DELETE') {
      const srvId = pathname.replace('/api/services/', '');
      const idx = db.services.findIndex(s => s.id === srvId);
      if (idx === -1) return sendJson(res, 404, { error: 'Serviço não encontrado' });
      db.services.splice(idx, 1);
      saveDb(db);
      return sendJson(res, 200, { success: true });
    }

    // --- PROFESSIONALS / DOCTORS CRUD ---
    if (pathname === '/api/professionals' && req.method === 'GET') {
      return sendJson(res, 200, db.professionals || []);
    }
    if (pathname === '/api/professionals' && req.method === 'POST') {
      try {
        const body = await parseBody(req);
        const newProf = {
          id: 'prof-' + Date.now(),
          name: body.name || 'Novo Profissional',
          role: body.role || 'Especialista',
          registry: body.registry || '',
          specialties: Array.isArray(body.specialties) ? body.specialties : (body.specialties ? body.specialties.split(',').map(s => s.trim()) : []),
          avatar: body.avatar || '👩‍⚕️'
        };
        db.professionals.push(newProf);
        saveDb(db);
        return sendJson(res, 201, newProf);
      } catch (err) {
        return sendJson(res, 400, { error: 'Dados inválidos' });
      }
    }
    if (pathname.startsWith('/api/professionals/') && req.method === 'PATCH') {
      const profId = pathname.replace('/api/professionals/', '');
      const prof = db.professionals.find(p => p.id === profId);
      if (!prof) return sendJson(res, 404, { error: 'Profissional não encontrado' });
      try {
        const body = await parseBody(req);
        if (body.name !== undefined) prof.name = body.name;
        if (body.role !== undefined) prof.role = body.role;
        if (body.registry !== undefined) prof.registry = body.registry;
        if (body.specialties !== undefined) {
          prof.specialties = Array.isArray(body.specialties) ? body.specialties : body.specialties.split(',').map(s => s.trim());
        }
        if (body.avatar !== undefined) prof.avatar = body.avatar;
        saveDb(db);
        return sendJson(res, 200, prof);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao atualizar profissional' });
      }
    }
    if (pathname.startsWith('/api/professionals/') && req.method === 'DELETE') {
      const profId = pathname.replace('/api/professionals/', '');
      const idx = db.professionals.findIndex(p => p.id === profId);
      if (idx === -1) return sendJson(res, 404, { error: 'Profissional não encontrado' });
      db.professionals.splice(idx, 1);
      saveDb(db);
      return sendJson(res, 200, { success: true });
    }

    // --- APPOINTMENTS (Agendamentos) CRUD ---
    if (pathname === '/api/appointments' && req.method === 'GET') {
      let appointments = db.appointments || [];
      const dateFilter = parsedUrl.searchParams.get('date');
      const phoneFilter = parsedUrl.searchParams.get('phone');
      const statusFilter = parsedUrl.searchParams.get('status');
      const profFilter = parsedUrl.searchParams.get('professionalId');

      if (dateFilter) appointments = appointments.filter(a => a.date === dateFilter);
      if (profFilter) appointments = appointments.filter(a => a.professionalId === profFilter);
      if (phoneFilter) {
        const clean = phoneFilter.replace(/\D/g, '');
        appointments = appointments.filter(a => a.patientPhone && a.patientPhone.replace(/\D/g, '').includes(clean));
      }
      if (statusFilter && statusFilter !== 'todos') {
        appointments = appointments.filter(a => a.status.toLowerCase() === statusFilter.toLowerCase());
      }

      return sendJson(res, 200, appointments);
    }

    // POST /api/appointments (Create new booking + trigger WhatsApp notification)
    if (pathname === '/api/appointments' && req.method === 'POST') {
      try {
        const body = await parseBody(req);
        if (!body.patientName || !body.patientPhone || !body.serviceId || !body.date || !body.time) {
          return sendJson(res, 400, { error: 'Campos obrigatórios não preenchidos' });
        }

        const service = db.services.find(s => s.id === body.serviceId) || {};
        const professional = db.professionals.find(p => p.id === body.professionalId) || {};

        const newAppointment = {
          id: 'apt-' + Date.now(),
          patientName: body.patientName.trim(),
          patientPhone: body.patientPhone.trim(),
          patientCpf: (body.patientCpf || '').trim(),
          patientEmail: (body.patientEmail || '').trim(),
          serviceId: body.serviceId,
          serviceName: service.name || body.serviceName || 'Procedimento',
          professionalId: professional.id || (db.professionals[0] ? db.professionals[0].id : ''),
          professionalName: professional.name || body.professionalName || 'Especialista',
          date: body.date,
          time: body.time,
          status: body.status || 'Confirmado',
          price: Number(body.price || service.price || 0),
          paymentMethod: body.paymentMethod || 'Pendente',
          notes: body.notes || ''
        };

        db.appointments.unshift(newAppointment);

        // Sync or create patient entry
        let patient = db.patients.find(p => p.phone.replace(/\D/g, '') === newAppointment.patientPhone.replace(/\D/g, ''));
        if (!patient) {
          patient = {
            id: 'pat-' + Date.now(),
            name: newAppointment.patientName,
            phone: newAppointment.patientPhone,
            email: newAppointment.patientEmail,
            cpf: newAppointment.patientCpf,
            birthDate: body.birthDate || '',
            allergies: body.allergies || 'Nenhuma informada',
            totalAppointments: 1,
            lastVisit: newAppointment.date,
            records: []
          };
          db.patients.push(patient);
        } else {
          patient.totalAppointments = (patient.totalAppointments || 0) + 1;
          patient.lastVisit = newAppointment.date;
          if (newAppointment.patientEmail && !patient.email) patient.email = newAppointment.patientEmail;
          if (newAppointment.patientCpf && !patient.cpf) patient.cpf = newAppointment.patientCpf;
        }

        saveDb(db);

        // Generate WhatsApp notification link to Débora (319860668785)
        const receptionPhone = db.settings.receptionPhone || '319860668785';
        const zapUrl = buildWhatsAppUrl(receptionPhone, newAppointment, db.settings);

        return sendJson(res, 201, {
          success: true,
          appointment: newAppointment,
          patientId: patient.id,
          whatsappUrl: zapUrl,
          receptionPhone: receptionPhone,
          receptionName: db.settings.receptionName || 'Débora'
        });
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao processar agendamento' });
      }
    }

    // PATCH /api/appointments/:id (Admin edit appointment)
    if (pathname.startsWith('/api/appointments/') && req.method === 'PATCH') {
      const aptId = pathname.replace('/api/appointments/', '');
      const apt = db.appointments.find(a => a.id === aptId);
      if (!apt) return sendJson(res, 404, { error: 'Agendamento não encontrado' });

      try {
        const body = await parseBody(req);
        if (body.patientName) apt.patientName = body.patientName;
        if (body.patientPhone) apt.patientPhone = body.patientPhone;
        if (body.status) apt.status = body.status;
        if (body.paymentMethod) apt.paymentMethod = body.paymentMethod;
        if (body.notes !== undefined) apt.notes = body.notes;
        if (body.time) apt.time = body.time;
        if (body.date) apt.date = body.date;
        if (body.price !== undefined) apt.price = Number(body.price);
        if (body.professionalId) {
          apt.professionalId = body.professionalId;
          const p = db.professionals.find(prof => prof.id === body.professionalId);
          if (p) apt.professionalName = p.name;
        }
        if (body.serviceId) {
          apt.serviceId = body.serviceId;
          const s = db.services.find(srv => srv.id === body.serviceId);
          if (s) apt.serviceName = s.name;
        }
        if (body.reminderSent !== undefined) apt.reminderSent = body.reminderSent;
        if (body.reminderSentAt !== undefined) apt.reminderSentAt = body.reminderSentAt;
        if (body.reminderDecision !== undefined) apt.reminderDecision = body.reminderDecision;

        saveDb(db);
        return sendJson(res, 200, apt);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro na atualização' });
      }
    }

    // DELETE /api/appointments/:id
    if (pathname.startsWith('/api/appointments/') && req.method === 'DELETE') {
      const aptId = pathname.replace('/api/appointments/', '');
      const index = db.appointments.findIndex(a => a.id === aptId);
      if (index === -1) return sendJson(res, 404, { error: 'Agendamento não encontrado' });

      db.appointments.splice(index, 1);
      saveDb(db);
      return sendJson(res, 200, { success: true });
    }

    // --- PATIENTS & CLINICAL DOSSIER ---
    if (pathname === '/api/patients' && req.method === 'GET') {
      const search = parsedUrl.searchParams.get('q');
      let patients = db.patients || [];
      if (search) {
        const s = search.toLowerCase();
        patients = patients.filter(p =>
          p.name.toLowerCase().includes(s) ||
          p.phone.includes(s) ||
          (p.cpf && p.cpf.includes(s))
        );
      }
      return sendJson(res, 200, patients);
    }
    if (pathname === '/api/patients' && req.method === 'POST') {
      try {
        const body = await parseBody(req);
        const newPatient = {
          id: 'pat-' + Date.now(),
          name: (body.name || 'Novo Paciente').trim(),
          phone: (body.phone || '').trim(),
          email: (body.email || '').trim(),
          cpf: (body.cpf || '').trim(),
          birthDate: body.birthDate || '',
          allergies: body.allergies || 'Nenhuma informada',
          totalAppointments: 0,
          lastVisit: '',
          records: []
        };
        db.patients.unshift(newPatient);
        saveDb(db);
        return sendJson(res, 201, newPatient);
      } catch (err) {
        return sendJson(res, 400, { error: 'Dados inválidos' });
      }
    }
    if (pathname.startsWith('/api/patients/') && req.method === 'DELETE') {
      const patId = pathname.replace('/api/patients/', '');
      const idx = db.patients.findIndex(p => p.id === patId);
      if (idx === -1) return sendJson(res, 404, { error: 'Paciente não encontrado' });
      db.patients.splice(idx, 1);
      saveDb(db);
      return sendJson(res, 200, { success: true });
    }
    if (pathname.startsWith('/api/patients/') && req.method === 'PATCH' && !pathname.endsWith('/records')) {
      const patId = pathname.replace('/api/patients/', '');
      const patient = db.patients.find(p => p.id === patId);
      if (!patient) return sendJson(res, 404, { error: 'Paciente não encontrado' });
      try {
        const body = await parseBody(req);
        if (body.name) patient.name = body.name;
        if (body.phone) patient.phone = body.phone;
        if (body.email) patient.email = body.email;
        if (body.cpf) patient.cpf = body.cpf;
        if (body.birthDate) patient.birthDate = body.birthDate;
        if (body.allergies !== undefined) patient.allergies = body.allergies;
        saveDb(db);
        return sendJson(res, 200, patient);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao atualizar paciente' });
      }
    }
    if (pathname.match(/^\/api\/patients\/([^\/]+)\/records$/) && req.method === 'POST') {
      const match = pathname.match(/^\/api\/patients\/([^\/]+)\/records$/);
      const patientId = match[1];
      const patient = db.patients.find(p => p.id === patientId);
      if (!patient) return sendJson(res, 404, { error: 'Paciente não encontrado' });

      try {
        const body = await parseBody(req);
        const newRecord = {
          id: 'rec-' + Date.now(),
          date: body.date || new Date().toISOString().split('T')[0],
          professional: body.professional || 'Especialista',
          service: body.service || 'Atendimento',
          notes: body.notes || ''
        };

        if (!patient.records) patient.records = [];
        patient.records.unshift(newRecord);
        saveDb(db);
        return sendJson(res, 201, newRecord);
      } catch (err) {
        return sendJson(res, 400, { error: 'Erro ao registrar prontuário' });
      }
    }

    // --- DASHBOARD STATS ---
    if (pathname === '/api/stats' && req.method === 'GET') {
      const today = new Date().toISOString().split('T')[0];
      const appointmentsToday = (db.appointments || []).filter(a => a.date === today);
      const totalRevenueToday = appointmentsToday
        .filter(a => a.status === 'Concluído' || a.status === 'Confirmado')
        .reduce((sum, a) => sum + (Number(a.price) || 0), 0);

      const stats = {
        totalPatients: (db.patients || []).length,
        appointmentsTodayCount: appointmentsToday.length,
        totalAppointmentsCount: (db.appointments || []).length,
        revenueToday: totalRevenueToday,
        totalServices: (db.services || []).length,
        totalProfessionals: (db.professionals || []).length
      };
      return sendJson(res, 200, stats);
    }

    return sendJson(res, 404, { error: 'Endpoint não encontrado' });
  }

  // --- STATIC FILE SERVING ---
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') safePath = 'index.html';

  let filePath = path.join(PUBLIC_DIR, safePath);
  if (!path.extname(filePath)) filePath += '.html';

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      fs.readFile(indexPath, (readErr, content) => {
        if (readErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
          return res.end('404 - Arquivo não encontrado');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
        res.end(content);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=UTF-8' });
        return res.end('Erro interno ao ler arquivo');
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    });
  });
});

server.listen(PORT, () => {
  console.log('====================================================');
  console.log(' EspaçoVida - Servidor rodando na porta fixa ' + PORT);
  console.log(' Nuvem sincronizada: https://espacovida.onrender.com');
  console.log('====================================================');
});


