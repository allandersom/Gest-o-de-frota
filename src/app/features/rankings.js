import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// RESUMOS
// =============================================================
window.atualizarResumosDoMotorista = function () {
    if (!window.motoristaSelecionado) return;
    const elLanc = document.getElementById('dataLancamento');
    if (!elLanc) return;
    const dataRefStr = elLanc.value;
    if (!dataRefStr) return;

    const bancoDados = window.bancoDadosCloud;

    // Total do Dia
    const totalDia = bancoDados[dataRefStr]?.[window.motoristaSelecionado]?.valor ?? 0;
    const elTotalDia = document.getElementById('motoristaTotalDia');
    if (elTotalDia) elTotalDia.innerText = formatarMoeda(totalDia);

    // Total da Semana
    let totalSemana = 0;
    const dataObj = new Date(dataRefStr + 'T00:00:00');
    const diffParaSegunda = dataObj.getDay() === 0 ? -6 : 1 - dataObj.getDay();
    const dataSegunda = new Date(dataObj);
    dataSegunda.setDate(dataObj.getDate() + diffParaSegunda);

    for (let i = 0; i < 7; i++) {
        const diaCheck = new Date(dataSegunda);
        diaCheck.setDate(dataSegunda.getDate() + i);
        const diaCheckStr = formatarDataParaBusca(diaCheck);
        totalSemana += bancoDados[diaCheckStr]?.[window.motoristaSelecionado]?.valor ?? 0;
    }
    const elTotalSemana = document.getElementById('motoristaTotalSemana');
    if (elTotalSemana) elTotalSemana.innerText = formatarMoeda(totalSemana);

    // Totais do mÃªs
    const elMes = document.getElementById('dataGlobal');
    const anoMesFiltro = elMes?.value ? elMes.value.substring(0, 7) : dataRefStr.substring(0, 7);
    let totalCaixasMes = 0, totalViagensMes = 0, totalFatMes = 0, totalPontosMes = 0;

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
        if (dataEstaNoMes(dataStr, anoMesFiltro) && dadosDia[window.motoristaSelecionado]) {
            const r = dadosDia[window.motoristaSelecionado];
            if (!r.status || r.status === 'normal') {
                if (r.tipoVeiculo === 'cacamba') totalViagensMes += (r.servicos || 0);
                else                             totalCaixasMes  += (r.servicos || 0);
                totalPontosMes += r.pontos !== undefined
                    ? r.pontos
                    : window.calcularPontosMotorista(window.motoristaSelecionado, r.servicos || 0, r.tipoVeiculo);
            }
            totalFatMes += r.valor;
        }
    }

    const metaDiaria         = window.getMetaDiaria(window.motoristaSelecionado);
    const diasUteisMotorista  = window.calcularSlaMotorista(window.motoristaSelecionado, anoMesFiltro);
    const metaMensalPontos    = diasUteisMotorista * metaDiaria;
    const previsaoPontos      = window.calcularPrevisao(totalPontosMes, anoMesFiltro, diasUteisMotorista);
    const isEspecial          = window.motOutros.includes(window.motoristaSelecionado);

    let textoMeta = '';
    if (isEspecial) {
        textoMeta = `${metaMensalPontos / 2} vg`;
        const elCaixas = document.getElementById('motoristaCaixasMes');
        if (elCaixas) elCaixas.innerText = `${totalCaixasMes} cx | ${totalViagensMes} vg`;
        const elPrevisao = document.getElementById('motoristaPrevisaoMes');
        if (elPrevisao) elPrevisao.innerText = `${previsaoPontos / 2} vg`;
    } else {
        textoMeta = `${metaMensalPontos} cx`;
        const elCaixas = document.getElementById('motoristaCaixasMes');
        if (elCaixas) elCaixas.innerText = `${totalCaixasMes} cx`;
        const exibeCaixas = totalPontosMes > 0 && totalCaixasMes > totalPontosMes
            ? Math.round(previsaoPontos * (totalCaixasMes / totalPontosMes))
            : previsaoPontos;
        const elPrevisao = document.getElementById('motoristaPrevisaoMes');
        if (elPrevisao) elPrevisao.innerText = `${exibeCaixas} cx`;
    }

    const elMeta = document.getElementById('motoristaMetaMes');
    if (elMeta) elMeta.innerText = `Meta (Elo): ${textoMeta} | Fat: ${formatarMoeda(totalFatMes)}`;
};

window.atualizarResumosGlobais = function () {
    const elLanc = document.getElementById('dataLancamento');
    const dataRefStr = elLanc ? elLanc.value : null;
    const elGlobal = document.getElementById('dataGlobal');
    const mesGlobalStr = elGlobal
        ? elGlobal.value.substring(0, 7)
        : (dataRefStr ? dataRefStr.substring(0, 7) : null);
    if (!mesGlobalStr) return;

    const bancoDados = window.bancoDadosCloud;
    let totalDiaGlobal = 0, caixasDiaGlobal = 0, totalMesGlobal = 0, caixasMesGlobal = 0;

    if (dataRefStr && bancoDados[dataRefStr]) {
        for (const mot in bancoDados[dataRefStr]) {
            const d = bancoDados[dataRefStr][mot];
            totalDiaGlobal += d.valor;
            if (d.tipoVeiculo !== 'cacamba' && (!d.status || d.status === 'normal')) {
                caixasDiaGlobal += d.servicos || 0;
            }
        }
    }

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
        if (dataEstaNoMes(dataStr, mesGlobalStr)) {
            for (const mot in dadosDia) {
                const d = dadosDia[mot];
                totalMesGlobal += d.valor;
                if (d.tipoVeiculo !== 'cacamba' && (!d.status || d.status === 'normal')) {
                    caixasMesGlobal += d.servicos || 0;
                }
            }
        }
    }

    const _set = (id, txt) => { const el = document.getElementById(id); if (el) el.innerText = txt; };
    _set('totalDiaGlobal',     formatarMoeda(totalDiaGlobal));
    _set('caixasDiaGlobal',    `${caixasDiaGlobal} cx`);
    _set('totalSemanaGlobal',  formatarMoeda(totalMesGlobal));
    _set('caixasSemanaGlobal', `${caixasMesGlobal} cx`);
};

window.gerarRankingPeriodo = function () {
    const elInicio = document.getElementById('dataRankingInicio');
    const elFim    = document.getElementById('dataRankingFim');
    if (!elInicio || !elFim) return;
    const inicio = elInicio.value;
    const fim    = elFim.value;
    if (!inicio || !fim) return;

    const bancoDados = window.bancoDadosCloud;
    let rankPeriodo  = {};
    
    // VariÃ¡veis que vÃ£o contar TUDO para o topo
    let totalFatGeral = 0;
    let totalCaixasGeral = 0;
    let totalViagensGeral = 0;

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
        if (dataEstaNoIntervalo(dataStr, inicio, fim)) {
            const diaDaSemana = new Date(dataStr + 'T00:00:00').getDay();
            for (const [mot, dados] of Object.entries(dadosDia)) {
                if (!rankPeriodo[mot]) rankPeriodo[mot] = { caixas: 0, viagens: 0, valor: 0, extra: 0, diasTrab: 0, pontos: 0 };
                
                rankPeriodo[mot].valor += dados.valor;
                rankPeriodo[mot].extra += dados.valorExtra || 0;
                
                // Soma no Faturamento Geral do topo
                totalFatGeral += dados.valor;

                if (!dados.status || dados.status === 'normal') {
                    if (dados.tipoVeiculo === 'cacamba') {
                        rankPeriodo[mot].viagens += dados.servicos || 0;
                        totalViagensGeral += dados.servicos || 0; // Soma Viagens pro topo
                    } else {
                        rankPeriodo[mot].caixas  += dados.servicos || 0;
                        totalCaixasGeral += dados.servicos || 0; // Soma Caixas pro topo
                    }
                    rankPeriodo[mot].pontos += dados.pontos !== undefined
                        ? dados.pontos
                        : window.calcularPontosMotorista(mot, dados.servicos || 0, dados.tipoVeiculo);
                    if (diaDaSemana !== 0 && diaDaSemana !== 6 && !dados.isFeriado) rankPeriodo[mot].diasTrab++;
                }
            }
        }
    }

    // AQUI Ã‰ A MÃGICA QUE INJETA NO HTML
    const elQtd = document.getElementById('totalQtdPeriodo');
    if (elQtd) elQtd.innerText = `${totalCaixasGeral} cx | ${totalViagensGeral} vg`;
    
    const elFat = document.getElementById('totalFatPeriodo');
    if (elFat) elFat.innerText = formatarMoeda(totalFatGeral);

    const rankArray = Object.keys(rankPeriodo).map(mot => {
        const metaTotalPeriodo = window.getMetaDiaria(mot) * rankPeriodo[mot].diasTrab;
        const porcentagem = metaTotalPeriodo > 0 ? (rankPeriodo[mot].pontos / metaTotalPeriodo) * 100 : 0;
        return { nome: mot, ...rankPeriodo[mot], porcentagem };
    }).filter(item => item.pontos > 0 || item.valor > 0);

    rankArray.sort((a, b) => b.porcentagem - a.porcentagem);

    const divLista = document.getElementById('listaRankingDiario');
    if (!divLista) return;
    divLista.innerHTML = '';

    if (rankArray.length === 0) {
        divLista.innerHTML = '<div class="text-center text-slate-400 py-8 font-medium">Nenhum serviÃ§o normal no perÃ­odo. ðŸ˜´</div>';
        return;
    }

    rankArray.forEach((mot, index) => {
        const porcentagemStr = formatarPercentual(mot.porcentagem);
        const classeBarra    = mot.porcentagem >= 100 ? 'meta-batida' : (mot.porcentagem >= 80 ? 'meta-excedida' : 'meta-ruim');
        const larguraBarra   = Math.min(mot.porcentagem, 100);
        const extraBadge     = mot.extra > 0
            ? `<span class="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded ml-2">+ Extra ${formatarMoeda(mot.extra)}</span>`
            : '';
        const textoQtd = formatarQuantidadeMista(mot.caixas, mot.viagens, window.motOutros.includes(mot.nome));

// Busca a chave PIX do motorista no cache
const cadastro = (window.motoristasCache || []).find(m => m.nome === mot.nome);
const pixHtml = cadastro?.chave_pix
    ? `<span style="font-size:11px; color:var(--gray-400); display:flex; align-items:center; gap:4px; margin-top:2px;">
           <i data-lucide="diamond" style="width:11px; height:11px; color:#16a34a;"></i>
           ${cadastro.chave_pix}
       </span>`
    : '';

const linha = document.createElement('div');
linha.className = 'diario-row';
linha.innerHTML = `
    <div class="diario-top">
        <div style="display:flex; flex-direction:column;">
            <span class="diario-nome">#${index + 1} - ${mot.nome} <span class="text-blue-500 font-black">(${textoQtd})</span> ${extraBadge}</span>
            ${pixHtml}
        </div>
        <span class="diario-faturamento">${formatarMoeda(mot.valor)}</span>
    </div>
    <div class="progress-wrapper">
        <div class="progress-bar-bg"><div class="progress-bar-fill ${classeBarra}" style="width: ${larguraBarra}%;"></div></div>
        <span class="progress-text" title="Baseado nos dias trabalhados">${porcentagemStr}</span>
    </div>
`;

// Re-renderiza os Ã­cones Lucide nas novas linhas
if (window.lucide) window.lucide.createIcons({ nodes: [linha] });
        divLista.appendChild(linha);
    });
};

// =============================================================
// FUNÃ‡ÃƒO PARA EXPORTAR O RANKING EM PDF
// =============================================================
window.exportarRankingPeriodoPDF = function() {
    const inicio = document.getElementById('dataRankingInicio')?.value;
    const fim    = document.getElementById('dataRankingFim')?.value;
    if (!inicio || !fim) return alert('Selecione o perÃ­odo antes de exportar.');

    // Formata datas para exibiÃ§Ã£o: 2026-05-01 â†’ 01/05/2026
    const fmt = d => d.split('-').reverse().join('/');
    const periodoLabel = `${fmt(inicio)} atÃ© ${fmt(fim)}`;

    // Pega as linhas jÃ¡ renderizadas e reconstrÃ³i com PIX
    const linhasOriginais = document.querySelectorAll('#listaRankingDiario .diario-row');
    let linhasHtml = '';
    linhasOriginais.forEach((linha) => {
        const nomeEl  = linha.querySelector('.diario-nome');
        const fatEl   = linha.querySelector('.diario-faturamento');
        const barraEl = linha.querySelector('.progress-bar-fill');
        const percEl  = linha.querySelector('.progress-text');

        // Usa innerText para evitar SVGs/Ã­cones Lucide no HTML
        const nomeTexto = nomeEl ? nomeEl.innerText : '';
        const fatTexto  = fatEl  ? fatEl.innerText  : '';
        const largura   = barraEl ? barraEl.style.width : '0%';
        const classeBar = barraEl ? barraEl.className.replace('progress-bar-fill','').trim() : '';
        const percTexto = percEl  ? percEl.innerText : '';

        const corBarra = classeBar === 'meta-batida' ? '#22c55e' : classeBar === 'meta-excedida' ? '#f59e0b' : '#ef4444';

        // Busca o nome puro para encontrar o PIX no cache
        const nomeMotorista = nomeTexto.replace(/#\d+\s*-\s*/, '').replace(/\(.*\)/, '').trim();
        const cadastro = (window.motoristasCache || []).find(m =>
            nomeMotorista && m.nome.toLowerCase() === nomeMotorista.toLowerCase()
        );
        const pixHtml = cadastro?.chave_pix
            ? `<div style="font-size:10px;color:#6b7280;margin-top:3px;">PIX: ${cadastro.chave_pix}</div>`
            : '';

        linhasHtml += `
            <div style="padding:12px 14px;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:8px;page-break-inside:avoid;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
                    <div>
                        <div style="font-size:13px;font-weight:600;color:#111827;">${nomeTexto}</div>
                        ${pixHtml}
                    </div>
                    <div style="font-family:monospace;font-weight:600;color:#059669;font-size:15px;">${fatTexto}</div>
                </div>
                <div style="display:flex;align-items:center;gap:10px;">
                    <div style="flex:1;background:#f3f4f6;height:6px;border-radius:999px;overflow:hidden;">
                        <div style="height:100%;border-radius:999px;width:${largura};background:${corBarra};"></div>
                    </div>
                    <span style="font-size:11px;font-weight:600;color:#6b7280;width:52px;text-align:right;">${percTexto}</span>
                </div>
            </div>`;
    });

    const totalQtd = document.getElementById('totalQtdPeriodo')?.innerText || 'â€”';
    const totalFat = document.getElementById('totalFatPeriodo')?.innerText  || 'â€”';
    // Monta seÃ§Ã£o de status (motoristas sem serviÃ§o no perÃ­odo)
const statusLabels = {
    licenca: 'FÃ©rias', folga: 'Folga', falta: 'Falta',
    polioff: 'Poli OFF', desligado: 'Desligado', atestado: 'Atestado',
};
let statusHtml = '';
const bancoDados = window.bancoDadosCloud;
const statusPorMot = {};

for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
    if (dataStr < inicio || dataStr > fim) continue;
    for (const [mot, dados] of Object.entries(dadosDia)) {
        if (dados.status && dados.status !== 'normal' && (!dados.servicos || dados.servicos === 0)) {
            if (!statusPorMot[mot]) statusPorMot[mot] = [];
            const d = dataStr.split('-').reverse().join('/');
            const label = statusLabels[dados.status] || dados.status;
            statusPorMot[mot].push(`${d}: ${label}`);
        }
    }
}

if (Object.keys(statusPorMot).length > 0) {
    statusHtml = `
        <div style="margin-top:20px;border-top:1px solid #e5e7eb;padding-top:16px;">
            <div style="font-size:13px;font-weight:700;color:#374151;margin-bottom:10px;">ðŸ“‹ Status por Motorista</div>
            ${Object.entries(statusPorMot).map(([mot, dias]) => `
                <div style="margin-bottom:8px;padding:10px 12px;background:#f9fafb;border-radius:8px;border:1px solid #e5e7eb;">
                    <div style="font-size:12px;font-weight:600;color:#111827;">${mot}</div>
                    <div style="font-size:11px;color:#6b7280;margin-top:3px;">${dias.join(' Â· ')}</div>
                </div>`).join('')}
        </div>`;
}

    // Abre janela de impressÃ£o com o conteÃºdo â€” soluÃ§Ã£o 100% confiÃ¡vel, sem html2canvas
    const janelaImpressao = window.open('', '_blank', 'width=800,height=900');
    janelaImpressao.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Ranking por PerÃ­odo - ${periodoLabel}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; padding: 28px; background: #fff; color: #111827; }
        @media print {
            body { padding: 16px; }
            @page { margin: 10mm; size: A4 portrait; }
        }
    </style>
</head>
<body>
    <!-- CabeÃ§alho -->
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px;">
        <div style="background:#dcfce7;border-radius:10px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:20px;">ðŸ“Š</div>
        <div>
            <div style="font-size:17px;font-weight:700;color:#111827;">Ranking por PerÃ­odo</div>
            <div style="font-size:12px;color:#9ca3af;">Total de serviÃ§os e faturamento</div>
        </div>
    </div>
    <!-- PerÃ­odo -->
    <div style="font-size:11px;color:#6b7280;margin-bottom:16px;padding-left:52px;">ðŸ“… ${periodoLabel}</div>
    <!-- Badge de totais -->
    <div style="display:flex;justify-content:space-between;background:#f9fafb;border:1px solid #d1fae5;border-radius:10px;padding:12px 16px;margin-bottom:20px;">
        <div>
            <div style="font-size:9px;font-weight:600;color:#059669;text-transform:uppercase;letter-spacing:.08em;">Total de ServiÃ§os no PerÃ­odo</div>
            <div style="font-size:15px;font-weight:700;color:#16a34a;">${totalQtd}</div>
        </div>
        <div style="text-align:right;">
            <div style="font-size:9px;font-weight:600;color:#059669;text-transform:uppercase;letter-spacing:.08em;">Faturamento no PerÃ­odo</div>
            <div style="font-size:15px;font-weight:700;color:#059669;">${totalFat}</div>
        </div>
    </div>
    <!-- Lista de motoristas -->
    ${linhasHtml}
    ${statusHtml} 
    <script>
        window.onload = function() {
            window.print();
            window.onafterprint = function() { window.close(); };
        };
    <\/script>
</body>
</html>`);
    janelaImpressao.document.close();
};

window.obterRankElo = function (percentual) {
    if (percentual >= 100) return { nome: 'Ouro',  classe: 'elo-ouro'   };
    if (percentual >= 80)  return { nome: 'Prata', classe: 'elo-prata'  };
    return { nome: 'Bronze', classe: 'elo-bronze' };
};

window.gerarRankingMensal = function () {
    const elFiltro = document.getElementById('mesFiltro');
    if (!elFiltro) return;
    const mesFiltro = elFiltro.value;
    if (!mesFiltro) return;

    const diasUteisGlobais = window.carregarDiasUteis(mesFiltro);
    const bancoDados = window.bancoDadosCloud;
    let acumuladoMes = {};
    let totalCaixasFrota = 0, totalViagensFrota = 0, totalFatMesFrota = 0;

    window.motoristas.forEach(m => { acumuladoMes[m] = { caixas: 0, viagens: 0, valor: 0, pontos: 0 }; });
    window.motoristasInativos.forEach(m => { acumuladoMes[m] = { caixas: 0, viagens: 0, valor: 0, pontos: 0 }; });

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
        if (dataEstaNoMes(dataStr, mesFiltro)) {
            for (const [mot, dados] of Object.entries(dadosDia)) {
                if (!acumuladoMes[mot]) continue;
                const statusMot = (dados.status || 'normal').toLowerCase();
                if (statusMot === 'normal') {
                    if (dados.tipoVeiculo === 'cacamba') {
                        acumuladoMes[mot].viagens += dados.servicos || 0;
                        totalViagensFrota += dados.servicos || 0;
                    } else {
                        acumuladoMes[mot].caixas += dados.servicos || 0;
                        totalCaixasFrota += dados.servicos || 0;
                    }
                    acumuladoMes[mot].pontos += dados.pontos !== undefined
                        ? dados.pontos
                        : window.calcularPontosMotorista(mot, dados.servicos || 0, dados.tipoVeiculo);
                }
                acumuladoMes[mot].valor += dados.valor;
                totalFatMesFrota += dados.valor;
            }
        }
    }

    function getMetaCalculadaMotorista(mot) {
        const slaMotorista    = window.calcularSlaMotorista(mot, mesFiltro);
        const metaDiaria      = window.getMetaDiaria(mot);
        const metaCheiaDoMes  = metaDiaria * diasUteisGlobais;
        if (diasUteisGlobais === 0) return 0;
        return metaCheiaDoMes * (slaMotorista / diasUteisGlobais);
    }

    let ptsRayanna = 0, feitasRayanna = 0;
    window.motRayanna.forEach(mot => {
        ptsRayanna   += getMetaCalculadaMotorista(mot);
        feitasRayanna += acumuladoMes[mot]?.pontos ?? 0;
    });

    let ptsJulia = 0, feitasJulia = 0;
    window.motJulia.forEach(mot => {
        ptsJulia   += getMetaCalculadaMotorista(mot);
        feitasJulia += acumuladoMes[mot]?.pontos ?? 0;
    });

    const ptsGeral    = ptsRayanna + ptsJulia;
    const feitasGeral = feitasRayanna + feitasJulia;

    const elViagens = document.getElementById('totalViajensMesGlobal');
    if (elViagens) elViagens.innerText = `${totalViagensFrota} vg`;
    const elFat = document.getElementById('totalFatMensalLeaderboard');
    if (elFat) elFat.innerText = formatarMoeda(totalFatMesFrota);

    function renderizarMeta(feitas, meta, elValor, elFalta) {
        const perc           = meta > 0 ? ((feitas / meta) * 100).toFixed(1) : 0;
        const faltam         = Math.max(0, meta - feitas);
        const metaFormatada  = formatarNumeroInteligente(meta);
        const faltamFormatado = formatarNumeroInteligente(faltam);
        const elV = document.getElementById(elValor);
        const elF = document.getElementById(elFalta);
        if (elV) elV.innerText = `${Math.round(feitas)} / ${metaFormatada} cx`;
        if (elF) elF.innerText = `${perc}% | Faltam ${faltamFormatado} cx`;
    }

    renderizarMeta(feitasGeral,   ptsGeral,   'metaGeralGlobal',   'faltaGeralGlobal');
    renderizarMeta(feitasRayanna, ptsRayanna, 'metaRayannaGlobal', 'faltaRayannaGlobal');
    renderizarMeta(feitasJulia,   ptsJulia,   'metaJuliaGlobal',   'faltaJuliaGlobal');

    const rankFinal = Object.keys(acumuladoMes).map(mot => {
        const info            = acumuladoMes[mot];
        const metaMensalPontos = getMetaCalculadaMotorista(mot);
        const percentualMeta  = metaMensalPontos > 0 ? (info.pontos / metaMensalPontos) * 100 : 0;
       return { nome: mot, caixas: info.caixas, viagens: info.viagens, valor: info.valor, pontos: info.pontos, percentual: percentualMeta, metaExata: metaMensalPontos, inativo: window.motoristasInativos.includes(mot) };
    }).filter(item => item.pontos > 0 || item.valor > 0).sort((a, b) => b.percentual - a.percentual);

    const divLista = document.getElementById('listaLeaderboard');
    if (!divLista) return;
    divLista.innerHTML = '';

    if (rankFinal.length === 0) {
        divLista.innerHTML = '<div class="text-center text-slate-400 py-8 font-medium">Sem registros vÃ¡lidos.</div>';
        return;
    }

    rankFinal.forEach((mot, index) => {
        const eloInfo       = window.obterRankElo(mot.percentual);
        const percentualStr = formatarPercentual(mot.percentual);

        let corPercent, bgPercent, borderPercent;
        if (mot.percentual >= 100)     { corPercent = '#10b981'; bgPercent = '#d1fae5'; borderPercent = '#a7f3d0'; }
        else if (mot.percentual >= 80) { corPercent = '#d97706'; bgPercent = '#fef3c7'; borderPercent = '#fde68a'; }
        else                           { corPercent = '#ef4444'; bgPercent = '#fee2e2'; borderPercent = '#fca5a5'; }

        const textoQtd = formatarQuantidadeMista(mot.caixas, mot.viagens, window.motOutros.includes(mot.nome));
        const faltam   = mot.metaExata - mot.pontos;
        let htmlFaltam = '';

        if (faltam > 0) {
            const calcVisual = window.motOutros.includes(mot.nome) ? faltam / 2 : faltam;
            const txtFaltam  = window.motOutros.includes(mot.nome)
                ? `Faltam ${formatarNumeroInteligente(calcVisual)} vg`
                : `Faltam ${formatarNumeroInteligente(calcVisual)} cx`;
            htmlFaltam = `<span class="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded ml-2 font-bold">${txtFaltam}</span>`;
        } else {
            htmlFaltam = `<span class="text-[10px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded ml-2 font-bold">Meta OK!</span>`;
        }

        const linha = document.createElement('div');
        linha.className = 'elo-row';
        linha.innerHTML = `
            <div class="posicao">#${index + 1}</div>
            <div class="nome-motorista-rank" ${mot.inativo ? 'style="color:#ef4444;"' : ''}>${mot.nome}<span class="valor-sub">Fat: ${formatarMoeda(mot.valor)}</span></div>
            <div><span class="badge-elo ${eloInfo.classe}">${eloInfo.nome}</span></div>
            <div class="valor-destaque text-blue-500 flex items-center">
                ${textoQtd}
                <span class="badge-percent text-[11px]" style="background:${bgPercent}; color:${corPercent}; border-color:${borderPercent};">${percentualStr}</span>
                ${htmlFaltam}
            </div>
        `;
        divLista.appendChild(linha);
    });
};

// =============================================================
