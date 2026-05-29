import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// ========== CADASTRO DE MOTORISTAS ==========

window.motoristasCache = [];

// Carregar motoristas
window.carregarMotoristas = async function() {
  try {
    const { data, error } = await window.supabaseClient
      .from('motoristas')
      .select('*')
      .order('nome');

    if (error) throw error;
    
    window.motoristasCache = data || [];
    window.motoristas = [];
    window.motRayanna = [];
    window.motJulia = [];
    window.motOutros = [];
    window.motoristasCache.forEach(m => {
  window.motoristas.push(m.nome);
  if (m.turno === 'dia')        window.motRayanna.push(m.nome);
  else if (m.turno === 'noite') window.motJulia.push(m.nome);
  else                          window.motOutros.push(m.nome);
});
window.motoristas.sort();
    window.renderizarTabelaMotoristasModal(data);
    window.atualizarCardsCadastro();
  } catch (err) {
    console.error('Erro:', err);
    alert('Erro ao carregar motoristas: ' + err.message);
  }
};

// Renderizar tabela
window.renderizarTabelaMotoristasModal = function(motoristas = []) {
  const tbody = document.getElementById('tabelaCadastroMotoristas');
  
  if (!motoristas || motoristas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:32px; color:#999;">Nenhum motorista cadastrado</td></tr>';
    return;
  }

  tbody.innerHTML = motoristas.map(m => {
  const inativo = m.status === 'inativo';
  return `
  <tr style="border-bottom: 1px solid #e5e7eb; opacity:${inativo ? '0.5' : '1'};">
    <td style="padding:12px; color:#1f2937;">
      ${m.nome}
      ${inativo ? '<span style="font-size:11px; background:#fee2e2; color:#dc2626; padding:2px 6px; border-radius:4px; margin-left:6px;">Inativo</span>' : ''}
    </td>
    <td style="text-align:center; padding:12px; text-transform:capitalize;">${m.turno === 'dia' ? 'â˜€ï¸' : m.turno === 'noite' ? 'ðŸŒ™' : 'ðŸš›'} ${m.turno}</td>
    <td style="text-align:center; padding:12px;">${m.data_nascimento ? new Date(m.data_nascimento + 'T12:00:00').toLocaleDateString('pt-BR') : 'â€”'}</td>
    <td style="text-align:center; padding:12px;">${m.cnh_venc ? new Date(m.cnh_venc + 'T12:00:00').toLocaleDateString('pt-BR') : 'â€”'}</td>
    <td style="text-align:center; padding:12px;">${m.tamanho_epi || 'â€”'}</td>
    <td style="text-align:center; padding:12px;">
      <button onclick="window.abrirModalEditarMotorista('${m.nome}')" style="background:none; border:none; cursor:pointer; color:#0ea5e9;">âœï¸</button>
      <button onclick="window.toggleStatusMotorista('${m.nome}', '${m.status}')" 
        style="background:none; border:none; cursor:pointer; font-size:15px;" 
        title="${inativo ? 'Reativar' : 'Desativar'}">
        ${inativo ? 'âœ…' : 'ðŸš«'}
      </button>
      <button onclick="this.closest('tr').nextElementSibling.style.display = this.closest('tr').nextElementSibling.style.display === 'none' ? 'table-row' : 'none'" style="background:none; border:none; cursor:pointer; font-size:16px; color:#6366f1;">+</button>
    </td>
  </tr>
  <tr style="display:none; background:#f8fafc;">
    <td colspan="5" style="padding:12px 20px;">
      <div style="display:grid; grid-template-columns: repeat(3,1fr); gap:8px; font-size:13px; color:#374151;">
        <div><b>CPF:</b> ${m.cpf || 'â€”'}</div>
        <div><b>Telefone:</b> ${m.telefone || 'â€”'}</div>
        <div><b style="color:var(--brand-600);">PIX:</b> ${m.chave_pix || 'â€”'}</div>
        <div><b>CNH:</b> ${m.cnh || 'â€”'}</div>
        <div><b>AdmissÃ£o:</b> ${m.data_admissao ? new Date(m.data_admissao + 'T12:00:00').toLocaleDateString('pt-BR') : 'â€”'}</div>
        <div><b>DemissÃ£o:</b> ${m.data_demissao ? new Date(m.data_demissao + 'T12:00:00').toLocaleDateString('pt-BR') : 'â€”'}</div>
        <div><b>ObservaÃ§Ã£o:</b> ${m.observacao || 'â€”'}</div>
      </div>
    </td>
  </tr>
  `;
}).join('');
  
  document.getElementById('totalCadastrados').textContent = `Total: ${motoristas.length} motorista(s)`;
};

// Salvar novo motorista
window.salvarCadastroMotorista = async function() {
  const nome = document.getElementById('cadNome').value.trim().toUpperCase();
  const turno = document.getElementById('cadTurno').value;
  const cpf = document.getElementById('cadCpf')?.value?.trim() || null;
const telefone = document.getElementById('cadTelefone')?.value?.trim() || null;
const chavePix = document.getElementById('cadChavePix')?.value?.trim() || null;
const cnh = document.getElementById('cadCnh')?.value || null;
const cnh_venc = document.getElementById('cadCnhVenc')?.value || null;
const nascimento = document.getElementById('cadNascimento')?.value || null;
const admissao = document.getElementById('cadAdmissao')?.value || null;
const demissao = document.getElementById('cadDemissao')?.value || null;
const obs = document.getElementById('cadObs')?.value?.trim() || null;
const epi = [
  document.getElementById('cadEpiCamisaNum')?.value ? `Camisa:${document.getElementById('cadEpiCamisaNum').value}` : '',
  document.getElementById('cadEpiBotaNum')?.value   ? `Bota:${document.getElementById('cadEpiBotaNum').value}`   : '',
  document.getElementById('cadEpiCalcaNum')?.value  ? `CalÃ§a:${document.getElementById('cadEpiCalcaNum').value}`  : ''
].filter(Boolean).join(' | ') || null;

  if (!nome || !turno) {
    alert('âŒ Nome e Turno sÃ£o obrigatÃ³rios!');
    return;
  }

  const btn = document.getElementById('btnCadastrarMotorista');
  if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }

  try {
    const { error } = await window.supabaseClient
      .from('motoristas')
      .insert([{
        nome, turno, cpf, telefone, chave_pix: chavePix, cnh,
        cnh_venc, data_nascimento: nascimento, data_admissao: admissao, data_demissao: demissao,
        tamanho_epi: epi, observacao: obs, status: 'ativo'
      }]);

    if (error) throw error;

    alert('âœ… Motorista cadastrado com sucesso!');

    ['cadNome','cadCpf','cadTelefone','cadChavePix','cadCnhVenc','cadNascimento','cadAdmissao','cadDemissao','cadObs'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('cadTurno').value = 'dia';
    document.getElementById('cadCnh').value = '';
    document.getElementById('cadEpiCamisaNum').value = '';
    document.getElementById('cadEpiBotaNum').value = '';
    document.getElementById('cadEpiCalcaNum').value = '';

    window.carregarMotoristas();
  } catch (err) {
    alert('âŒ Erro ao salvar: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="user-plus" style="width:16px;height:16px;display:inline;margin-right:6px;"></i>Cadastrar Motorista';
      lucide.createIcons();
    }
  }
};

// FunÃ§Ã£o para calcular e atualizar os cards superiores do Cadastro
window.atualizarCardsCadastro = function() {
  const total = window.motoristasCache.length;
  const inativos = window.motoristasCache.filter(m => m.status === 'inativo').length;
  const ativos = total - inativos;

  const percAtivos = total > 0 ? Math.round((ativos / total) * 100) : 0;
  const percInativos = total > 0 ? Math.round((inativos / total) * 100) : 0;

  // Atualiza o Total
  const elTotal = document.getElementById('totalMotoristas');
  if (elTotal) elTotal.innerText = total;
  
  const elTotalMes = document.getElementById('motoristasMes');
  if (elTotalMes) elTotalMes.innerText = 'Cadastrados no sistema';

  // Atualiza os Ativos
  const elAtivosValor = document.getElementById('motoristasAtivos');
  if (elAtivosValor) elAtivosValor.innerText = ativos;
  
  const elAtivosPerc = document.getElementById('percentualAtivos');
  if (elAtivosPerc) elAtivosPerc.innerText = `${percAtivos}% da frota`;

  // Atualiza os Inativos
  const elInativosValor = document.getElementById('motoristasInativos');
  if (elInativosValor) elInativosValor.innerText = inativos;
  
  const elInativosPerc = document.getElementById('percentualInativos');
  if (elInativosPerc) elInativosPerc.innerText = `${percInativos}% da frota`;
};


// Abrir modal de ediÃ§Ã£o
window.abrirModalEditarMotorista = async function(nome) {
  const motorista = window.motoristasCache.find(m => m.nome === nome);
  
  if (!motorista) {
    alert('Motorista nÃ£o encontrado');
    return;
  }

  document.getElementById('editNomeOriginal').value = motorista.nome;
  document.getElementById('editNome').value = motorista.nome;
  document.getElementById('editTurno').value = motorista.turno;
  document.getElementById('editCpf').value = motorista.cpf || '';
  document.getElementById('editTelefone').value = motorista.telefone || '';
  const elPix = document.getElementById('editChavePix');
  if(elPix) elPix.value = motorista.chave_pix || '';
  document.getElementById('editCnh').value = motorista.cnh || '';
  document.getElementById('editCnhVenc').value = motorista.cnh_venc || '';
document.getElementById('editNascimento').value = motorista.data_nascimento || '';
document.getElementById('editAdmissao').value = motorista.data_admissao || '';
document.getElementById('editDemissao').value = motorista.data_demissao || '';
const epiParts = (motorista.tamanho_epi || '').split(' | ');
document.getElementById('editEpiCamisa').value = (epiParts[0] || '').replace('Camisa:', '');
document.getElementById('editEpiBota').value   = (epiParts[1] || '').replace('Bota:', '');
document.getElementById('editEpiCalca').value  = (epiParts[2] || '').replace('CalÃ§a:', '');
  document.getElementById('editObs').value = motorista.observacao || '';

  document.getElementById('modalEditarMotorista').classList.remove('hidden');
};

window.fecharModalEditar = function() {
  document.getElementById('modalEditarMotorista').classList.add('hidden');
};

// Salvar ediÃ§Ã£o
window.salvarEdicaoMotorista = async function() {
  const nomeOriginal = document.getElementById('editNomeOriginal').value;
  const novoNome = document.getElementById('editNome').value.trim().toUpperCase();
  const turno = document.getElementById('editTurno').value;
  const cpf = document.getElementById('editCpf').value;
  const telefone = document.getElementById('editTelefone').value;
  const elPix = document.getElementById('editChavePix');
  const chavePix = elPix ? elPix.value.trim() : null;
  const cnh = document.getElementById('editCnh').value;
const cnh_venc = document.getElementById('editCnhVenc').value || null;
const nascimento = document.getElementById('editNascimento').value || null;
const admissao = document.getElementById('editAdmissao').value || null;
const demissao = document.getElementById('editDemissao').value || null;
const epi = [
    document.getElementById('editEpiCamisa').value ? `Camisa:${document.getElementById('editEpiCamisa').value}` : '',
    document.getElementById('editEpiBota').value   ? `Bota:${document.getElementById('editEpiBota').value}`     : '',
    document.getElementById('editEpiCalca').value  ? `CalÃ§a:${document.getElementById('editEpiCalca').value}`   : ''
].filter(Boolean).join(' | ') || null;
  const obs = document.getElementById('editObs').value;

  try {
    const { error } = await window.supabaseClient
      .from('motoristas')
      .update({
        nome: novoNome,
        turno,
        cpf,
        telefone,
        chave_pix: chavePix,
        cnh,
        cnh_venc,
        data_nascimento: nascimento,
        data_admissao: admissao,
        data_demissao: demissao,
        tamanho_epi: epi,
        observacao: obs
      })
      .eq('nome', nomeOriginal);

    if (error) throw error;

    alert('âœ… Motorista atualizado!');
    window.fecharModalEditar();
    window.carregarMotoristas();
  } catch (err) {
    alert('âŒ Erro ao editar: ' + err.message);
  }
};

window.filtrarTabelaCadastro = function() {
  const busca = document.getElementById('buscaCadastro').value.toUpperCase();
  const turno = document.getElementById('filtroCadTurno').value;

  let motoristas = window.motoristasCache;

  if (busca) motoristas = motoristas.filter(m => m.nome.includes(busca));
  if (turno) motoristas = motoristas.filter(m => m.turno === turno);

  window.renderizarTabelaMotoristasModal(motoristas);
};

window.toggleStatusMotorista = async function(nome, statusAtual) {
  const novoStatus = statusAtual === 'inativo' ? 'ativo' : 'inativo';
  const acao = novoStatus === 'inativo' ? 'desativar' : 'reativar';
  if (!confirm(`Deseja ${acao} o motorista ${nome}?`)) return;

  const { error } = await window.supabaseClient
    .from('motoristas')
    .update({ status: novoStatus })
    .eq('nome', nome);

  if (error) { alert('Erro: ' + error.message); return; }

  window.carregarMotoristas();
  // recarrega frota/meta tambÃ©m
  if (window.carregarDados) window.carregarDados();
};

