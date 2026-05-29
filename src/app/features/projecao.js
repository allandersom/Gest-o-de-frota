import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// GRÃFICOS DE PROJEÃ‡ÃƒO
// =============================================================
window.atualizarGraficosProjecao = function () {
    const bancoDados = window.bancoDadosCloud;
    const inicio     = document.getElementById('dataProjInicio')?.value;
    const fim        = document.getElementById('dataProjFim')?.value;
    const filtroTurno = document.getElementById('filtroProjTurno')?.value || 'todos';
    if (!inicio || !fim) return;

    // PerÃ­odo anterior (mÃªs anterior)
    const dIni = new Date(inicio + 'T00:00:00');
    const dFim = new Date(fim    + 'T00:00:00');
    dIni.setMonth(dIni.getMonth() - 1);
    dFim.setMonth(dFim.getMonth() - 1);
    const inicioPassadoStr = formatarDataParaBusca(dIni);
    const fimPassadoStr    = formatarDataParaBusca(dFim);

    let dadosEvolucaoInd = [], mapGeral = {}, stats = { atual: 0, passado: 0 };
    let diasTrabalhadosInd = 0, diasMetaBatidaInd = 0, somaServicosFisicosReal = 0;
    let maxServicosDiarios = 0, dataRecordeFisico = '';
    let somaPontosDiaDaSemana = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    const nomesDias = { 0: 'Domingo', 1: 'Segunda', 2: 'TerÃ§a', 3: 'Quarta', 4: 'Quinta', 5: 'Sexta', 6: 'SÃ¡bado' };

    const elNomeMot = document.getElementById('projecaoNomeMotorista');
    if (elNomeMot) elNomeMot.innerText = window.motoristaSelecionado || 'NinguÃ©m Selecionado';

    for (const [data, motoristasDia] of Object.entries(bancoDados)) {
        const isPeriodoAtual   = dataEstaNoIntervalo(data, inicio, fim);
        const isPeriodoPassado = dataEstaNoIntervalo(data, inicioPassadoStr, fimPassadoStr);
        const dataObj          = new Date(data + 'T00:00:00');
        const diaDaSemana      = dataObj.getDay();
        let pontosDiaGeral     = 0;

        for (const [mot, dados] of Object.entries(motoristasDia)) {
            const statusN = !dados.status || dados.status === 'normal';
            const pts     = dados.pontos !== undefined
                ? dados.pontos
                : window.calcularPontosMotorista(mot, dados.servicos || 0, dados.tipoVeiculo);
            const qtdReal = statusN ? (dados.servicos || 0) : 0;

            if (mot === window.motoristaSelecionado) {
                if (isPeriodoAtual && statusN) {
                    stats.atual += pts;
                    somaServicosFisicosReal += qtdReal;
                    if (qtdReal > maxServicosDiarios) { maxServicosDiarios = qtdReal; dataRecordeFisico = data; }
                    if (diaDaSemana !== 0 && diaDaSemana !== 6 && !dados.isFeriado) {
                        diasTrabalhadosInd++;
                        if (pts >= window.getMetaDiaria(mot)) diasMetaBatidaInd++;
                    }
                    dadosEvolucaoInd.push({ dataStr: data, pontos: pts });
                }
                if (isPeriodoPassado && statusN) stats.passado += pts;
            }

            const incluirNoGeral =
                filtroTurno === 'todos' ||
                (filtroTurno === 'dia'      && window.motRayanna.includes(mot)) ||
                (filtroTurno === 'noite'    && window.motJulia.includes(mot))   ||
                (filtroTurno === 'especial' && window.motOutros.includes(mot));

            if (isPeriodoAtual && incluirNoGeral && statusN) {
                pontosDiaGeral += pts;
                somaPontosDiaDaSemana[diaDaSemana] += pts;
            }
        }
        if (isPeriodoAtual) mapGeral[data] = pontosDiaGeral;
    }

    const txtSufixo = window.motOutros.includes(window.motoristaSelecionado) ? ' vg' : ' cx';

    const _set = (id, txt) => { const el = document.getElementById(id); if (el) el.innerText = txt; };
    _set('statMesAtual',   Math.round(stats.atual)   + txtSufixo);
    _set('statMesPassado', Math.round(stats.passado) + txtSufixo);

    const elCrescimento = document.getElementById('statCrescimento');
    if (elCrescimento) {
        if (!window.motoristaSelecionado) {
            elCrescimento.innerHTML = `<span class="text-slate-500 bg-slate-100 px-3 py-1 rounded-xl text-sm font-bold">Selecione na lista</span>`;
        } else {
            const diff = Math.round(stats.atual - stats.passado);
            if (diff > 0)      elCrescimento.innerHTML = `<span class="text-emerald-600 bg-emerald-100 px-3 py-1 rounded-xl text-sm font-bold">+${diff}${txtSufixo}</span><span class="text-xs text-slate-500 font-medium">vs Per. Anterior</span>`;
            else if (diff < 0) elCrescimento.innerHTML = `<span class="text-red-600 bg-red-100 px-3 py-1 rounded-xl text-sm font-bold">-${Math.abs(diff)}${txtSufixo}</span><span class="text-xs text-slate-500 font-medium">vs Per. Anterior</span>`;
            else               elCrescimento.innerHTML = `<span class="text-slate-600 bg-slate-100 px-3 py-1 rounded-xl text-sm font-bold">Empatado</span><span class="text-xs text-slate-500 font-medium">vs Per. Anterior</span>`;
        }
    }

    const winRate = diasTrabalhadosInd > 0 ? Math.round((diasMetaBatidaInd / diasTrabalhadosInd) * 100) : 0;
    const elWinRate = document.getElementById('statWinRate');
    if (elWinRate) {
        elWinRate.innerText = `${winRate}%`;
        const elSub = document.getElementById('statWinRateSub');
        if (elSub) elSub.innerText = `${diasMetaBatidaInd} metas batidas em ${diasTrabalhadosInd} dias Ãºteis`;
    }

    const mediaReal      = diasTrabalhadosInd > 0 ? (somaServicosFisicosReal / diasTrabalhadosInd).toFixed(1) : '0.0';
    const metaDiariaFixa = window.motoristaSelecionado ? window.getMetaDiaria(window.motoristaSelecionado) : 0;
    const elMediaReal    = document.getElementById('statMediaReal');
    if (elMediaReal) {
        elMediaReal.innerText = `${mediaReal} ${txtSufixo}/dia`;
        const metaVisual = window.motOutros.includes(window.motoristaSelecionado)
            ? (metaDiariaFixa / 2) + ' vg'
            : metaDiariaFixa + ' cx';
        const elNec = document.getElementById('statMediaNec');
        if (elNec) elNec.innerText = `SLA pede: ${metaVisual} /dia`;
    }

    const elRecorde = document.getElementById('statRecorde');
    if (elRecorde) {
        elRecorde.innerText = `${maxServicosDiarios} ${txtSufixo}`;
        const elRecordeData = document.getElementById('statRecordeData');
        if (elRecordeData) elRecordeData.innerText = dataRecordeFisico ? `Dia ${formatarDataParaExibicao(dataRecordeFisico)}` : 'Sem registros';
    }

    const melhorDiaChave = Object.keys(somaPontosDiaDaSemana).reduce((a, b) =>
        somaPontosDiaDaSemana[a] > somaPontosDiaDaSemana[b] ? a : b
    );
    const ptsMelhorDia = somaPontosDiaDaSemana[melhorDiaChave];
    const elMelhorDia  = document.getElementById('statMelhorDia');
    if (elMelhorDia) {
        if (ptsMelhorDia > 0 && nomesDias[melhorDiaChave]) {
            elMelhorDia.innerText = nomesDias[melhorDiaChave];
            const elPts = document.getElementById('statMelhorDiaPts');
            if (elPts) elPts.innerText = `${Math.round(ptsMelhorDia)} pts acumulados`;
        } else {
            elMelhorDia.innerText = 'N/A';
            const elPts = document.getElementById('statMelhorDiaPts');
            if (elPts) elPts.innerText = 'Sem dados';
        }
    }

    // GrÃ¡ficos
    dadosEvolucaoInd.sort((a, b) => new Date(a.dataStr) - new Date(b.dataStr));
    const labelsInd  = dadosEvolucaoInd.map(d => formatarDataParaExibicao(d.dataStr).substring(0, 5));
    const dataInd    = dadosEvolucaoInd.map(d => d.pontos);
    const arrayGeral = Object.keys(mapGeral)
        .map(k => ({ dataStr: k, pontos: mapGeral[k] }))
        .sort((a, b) => new Date(a.dataStr) - new Date(b.dataStr));
    const labelsGeral = arrayGeral.map(d => formatarDataParaExibicao(d.dataStr).substring(0, 5));
    const dataGeral   = arrayGeral.map(d => d.pontos);

    Chart.defaults.font.family = "'Inter', sans-serif";

    const ctxInd = document.getElementById('chartEvolucaoIndividual');
    if (ctxInd) {
        if (window.chartInstanciaInd) window.chartInstanciaInd.destroy();
        window.chartInstanciaInd = new Chart(ctxInd.getContext('2d'), {
            type: 'line',
            data: {
                labels: labelsInd,
                datasets: [{ label: 'Volume', data: dataInd, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.1)', borderWidth: 3, pointBackgroundColor: '#fff', pointBorderColor: '#2563eb', fill: true, tension: 0.3 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true } } },
        });
    }

    const ctxGeral = document.getElementById('chartEvolucaoGeral');
    if (ctxGeral) {
        if (window.chartInstanciaGeral) window.chartInstanciaGeral.destroy();
        window.chartInstanciaGeral = new Chart(ctxGeral.getContext('2d'), {
            type: 'line',
            data: {
                labels: labelsGeral,
                datasets: [{ label: 'Frota', data: dataGeral, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', borderWidth: 3, pointBackgroundColor: '#fff', pointBorderColor: '#10b981', fill: true, tension: 0.3 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true } } },
        });
    }
};

// =============================================================
