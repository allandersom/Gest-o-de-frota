import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// SIDEBAR E LISTAS
// =============================================================
window.reconstruirListasMotoristas = function () {
    window.renderizarSidebar();
    const selProjMot = document.getElementById('filtroProjMot');
    if (selProjMot) {
        const selecionadoAntes = selProjMot.value;
        selProjMot.innerHTML = '<option value="">Selecione...</option>';
        window.motoristas.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            selProjMot.appendChild(opt);
        });
        if (window.motoristas.includes(selecionadoAntes)) selProjMot.value = selecionadoAntes;
    }
};

window.motoristaTemLancamentoNoMes = function (nome, mes) {
    for (const data in window.bancoDadosCloud) {
        if (dataEstaNoMes(data, mes) && window.bancoDadosCloud[data][nome]) return true;
    }
    return false;
};



window._turnoIndex = 0;
window._turnosCiclo = [
    { value: 'todos',    label: 'Todos',    icone: 'ðŸ‘¥', bg: '#f1f5f9', border: '#e2e8f0', color: '#475569' },
    { value: 'dia',      label: 'Dia',      icone: 'â˜€ï¸', bg: '#fef9c3', border: '#fde047', color: '#854d0e' },
    { value: 'noite',    label: 'Noite',    icone: 'ðŸŒ™', bg: '#ede9fe', border: '#a78bfa', color: '#5b21b6' },
    { value: 'especial', label: 'Especial', icone: 'ðŸš›', bg: '#dcfce7', border: '#86efac', color: '#166534' },
];

window.ciclartarTurno = function () {
    window._turnoIndex = (window._turnoIndex + 1) % window._turnosCiclo.length;
    const t = window._turnosCiclo[window._turnoIndex];

    const input   = document.getElementById('filtroTurno');
    const toggle  = document.getElementById('filtroTurnoToggle');
    const icone   = document.getElementById('filtroTurnoIcone');
    const label   = document.getElementById('filtroTurnoLabel');

    if (input)  input.value = t.value;
    if (label)  label.textContent = t.label;
    if (toggle) {
        toggle.style.background  = t.bg;
        toggle.style.borderColor = t.border;
        toggle.style.color       = t.color;
    }
    if (icone) {
        icone.style.transform = 'rotate(360deg) scale(1.3)';
        setTimeout(() => { icone.textContent = t.icone; icone.style.transform = 'rotate(0deg) scale(1)'; }, 200);
    }

    window.renderizarSidebar();
};

window.renderizarSidebar = function () {
    const ul = document.getElementById('listaMotoristas');
    const selectFiltro = document.getElementById('filtroTurno');
    if (!ul) return;

    ul.innerHTML = '';
    const filtroVal = selectFiltro ? selectFiltro.value : 'todos';
    const elMes = document.getElementById('dataGlobal');
    const mesAtualFiltro = elMes?.value ? elMes.value.substring(0, 7) : anoMesAtual;
    const visibMes = window.visibilidadeCloud[mesAtualFiltro] || {};

    function criarGrupo(titulo, lista, icone) {
        const listaFiltrada = lista.filter(mot => visibMes[mot] !== 'hide').sort();
        if (listaFiltrada.length === 0) return;

        const tituloEl = document.createElement('div');
        tituloEl.innerHTML = `${icone} ${titulo}`;
        ul.appendChild(tituloEl);

        listaFiltrada.forEach(mot => {
            const li = document.createElement('li');
            li.className = 'driver-item';
            if (mot === window.motoristaSelecionado) li.classList.add('active');

            const diasComLancamento = Object.keys(window.bancoDadosCloud)
                .filter(d => dataEstaNoMes(d, mesAtualFiltro) && window.bancoDadosCloud[d][mot])
                .sort();

            const ultimoDia = diasComLancamento[diasComLancamento.length - 1];
            const isDesligadoNesteMes = ultimoDia
                ? window.bancoDadosCloud[ultimoDia][mot].status === 'desligado'
                : false;

            if (isDesligadoNesteMes) {
                li.innerHTML = `<span class="text-red-500 w-full block font-black leading-tight">${mot} <span class="text-[9px] opacity-90 ml-1 bg-red-100 text-red-700 px-1 rounded border border-red-200">(Deslig. no MÃªs)</span></span>`;
            } else {
                li.textContent = mot;
            }

            li.onclick = () => window.selecionarMotorista(mot, li);
            ul.appendChild(li);
        });
    }

    if (filtroVal === 'todos' || filtroVal === 'dia')      criarGrupo('Dia (Rayanna)',      window.motRayanna, 'â˜€ï¸');
    if (filtroVal === 'todos' || filtroVal === 'noite')    criarGrupo('Noite (JÃºlia)',      window.motJulia,   'ðŸŒ™');
    if (filtroVal === 'todos' || filtroVal === 'especial') criarGrupo('Especial (CaÃ§amba)', window.motOutros,  'ðŸš›');

    lucide.createIcons();
};

window.toggleTravaGlobais = function () {
    window.diasUteisTravado = !window.diasUteisTravado;
    const inLanc = document.getElementById('inputDiasUteisLanc');
    const inRank = document.getElementById('inputDiasUteisRank');
    const btnLanc = document.getElementById('btnTravaLanc');
    const btnRank = document.getElementById('btnTravaRank');
    if (!inLanc || !inRank) return;

    if (window.diasUteisTravado) {
        inLanc.setAttribute('readonly', 'true');
        inRank.setAttribute('readonly', 'true');
        if (btnLanc) btnLanc.innerHTML = '<i data-lucide="lock" class="w-5 h-5"></i>';
        if (btnRank) btnRank.innerHTML = '<i data-lucide="lock" class="w-5 h-5"></i>';
    } else {
        inLanc.removeAttribute('readonly');
        inRank.removeAttribute('readonly');
        if (btnLanc) btnLanc.innerHTML = '<i data-lucide="unlock" class="w-5 h-5"></i>';
        if (btnRank) btnRank.innerHTML = '<i data-lucide="unlock" class="w-5 h-5"></i>';
        const viewLanc = document.getElementById('viewLancamentos');
        if (viewLanc && viewLanc.style.display !== 'none') inLanc.focus();
        else inRank.focus();
    }
    lucide.createIcons();
};

window.carregarDiasUteis = function (anoMesStr) {
    const dias = window.configMesesCloud[anoMesStr] || 22;
    setInputVal('inputDiasUteisLanc', dias);
    setInputVal('inputDiasUteisRank', dias);
    return dias;
};

window.salvarDiasUteis = async function (origem) {
    const elId = origem === 'lanc' ? 'inputDiasUteisLanc' : 'inputDiasUteisRank';
    const dias = parseInt(document.getElementById(elId)?.value) || 22;
    if (dias < 1 || dias > 31) return;

    const elGlobal = document.getElementById('dataGlobal');
    const elFiltro = document.getElementById('mesFiltro');
    const mesRef = elGlobal?.value || elFiltro?.value;
    if (!mesRef) return;

    const anoMes = mesRef.substring(0, 7);
    const { error } = await supabase
        .from('config_meses')
        .upsert({ ano_mes: anoMes, dias_uteis_sla: dias }, { onConflict: 'ano_mes' });

    if (error) {
        console.error('Erro ao salvar dias Ãºteis:', error.message);
        alert('Erro ao salvar dias Ãºteis: ' + error.message);
        return;
    }
    await window.carregarDadosDoSupabase();
};

window.calcularSlaMotorista = function (mot, mesFiltro) {
    const visibMes = window.visibilidadeCloud[mesFiltro] || {};
    if (visibMes[mot] === 'hide') return 0;
    if (window.configSlaCloud[mot + '_' + mesFiltro] !== undefined) {
        return window.configSlaCloud[mot + '_' + mesFiltro];
    }
    return window.carregarDiasUteis(mesFiltro);
};

window.toggleTravaSla = async function () {
    if (!window.motoristaSelecionado) { alert('Selecione um motorista primeiro!'); return; }
    const inSla = document.getElementById('inputSlaMotorista');
    const elMes = document.getElementById('dataGlobal');
    if (!inSla) return;
    const mesFiltroStr = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();
    const chaveComMes  = window.motoristaSelecionado + '_' + mesFiltroStr;

    if (inSla.hasAttribute('readonly')) {
        await supabase.from('config_slas').delete().eq('chave', chaveComMes);
        await window.carregarDadosDoSupabase();
    } else {
        await window.salvarSlaMotorista();
    }
};

window.atualizarSlaInput = function () {
    if (!window.motoristaSelecionado) return;
    const elMes = document.getElementById('dataGlobal');
    const mesFiltroStr = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();
    const chaveComMes  = window.motoristaSelecionado + '_' + mesFiltroStr;
    const customSla    = window.configSlaCloud[chaveComMes];
    const slaAtivo     = window.calcularSlaMotorista(window.motoristaSelecionado, mesFiltroStr);

    const inSla  = document.getElementById('inputSlaMotorista');
    const btnSla = document.getElementById('btnTravaSla');

    if (inSla && btnSla) {
        inSla.value = slaAtivo;
        if (customSla !== undefined) {
            inSla.setAttribute('readonly', 'true');
            btnSla.innerHTML   = '<i data-lucide="lock" class="w-4 h-4"></i>';
            btnSla.className   = 'bg-red-100 text-red-600 hover:text-red-700 p-2 rounded-lg shadow-sm border border-red-200 transition-colors shrink-0';
        } else {
            inSla.removeAttribute('readonly');
            btnSla.innerHTML   = '<i data-lucide="unlock" class="w-4 h-4"></i>';
            btnSla.className   = 'text-amber-500 hover:text-amber-700 bg-white p-2 rounded-lg shadow-sm border border-amber-100 transition-colors shrink-0';
        }
    }
    lucide.createIcons();
};

window.salvarSlaMotorista = async function () {
    if (!window.motoristaSelecionado) return;
    const inSla = document.getElementById('inputSlaMotorista');
    const elMes = document.getElementById('dataGlobal');
    if (!inSla) return;
    const val = parseFloat(inSla.value);
    const mesFiltroStr = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();
    const chaveComMes  = window.motoristaSelecionado + '_' + mesFiltroStr;
    if (val >= 0) {
        await supabase.from('config_slas').upsert({ chave: chaveComMes, valor: val }, { onConflict: 'chave' });
        await window.carregarDadosDoSupabase();
    }
};

window.sincronizarMesData = function () {
    const dtG = document.getElementById('dataGlobal');
    const msF = document.getElementById('mesFiltro');
    if (!dtG || !msF) return;
    msF.value = dtG.value;
    window.carregarDiasUteis(dtG.value);
    window.renderizarSidebar();
};

window.sincronizarMesFiltro = function () {
    const msF = document.getElementById('mesFiltro');
    if (!msF) return;
    window.carregarDiasUteis(msF.value);
    window.renderizarSidebar();
};

window.calcularPrevisao = function (totalSoma, anoMesStr, diasUteisAlvo) {
    if (totalSoma === 0) return 0;
    const dataAtual   = new Date();
    const anoAtual    = dataAtual.getFullYear();
    const mesAtual    = String(dataAtual.getMonth() + 1).padStart(2, '0');
    const strAtual    = `${anoAtual}-${mesAtual}`;
    const diasUteisTotais = diasUteisAlvo || window.carregarDiasUteis(anoMesStr);
    let diasUteisCorridos = 0;

    if (anoMesStr < strAtual) {
        diasUteisCorridos = diasUteisTotais;
    } else if (anoMesStr > strAtual) {
        return 0;
    } else {
        const diaHoje    = dataAtual.getDate();
        const diasNoMes  = new Date(anoAtual, parseInt(mesAtual), 0).getDate();
        const progresso  = diaHoje / diasNoMes;
        diasUteisCorridos = Math.max(1, Math.round(diasUteisTotais * progresso));
    }

    if (diasUteisCorridos === 0) return 0;
    return Math.round((totalSoma / diasUteisCorridos) * diasUteisTotais);
};



window.toggleSidebar = function () {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('sidebar-fechada');
};

window.mudarAba = function (aba) {
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));

['viewLancamentos', 'viewRankings', 'viewDomFeriados', 'viewProjecao', 'viewAuditoria', 'viewRotas', 'viewCadastro', 'viewOperador', 'viewFaltas'].forEach(id => {        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    const mapaAbas = {
        lancamentos: { btn: 'btnTabLancamentos', view: 'viewLancamentos' },
        rankings:    { btn: 'btnTabRankings',    view: 'viewRankings'    },
        domferiados: { btn: 'btnTabDomFeriados', view: 'viewDomFeriados' },
        projecao:    { btn: 'btnTabProjecao',    view: 'viewProjecao'    },
        auditoria:   { btn: 'btnTabAuditoria',   view: 'viewAuditoria'   },
        rotas:       { btn: 'btnTabRotas',       view: 'viewRotas'       },
        cadastro:    { btn: 'btnTabCadastro',    view: 'viewCadastro'    },
        operador:    { btn: 'btnTabOperador',    view: 'viewOperador'    },
        faltas:      { btn: 'btnTabFaltas',    view: 'viewFaltas'    },
    };

    const conf = mapaAbas[aba];
    if (!conf) return;

    const btnEl = document.getElementById(conf.btn);
    if (btnEl) btnEl.classList.add('active');
    
    const viewEl = document.getElementById(conf.view);
    if (viewEl) viewEl.style.display = 'block';

    // AÃ§Ãµes especÃ­ficas por aba
    if (aba === 'rankings') {
        window.gerarRankingPeriodo();
        window.gerarRankingMensal();
    } else if (aba === 'domferiados') {
        window.gerarPainelFeriados();
    } else if (aba === 'projecao') {
        window.atualizarGraficosProjecao();
    } else if (aba === 'auditoria') {
        window.carregarAuditoriaLancamentos();
    } else if (aba === 'rotas') {
        window.carregarRotasDia();
    } else if (aba === 'cadastro') {
        window.carregarMotoristas();
    } else if (aba === 'faltas') {
        window.popularSelectFaltas();
        window.renderizarRelatorioFaltas();
    }
};

// Garante que a primeira aba sÃ³ carregue depois do HTML estar pronto
document.addEventListener('DOMContentLoaded', () => {
    window.mudarAba('lancamentos');
});

window.filtrarMotoristas = function () {
    const busca = document.getElementById('buscaMotorista');
    if (!busca) return;
    const input = busca.value.toUpperCase();
    document.querySelectorAll('.driver-item').forEach(item => {
        const nome = item.textContent || item.innerText;
        item.style.display = nome.toUpperCase().includes(input) ? '' : 'none';
    });
};

window.selecionarMotorista = function (nome, elementoLista) {
    window.motoristaSelecionado = nome;
    document.querySelectorAll('.driver-item').forEach(el => el.classList.remove('active'));
    if (elementoLista) elementoLista.classList.add('active');

    const estadoVazio = document.getElementById('estadoVazio');
    const conteudo    = document.getElementById('conteudoMotorista');
    const nomeDisplay = document.getElementById('nomeMotoristaDisplay');

    if (estadoVazio) estadoVazio.style.display = 'none';
    if (conteudo)    conteudo.style.display = 'block';
    if (nomeDisplay) nomeDisplay.textContent = nome;

    const selectVeiculo = document.getElementById('tipoVeiculo');
    if (selectVeiculo) {
        selectVeiculo.innerHTML = `
            <option value="poli_duplo">Poliguindaste Duplo (Meta 8 Cx p/ Faturamento)</option>
            <option value="poliguindaste">Poliguindaste Simples (Meta 4 Cx p/ Faturamento)</option>
            <option value="cacamba">CaminhÃ£o CaÃ§amba (Meta 4 Vg p/ Faturamento)</option>
        `;
        selectVeiculo.value = window.motOutros.includes(nome) ? 'cacamba' : 'poli_duplo';

    }

    const filtroProjMot = document.getElementById('filtroProjMot');
    if (filtroProjMot) filtroProjMot.value = nome;

    window.atualizarSlaInput();
    window.carregarHistoricoMotorista();
    window.atualizarResumosDoMotorista();
    window.atualizarGraficosProjecao();
};

window.selecionarMotoristaProjecao = function (nome) {
    if (!nome) return;
    window.selecionarMotorista(nome, null);
};

// =============================================================
