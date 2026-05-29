import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// ROTA DO DIA
// =============================================================
window.carregarRotasDia = async function () {
    const dataRota        = document.getElementById('dataRotaDia')?.value || getHojeStr();
    const board           = document.getElementById('rotaDiaBoard');
    const selectMotorista = document.getElementById('rotaMotorista');

    if (!board) return;

    if (selectMotorista) {
        const selecionado = selectMotorista.value;
        selectMotorista.innerHTML = '<option value="">Selecione...</option>';
        window.motoristas.forEach(nome => {
            selectMotorista.innerHTML += `<option value="${nome}">${nome}</option>`;
        });
        if (window.motoristas.includes(selecionado)) selectMotorista.value = selecionado;
    }

    board.innerHTML = '<div class="text-slate-400 font-bold p-4">Carregando rota...</div>';

    const { data, error } = await supabase
        .from('rotas_dia')
        .select('*')
        .eq('data', dataRota)
        .order('ordem',     { ascending: true })
        .order('criado_em', { ascending: true });

    if (error) {
        board.innerHTML = `<div class="text-red-500 font-bold p-4">Erro ao carregar rota: ${error.message}</div>`;
        return;
    }

    window.renderizarRotasDia(data || []);
};

window.renderizarRotasDia = function (rotas) {
    const board = document.getElementById('rotaDiaBoard');
    if (!board) return;

    const porMotorista = {};
    window.motoristas.forEach(nome => { porMotorista[nome] = []; });
    rotas.forEach(rota => {
        if (!porMotorista[rota.motorista_nome]) porMotorista[rota.motorista_nome] = [];
        porMotorista[rota.motorista_nome].push(rota);
    });

    board.innerHTML = '';

    Object.entries(porMotorista).forEach(([motorista, lista]) => {
        const coluna = document.createElement('div');
        coluna.className = 'rota-coluna';

        const servicosHtml = lista.length
            ? lista.map(rota => window.htmlCardRota(rota)).join('')
            : '<div class="rota-vazio">Sem serviÃ§os</div>';

        coluna.innerHTML = `
            <div class="rota-coluna-header">
                <strong>${motorista}</strong>
                <span>${lista.length} serviÃ§o(s)</span>
            </div>
            <div class="rota-coluna-body">${servicosHtml}</div>
        `;
        board.appendChild(coluna);
    });

    lucide.createIcons();
};

window.htmlCardRota = function (rota) {
    const classeStatus = {
        realizado:     'rota-card-verde',
        carro_quebrado: 'rota-card-vermelho',
        cancelado:     'rota-card-laranja',
    }[rota.status_celula] || 'rota-card-verde';

    const classeTexto = {
        troca:     'rota-fonte-preta',
        colocacao: 'rota-fonte-vermelha',
        retirada:  'rota-fonte-azul',
    }[rota.tipo_texto] || 'rota-fonte-preta';

    const qtd = rota.quantidade  ? `<div class="rota-qtd">${rota.quantidade}</div>`   : '';
    const obs = rota.observacao  ? `<div class="rota-obs">${rota.observacao}</div>`   : '';

    return `
        <div class="rota-card ${classeStatus}">
            <button class="rota-card-delete" onclick="window.excluirServicoRota('${rota.id}')" title="Excluir">
                <i data-lucide="x"></i>
            </button>
            <div class="${classeTexto} rota-descricao">${rota.descricao}</div>
            ${qtd}${obs}
        </div>
    `;
};

window.salvarServicoRota = async function () {
    const dataRota   = document.getElementById('dataRotaDia')?.value || getHojeStr();
    const motorista  = document.getElementById('rotaMotorista')?.value;
    const descricao  = document.getElementById('rotaDescricao')?.value.trim();
    const quantidade = parseFloat(document.getElementById('rotaQuantidade')?.value || '0') || null;
    const statusCelula = document.getElementById('rotaStatus')?.value     || 'realizado';
    const tipoTexto    = document.getElementById('rotaTipoTexto')?.value  || 'troca';
    const observacao   = document.getElementById('rotaObservacao')?.value.trim() || null;

    if (!motorista) { alert('Selecione um motorista.'); return; }
    if (!descricao) { alert('Informe o serviÃ§o.');      return; }

    const { error } = await supabase.from('rotas_dia').insert({
        data:          dataRota,
       motorista_nome: motorista.toUpperCase().trim(),
        descricao,
        quantidade,
        status_celula: statusCelula,
        tipo_texto:    tipoTexto,
        observacao,
        ordem:         Date.now(),
    });

    if (error) { alert('Erro ao salvar serviÃ§o: ' + error.message); return; }

    document.getElementById('rotaDescricao').value  = '';
    document.getElementById('rotaQuantidade').value = '';
    document.getElementById('rotaObservacao').value = '';

    await window.carregarRotasDia();
};

window.excluirServicoRota = async function (id) {
    if (!confirm('Excluir este serviÃ§o da rota?')) return;
    const { error } = await supabase.from('rotas_dia').delete().eq('id', id);
    if (error) { alert('Erro ao excluir serviÃ§o: ' + error.message); return; }
    await window.carregarRotasDia();
};

// =============================================================
// MÃ“DULO: ROTA DO DIA (VISUAL MODERNO)
// =============================================================

// Define o turno padrÃ£o
window.turnoPlanilhaAtual = 'todos';

document.addEventListener('DOMContentLoaded', () => {
    const elData = document.getElementById('dataPlanilhaRota');
    if(elData) {
        const dataHoje = new Date();
        const offset = dataHoje.getTimezoneOffset() * 60000;
        elData.value = new Date(dataHoje.getTime() - offset).toISOString().split('T')[0];
    }
});

// LÃ³gica das Abas (Tabs)
window.mudarTurnoPlanilha = function(turno, btnElement) {
    // Tira a cor ativa de todos os botÃµes
    document.querySelectorAll('.tab-turno').forEach(b => {
        b.classList.remove('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
        b.classList.add('bg-white', 'text-slate-500', 'border-transparent');
    });
    // Bota a cor ativa no botÃ£o clicado
    btnElement.classList.remove('bg-white', 'text-slate-500', 'border-transparent');
    btnElement.classList.add('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');

    window.turnoPlanilhaAtual = turno;
    window.carregarPlanilhaRota();
};

window.marcarPlanilhaNaoSalva = function() {
    const btn = document.getElementById('btnSalvarPlanilha');
    if (btn && !btn.innerText.includes("nÃ£o salvas")) {
        btn.innerHTML = '<i data-lucide="alert-circle" class="w-4 h-4 mr-2"></i> AlteraÃ§Ãµes nÃ£o salvas *';
        btn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
        btn.classList.add('bg-amber-500', 'hover:bg-amber-600');
        lucide.createIcons();
    }
};

window.carregarPlanilhaRota = async function() {
    const dataStr = document.getElementById('dataPlanilhaRota').value;
    const turno = window.turnoPlanilhaAtual;
    if (!dataStr) return;

    // Pega os motoristas do turno selecionado
    let motoristasTurno = [];
    if (turno === 'dia') motoristasTurno = window.motRayanna || [];
    else if (turno === 'noite') motoristasTurno = window.motJulia || [];
    else if (turno === 'especial') motoristasTurno = window.motOutros || [];
    else motoristasTurno = window.motoristas || []; // 'todos'

    const head = document.getElementById('planilhaHead');
    const body = document.getElementById('planilhaBody');

    // Monta o CabeÃ§alho Base
    head.innerHTML = `
        <tr>
            <th class="col-fixa-1">#</th>
            <th class="col-fixa-2 text-left">MOTORISTA <i data-lucide="chevrons-up-down" class="w-3 h-3 inline ml-1"></i></th>
            <th>SERVIÃ‡O 1</th>
            <th>SERVIÃ‡O 2</th>
            <th>SERVIÃ‡O 3</th>
            <th>SERVIÃ‡O 4</th>
            <th>SERVIÃ‡O 5</th>
        </tr>
    `;

    try {
        // Busca do banco
        const { data, error } = await window.supabaseClient
            .from('rotas_planilha')
            .select('conteudo_html')
            .eq('data', dataStr)
            .eq('turno', turno)
            .maybeSingle();

        if (error) throw error;

        // Se tem salvo, injeta. SenÃ£o, cria a matriz limpa!
        if (data && data.conteudo_html) {
            body.innerHTML = data.conteudo_html;
        } else {
            let htmlNovo = '';
            motoristasTurno.forEach((mot, index) => {
                htmlNovo += `
                <tr>
                    <td class="col-fixa-1">${index + 1}</td>
                    <td class="col-fixa-2">${mot}</td>
                    <td></td><td></td><td></td><td></td><td></td>
                </tr>`;
            });
            body.innerHTML = htmlNovo;
        }

        // Restaura o visual do botÃ£o de salvar
        const btn = document.getElementById('btnSalvarPlanilha');
        btn.innerHTML = '<i data-lucide="save" class="w-4 h-4 mr-2"></i> Salvar Planilha';
        btn.classList.remove('bg-amber-500', 'hover:bg-amber-600');
        btn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
        lucide.createIcons();

    } catch (err) {
        console.error("Erro ao carregar planilha:", err);
    }
};

window.salvarPlanilhaRota = async function() {
    const dataStr = document.getElementById('dataPlanilhaRota').value;
    const turno = window.turnoPlanilhaAtual;
    const bodyHtml = document.getElementById('planilhaBody').innerHTML;

    if (!dataStr) return;

    const btn = document.getElementById('btnSalvarPlanilha');
    btn.innerHTML = '<i data-lucide="loader" class="w-4 h-4 mr-2 animate-spin"></i> Salvando...';

    try {
        const { error } = await window.supabaseClient
            .from('rotas_planilha')
            .upsert({ data: dataStr, turno: turno, conteudo_html: bodyHtml }, { onConflict: 'data,turno' });

        if (error) throw error;

        btn.innerHTML = '<i data-lucide="check" class="w-4 h-4 mr-2"></i> Salvo!';
        btn.classList.remove('bg-amber-500', 'bg-indigo-600', 'hover:bg-amber-600', 'hover:bg-indigo-700');
        btn.classList.add('bg-emerald-500', 'hover:bg-emerald-600');
        lucide.createIcons();

        setTimeout(() => {
            btn.innerHTML = '<i data-lucide="save" class="w-4 h-4 mr-2"></i> Salvar Planilha';
            btn.classList.remove('bg-emerald-500', 'hover:bg-emerald-600');
            btn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
            lucide.createIcons();
        }, 2500);

    } catch (err) {
        alert("Erro ao salvar: " + err.message);
        btn.innerHTML = '<i data-lucide="save" class="w-4 h-4 mr-2"></i> Tentar Novamente';
    }
};


