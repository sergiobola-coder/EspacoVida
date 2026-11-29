const http = require('http');

setTimeout(async () => {
  // Test GET /api/data
  const req = http.get('http://127.0.0.1:3000/api/data', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('GET /api/data STATUS:', res.statusCode);
      const json = JSON.parse(data);
      console.log('Reception Name:', json.settings.receptionName);
      console.log('Reception Phone:', json.settings.receptionPhone);
      console.log('Services Count:', json.services.length);
      console.log('Professionals Count:', json.professionals.length);

      // Test POST /api/appointments
      const postData = JSON.stringify({
        patientName: "Paciente Teste Débora",
        patientPhone: "(31) 98888-1234",
        serviceId: "srv-1",
        professionalId: "prof-1",
        date: "2026-11-28",
        time: "10:30",
        notes: "Teste de notificação"
      });

      const postReq = http.request('http://127.0.0.1:3000/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      }, (postRes) => {
        let postResData = '';
        postRes.on('data', c => postResData += c);
        postRes.on('end', () => {
          console.log('POST /api/appointments STATUS:', postRes.statusCode);
          const postJson = JSON.parse(postResData);
          console.log('Appointment Created ID:', postJson.appointment.id);
          console.log('WhatsApp URL generated:', postJson.whatsappUrl);
          process.exit(0);
        });
      });

      postReq.write(postData);
      postReq.end();
    });
  });

  req.on('error', (e) => {
    console.error('Request error:', e.message);
    process.exit(1);
  });
}, 1000);

require('./server.js');
