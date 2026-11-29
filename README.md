# EspaçoVida - Saúde, Estética e Beleza

Sistema completo Web & Mobile (PWA) para clínica de saúde, estética e bem-estar, com agendamento online inteligente, notificações diretas para a recepção via WhatsApp e painel administrativo completo.

---

## 🌟 Principais Recursos

### 1. Visão do Cliente / Paciente (Mobile & Web)
- **Catálogo de Procedimentos:**
  - Estética Facial (Limpeza de Pele, Peeling de Diamante, Botox, Revitalização).
  - Estética Corporal (Drenagem Linfática, Massagem Modeladora).
  - Saúde & Bem-Estar (Massagens com Aromaterapia, Consultas Nutricionais, Fisioterapia).
- **Agendamento Inteligente em 4 Passos:**
  - **Passo 1:** Seleção do Procedimento.
  - **Passo 2:** Escolha do Médico / Especialista (com especialidades e registro de conselho).
  - **Passo 3:** Escolha da Data e Horário (com grade dinâmica de disponibilidade, bloqueando automaticamente horários já ocupados pelo médico).
  - **Passo 4:** Preenchimento dos dados do paciente (Nome, WhatsApp, CPF e queixa).
- **Notificação Automática por WhatsApp para Débora:**
  - Ao finalizar o agendamento, o sistema gera e abre a mensagem instantânea pré-formatada para **Débora no número (31) 98606-68785**, contendo todos os detalhes da consulta (paciente, médico, procedimento, data, horário e valor).
- **Consulta de Agendamentos:**
  - O paciente pode consultar suas consultas marcadas diretamente pelo número de telefone.

### 2. Painel da Recepção / Administrador (Débora & Gestão)
- **Dashboard com Métricas em Tempo Real:**
  - Consultas agendadas para hoje.
  - Total de pacientes cadastrados.
  - Faturamento estimado do dia.
  - Médicos e especialistas ativos.
- **Agenda Geral:**
  - Filtro por data e status (Confirmado, Em Atendimento, Pendente, Concluído, Cancelado).
  - Envio de lembrete da consulta por WhatsApp para o paciente com 1 clique.
  - Edição completa do agendamento (troca de horário, data, médico, status ou exclusão).
- **Pacientes & Prontuário Eletrônico:**
  - Busca rápida por nome, telefone ou CPF.
  - Edição de dados cadastrais e registro de alergias.
  - Histórico de evolução clínica e condutas com data e profissional responsável.
- **Gestão de Médicos e Especialistas:**
  - Adição, edição e exclusão de profissionais com nome, cargo, registro profissional (CRM, CRBM, CREFITO) e especialidades.
- **Gestão de Procedimentos e Preços:**
  - Adição e edição de serviços, duração em minutos, categoria, descrição e valor em R$.
- **Configurações da Clínica:**
  - Alteração do nome da clínica e atualização do contato da recepção / WhatsApp de destino da Débora.

---

## 🚀 Como Executar

### Opção 1: Execução com Servidor Local (Recomendado)
1. Abra a pasta do projeto:
   `C:\Users\User01\.gemini\antigravity\scratch\espacovida-app`
2. Dê um duplo-clique no arquivo `iniciar.bat` (ou abra um terminal nessa pasta e execute `node server.js`).
3. O navegador abrirá automaticamente em `http://localhost:3000`.

### Opção 2: Execução Direta no Navegador (Offline)
- Você pode abrir diretamente o arquivo:
  `C:\Users\User01\.gemini\antigravity\scratch\espacovida-app\public\index.html`
  no Google Chrome, Microsoft Edge ou no navegador do seu smartphone.
- O sistema possui suporte completo e persistência local automática via `LocalStorage`!

