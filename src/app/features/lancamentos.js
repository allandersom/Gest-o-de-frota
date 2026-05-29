import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// SALVAR LANÃ‡AMENTO
// =============================================================
window.salvarLancamento = async function () {
    if (window._salvandoLancamento) return;
    window._salvandoLancamento = true;
    if (!window.motoristaSelecionado) { window._salvandoLancamento = false; alert('Selecione um motorista primeiro!'); return; }

    const elData  = document.getElementById('dataLancamento');
    const dataStr = elData ? elData.value : null;
    if (!dataStr) { alert('Preencha a data do serviÃ§o.'); return; }

    const statusInput     = document.getElementById('statusServico').value;
    const tipoVeiculoInput = document.getElementById('tipoVeiculo').value;
    let servicosInput     = parseInt(document.getElementById('servicos').value) || 0;
    let valorExtraInput   = parseFloat(document.getElementById('valorExtra').value.replace(',', '.')) || 0;
    const isFeriadoInput  = document.getElementById('feriado')?.checked ?? false;
    const observacaoInput = document.getElementById('observacao')?.value.trim() ?? '';

    if (statusInput !== 'normal') { servicosInput = 0; valorExtraInput = 0; }

    const bancoDados = window.bancoDadosCloud;
    if (!bancoDados[dataStr]) bancoDados[dataStr] = {};
    const lancamentoExistente = bancoDados[dataStr][window.motoristaSelecionado];

    let servicosFinais    = servicosInput;
    let valorExtraFinal   = valorExtraInput;
    let isFeriadoFinal    = isFeriadoInput;
    let observacaoFinal   = observacaoInput;
    let tipoVeiculoFinal  = tipoVeiculoInput;
    let statusFinal       = statusInput;

    if (lancamentoExistente) {
        if (lancamentoExistente.status !== 'normal' && statusInput === 'normal') {
            servicosFinais  = servicosInput;
            valorExtraFinal = valorExtraInput;
        } else {
    servicosFinais  += (lancamentoExistente.servicos || 0);
    valorExtraFinal += (lancamentoExistente.valorExtra || 0);
    const pontosNovo = tipoVeiculoInput === 'poli_duplo' ? servicosInput * 0.5 : servicosInput;
    const pontosExistente = lancamentoExistente.tipoVeiculo === 'poli_duplo' ? (lancamentoExistente.servicos || 0) * 0.5 : (lancamentoExistente.servicos || 0);
    window._pontosFinaisMisto = pontosNovo + pontosExistente;
}

        isFeriadoFinal = isFeriadoInput || lancamentoExistente.isFeriado;

        if (lancamentoExistente.observacao && observacaoInput) {
            observacaoFinal = lancamentoExistente.observacao + ' | ' + observacaoInput;
        } else if (lancamentoExistente.observacao) {
            observacaoFinal = lancamentoExistente.observacao;
        }

        if (lancamentoExistente.tipoVeiculo && lancamentoExistente.tipoVeiculo !== tipoVeiculoInput && statusInput === 'normal') {
            tipoVeiculoFinal = 'misto';
            if (!observacaoFinal.includes('[MISTO]')) observacaoFinal = '[MISTO] ' + observacaoFinal;
        } else {
        }
    }

    const { valorBase, bateuMetaSemana } = calcularValorDia({
        motoristaNome: window.motoristaSelecionado,
        dataStr,
        servicos: tipoVeiculoFinal === 'misto' ? (window._pontosFinaisMisto || servicosFinais) : servicosFinais,
        servicosBrutos: servicosFinais,
        tipoVeiculo: tipoVeiculoFinal,
        isFeriado: isFeriadoFinal,
        status: statusFinal,
        bancoDados: window.bancoDadosCloud,
        formatarData: formatarDataParaBusca,
    });

    const valorFinal = valorBase + valorExtraFinal;

    // Upload de anexo
    const arquivoAnexo = document.getElementById('anexoObs')?.files?.[0];
    let dadosAnexo = null;

    if (arquivoAnexo) {
        const nomeSeguro = arquivoAnexo.name
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^\w.\-]+/g, '_');

        const motoristaSeguro = window.motoristaSelecionado
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^\w\-]+/g, '_');

        const caminhoAnexo = `${dataStr}/${motoristaSeguro}/${Date.now()}_${nomeSeguro}`;

        const { error: erroUpload } = await supabase.storage
            .from('lancamentos-anexos')
            .upload(caminhoAnexo, arquivoAnexo, { upsert: true });

        if (erroUpload) { alert('Erro ao anexar arquivo: ' + erroUpload.message); return; }

        const { data: urlData } = supabase.storage.from('lancamentos-anexos').getPublicUrl(caminhoAnexo);
        dadosAnexo = {
            nome: arquivoAnexo.name,
            url:  urlData.publicUrl,
            path: caminhoAnexo,
            tipo: arquivoAnexo.type || '',
        };
    }

    bancoDados[dataStr][window.motoristaSelecionado] = {
        anexoNome:         dadosAnexo?.nome  || lancamentoExistente?.anexoNome  || null,
        anexoUrl:          dadosAnexo?.url   || lancamentoExistente?.anexoUrl   || null,
        anexoPath:         dadosAnexo?.path  || lancamentoExistente?.anexoPath  || null,
        anexoTipo:         dadosAnexo?.tipo  || lancamentoExistente?.anexoTipo  || null,
        servicos:          servicosFinais,
        valor:             valorFinal,
        isFeriado:         isFeriadoFinal,
        ganhouBonusSemana: bateuMetaSemana,
        tipoVeiculo:       tipoVeiculoFinal,
        valorExtra:        valorExtraFinal,
        pontos:            window.calcularPontosMotorista(window.motoristaSelecionado, servicosFinais, tipoVeiculoFinal),
        observacao:        observacaoFinal,
        status:            statusFinal,
    };

    await window.syncToSupabase(dataStr, window.motoristaSelecionado);
    await window.carregarDadosDoSupabase();

    // Limpar formulÃ¡rio
    ['servicos', 'valorExtra', 'observacao'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const elFeriado = document.getElementById('feriado');
    if (elFeriado) elFeriado.checked = false;
    const elStatus = document.getElementById('statusServico');
    if (elStatus) elStatus.value = 'normal';
    const elAnexo = document.getElementById('anexoObs');
       if (elAnexo) elAnexo.value = '';
    const elNomeAnexo = document.getElementById('nomeAnexo');
    if (elNomeAnexo) elNomeAnexo.classList.add('hidden');
    window._salvandoLancamento = false;
};

// =============================================================
// HISTÃ“RICO E EXCLUSÃƒO
// =============================================================
window.carregarHistoricoMotorista = function () {
    if (!window.motoristaSelecionado) return;
    const tbody = document.querySelector('#tabelaHistorico tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const bancoDados = window.bancoDadosCloud;
    const elMes = document.getElementById('dataGlobal');
    const mesFiltroStr = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();

    let historico = [];
    for (const data in bancoDados) {
        if (dataEstaNoMes(data, mesFiltroStr) && bancoDados[data][window.motoristaSelecionado]) {
            historico.push({ data, dados: bancoDados[data][window.motoristaSelecionado] });
        }
    }
    historico.sort((a, b) => new Date(b.data) - new Date(a.data));

    if (historico.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-slate-400 font-medium py-8">Nenhum lanÃ§amento encontrado neste mÃªs.</td></tr>';
        return;
    }

    const statusMap = {
        falta:      'bg-red-500 text-white',
        folga:      'bg-slate-500 text-white',
        atestado:   'bg-yellow-400 text-slate-800',
        polioff:    'bg-orange-500 text-white',
        licenca:    'bg-purple-500 text-white',
        desligado:  'bg-red-800 text-white shadow-sm',
    };
    const statusLabel = {
        falta: 'Falta', folga: 'Folga', atestado: 'Atestado',
        polioff: 'Poli OFF', licenca: 'LicenÃ§a', desligado: 'Desligado',
    };

    historico.forEach(item => {
        const tr = document.createElement('tr');
        const dataObj = new Date(item.data + 'T00:00:00');

        let tagsDia = '';
        if (dataObj.getDay() === 0)    tagsDia += '<span class="badge-feriado">DOMINGO</span> ';
        if (item.dados.isFeriado)      tagsDia += '<span class="badge-feriado">FERIADO</span> ';
        if (item.dados.ganhouBonusSemana) tagsDia += '<span class="badge-meta">META SAB BATIDA</span>';
        if (!tagsDia) tagsDia = 'Normal';

        const tagStatus = statusMap[item.dados.status]
            ? `<span class="${statusMap[item.dados.status]} px-2 py-0.5 rounded text-[10px] font-black uppercase">${statusLabel[item.dados.status]}</span>`
            : '';

        const tagVeiculo = {
            cacamba:    'CAÃ‡AMBA',
            poli_duplo: 'POLI. DUPLO',
            misto:      'VEÃC. MISTO',
        }[item.dados.tipoVeiculo] || 'POLIGUINDASTE';

        const stringColuna2 = tagStatus
            ? tagStatus
            : `<span class="badge-veiculo">${tagVeiculo}</span><br><span class="inline-block mt-1">${tagsDia}</span>`;

        let qtdText = item.dados.tipoVeiculo === 'cacamba'
            ? `${item.dados.servicos} vg`
            : `${item.dados.servicos} cx`;
        if (item.dados.status && item.dados.status !== 'normal') qtdText = '-';

        const extraTxt   = item.dados.valorExtra > 0 ? `+ ${formatarMoeda(item.dados.valorExtra)}` : '-';
        const obsText    = item.dados.observacao || '-';
        const anexoHtml  = item.dados.anexoUrl
            ? `<a href="${item.dados.anexoUrl}" target="_blank" class="text-blue-600 font-bold underline">Ver anexo</a>`
            : '';
        const dataEscaped = item.data.replace(/'/g, "\\'");

        tr.innerHTML = `
            <td class="text-slate-800 font-bold">${formatarDataParaExibicao(item.data)}</td>
            <td>${stringColuna2}</td>
            <td class="text-center font-black">${qtdText}</td>
            <td class="text-center text-blue-600 font-bold">${extraTxt}</td>
            <td class="text-right text-emerald-600 font-black text-sm">${formatarMoeda(item.dados.valor)}</td>
            <td class="text-xs text-slate-500 max-w-[180px] truncate" title="${obsText}">
                ${obsText}${anexoHtml ? `<br>${anexoHtml}` : ''}
            </td>
            <td class="text-center">
                <button class="btn-delete" onclick="window.deletarLancamentoEspecifico('${dataEscaped}')">Excluir</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    lucide.createIcons();
};

window.deletarLancamentoEspecifico = async function (dataStr) {
    if (!window.motoristaSelecionado) return;

    const motivo = prompt(`Motivo para cancelar o lanÃ§amento de ${formatarDataParaExibicao(dataStr)}:`);
    if (motivo === null) return;

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
        .from('lancamentos')
        .update({
            cancelado_em:         new Date().toISOString(),
            cancelado_por:        user?.id    || null,
            cancelado_por_email:  user?.email || null,
            motivo_cancelamento:  motivo || 'Cancelado pelo sistema',
        })
        .eq('data', dataStr)
        .eq('motorista_nome', window.motoristaSelecionado);

    if (error) { alert('Erro ao cancelar: ' + error.message); return; }

    await window.carregarDadosDoSupabase();
};

// =============================================================
