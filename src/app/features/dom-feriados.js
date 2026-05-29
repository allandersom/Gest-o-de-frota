import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// PAINEL DOMINGOS E FERIADOS
// =============================================================
window.gerarPainelFeriados = function () {
    const domInicio = document.getElementById('dataDomInicio')?.value;
    const domFim    = document.getElementById('dataDomFim')?.value;
    const ferInicio = document.getElementById('dataFerInicio')?.value;
    const ferFim    = document.getElementById('dataFerFim')?.value;
    const bancoDados = window.bancoDadosCloud;
    let registrosDom = [], registrosFer = [];
    let fatTotalDom = 0, fatTotalFer = 0;

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
        const dataObj  = new Date(dataStr + 'T00:00:00');
        const isDomingo = dataObj.getDay() === 0;

        for (const [mot, dados] of Object.entries(dadosDia)) {
            if (!(dados.servicos > 0) && (!dados.status || dados.status === 'normal')) continue;
            const obj = {
                dataStr,
                nome:    mot,
                caixas:  dados.tipoVeiculo !== 'cacamba' ? dados.servicos : 0,
                viagens: dados.tipoVeiculo === 'cacamba' ? dados.servicos : 0,
                valor:   dados.valor,
                status:  dados.status,
            };
            if (isDomingo && !dados.isFeriado) {
                if (!domInicio || !domFim || dataEstaNoIntervalo(dataStr, domInicio, domFim)) {
                    registrosDom.push(obj);
                    fatTotalDom += dados.valor;
                }
            }
            if (dados.isFeriado) {
                if (!ferInicio || !ferFim || dataEstaNoIntervalo(dataStr, ferInicio, ferFim)) {
                    registrosFer.push(obj);
                    fatTotalFer += dados.valor;
                }
            }
        }
    }

    const _set = (id, txt) => { const el = document.getElementById(id); if (el) el.innerText = txt; };
    _set('totalFatDom',      formatarMoeda(fatTotalDom));
    _set('totalFatFer',      formatarMoeda(fatTotalFer));
    _set('totalGeralDomFer', formatarMoeda(fatTotalDom + fatTotalFer));

    function renderizarLista(listaRegistros, idElemento, msgVazia) {
        listaRegistros.sort((a, b) => new Date(b.dataStr) - new Date(a.dataStr) || b.valor - a.valor);
        const divLista = document.getElementById(idElemento);
        if (!divLista) return;
        divLista.innerHTML = '';

        if (listaRegistros.length === 0) {
            divLista.innerHTML = `<div class="text-center text-slate-400 py-8 font-medium">${msgVazia}</div>`;
            return;
        }

        listaRegistros.forEach(mot => {
            let textoQtd = '';
            if (mot.status && mot.status !== 'normal') {
                textoQtd = `<span class="bg-red-500 text-white px-2 py-0.5 rounded text-[10px] uppercase font-bold">${mot.status}</span>`;
            } else {
                textoQtd = formatarQuantidadeMista(mot.caixas, mot.viagens, window.motOutros.includes(mot.nome));
            }

            const linha = document.createElement('div');
            linha.className = 'diario-row';
            linha.innerHTML = `
                <div class="diario-top" style="margin:0;">
                    <span class="diario-nome" style="display:flex; align-items:center; gap:8px;">
                        <span class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-black">${formatarDataParaExibicao(mot.dataStr)}</span>
                        ${mot.nome} <span class="text-blue-500">(${textoQtd})</span>
                    </span>
                    <span class="diario-faturamento text-red-500">${formatarMoeda(mot.valor)}</span>
                </div>
            `;
            divLista.appendChild(linha);
        });
    }

    renderizarLista(registrosDom, 'listaDomingos', 'Nenhum serviÃ§o em domingos no perÃ­odo selecionado. ðŸ˜´');
    renderizarLista(registrosFer, 'listaFeriados', 'Nenhum serviÃ§o em feriados no perÃ­odo selecionado. ðŸ˜´');
};

// =============================================================

window.exportarPdfDomFeriados = function () {
    const bancoDados = window.bancoDadosCloud;
    const domInicio = document.getElementById('dataDomInicio')?.value;
    const domFim    = document.getElementById('dataDomFim')?.value;
    const ferInicio = document.getElementById('dataFerInicio')?.value;
    const ferFim    = document.getElementById('dataFerFim')?.value;

    let registrosDom = [], registrosFer = [];
    let fatTotalDom = 0, fatTotalFer = 0;

    for (const [dataStr, dadosDia] of Object.entries(bancoDados)) {
    const dataObj   = new Date(dataStr + 'T00:00:00');
    const isDomingo = dataObj.getDay() === 0;
    for (const [mot, dados] of Object.entries(dadosDia)) {
        const trabalhou = dados.servicos > 0;
        const temStatus = dados.status && dados.status !== 'normal';
        // Ignora dias sem nenhum dado relevante
        if (!trabalhou && !temStatus && !isDomingo && !dados.isFeriado) continue;

        const obj = {
            dataStr,
            nome:    mot,
            caixas:  dados.tipoVeiculo !== 'cacamba' ? dados.servicos : 0,
            viagens: dados.tipoVeiculo === 'cacamba' ? dados.servicos : 0,
            valor:   dados.valor || 0,
            valorExtra: dados.valorExtra || 0,
            trabalhou,
            status:  dados.status || 'normal',
        };
        if (isDomingo && !dados.isFeriado) {
            if (!domInicio || !domFim || dataEstaNoIntervalo(dataStr, domInicio, domFim)) {
                registrosDom.push(obj);
                fatTotalDom += obj.valor;
            }
        }
        if (dados.isFeriado) {
            if (!ferInicio || !ferFim || dataEstaNoIntervalo(dataStr, ferInicio, ferFim)) {
                registrosFer.push(obj);
                fatTotalFer += obj.valor;
            }
        }
    }
}

    const ordenar = (lista) => lista.sort((a, b) => a.nome.localeCompare(b.nome) || new Date(a.dataStr) - new Date(b.dataStr));
    ordenar(registrosDom);
    ordenar(registrosFer);

    const fmt     = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const fmtData = (s) => { const [y, m, d] = s.split('-'); return d + '/' + m + '/' + y; };

    function gerarTabela(lista, total) {
    if (lista.length === 0) return '<p style="color:#888;font-style:italic;">Nenhum registro no perÃ­odo.</p>';

    // Agrupa por motorista
    const porMot = {};
    lista.forEach(function(r) {
        if (!porMot[r.nome]) porMot[r.nome] = [];
        porMot[r.nome].push(r);
    });

    let html = '<table style="width:100%;border-collapse:collapse;font-size:13px;">';
    html += '<thead><tr style="background:#f1f5f9;">'
          + '<th style="text-align:left;padding:7px 10px;border:1px solid #ddd;">Motorista</th>'
          + '<th style="padding:7px 10px;border:1px solid #ddd;">Data</th>'
          + '<th style="padding:7px 10px;border:1px solid #ddd;">Qtd</th>'
          + '<th style="padding:7px 10px;border:1px solid #ddd;">Valor</th>'
          + '</tr></thead><tbody>';

    Object.entries(porMot).forEach(function([nome, registros]) {
        let subtotal = 0;
        registros.forEach(function(r, i) {
            subtotal += r.valor || 0;
            const isFirst = i === 0;
            const qtd = r.caixas > 0 ? (r.caixas + ' cx') : (r.viagens + ' vg');
            const obs = r.valorExtra > 0
                ? '<br><span style="font-size:11px;color:#7c3aed;font-weight:600;">Extra: ' + fmt(r.valorExtra) + '</span>'
                : '';
            html += '<tr style="background:' + (isFirst ? '#f8fafc' : '#fff') + ';">'
                  + '<td style="padding:6px 10px;border:1px solid #ddd;font-weight:' + (isFirst ? '700' : '400') + ';color:' + (isFirst ? '#1e293b' : '#475569') + ';">' + (isFirst ? nome : '') + '</td>'
                  + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + fmtData(r.dataStr) + '</td>'
                  + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + qtd + '</td>'
                  + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:right;color:#dc2626;font-weight:600;">' + fmt(r.valor) + obs + '</td>'
                  + '</tr>';
        });
        // Linha de subtotal por motorista
        html += '<tr style="background:#fef9c3;">'
              + '<td colspan="3" style="padding:5px 10px;border:1px solid #ddd;text-align:right;font-weight:700;color:#92400e;font-size:12px;">Subtotal ' + nome + ':</td>'
              + '<td style="padding:5px 10px;border:1px solid #ddd;text-align:right;font-weight:700;color:#92400e;">' + fmt(subtotal) + '</td>'
              + '</tr>';
    });

    html += '</tbody><tfoot><tr>'
          + '<td colspan="3" style="padding:8px 10px;border:1px solid #ddd;text-align:right;font-weight:700;">Total Geral:</td>'
          + '<td style="padding:8px 10px;border:1px solid #ddd;text-align:right;font-weight:700;color:#dc2626;">' + fmt(total) + '</td>'
          + '</tr></tfoot></table>';
    return html;
}

    const periodoDom = (domInicio && domFim) ? (fmtData(domInicio) + ' â€“ ' + fmtData(domFim)) : 'Todo o perÃ­odo';
    const periodoFer = (ferInicio && ferFim)  ? (fmtData(ferInicio) + ' â€“ ' + fmtData(ferFim)) : 'Todo o perÃ­odo';

    const conteudo = '<html><head><meta charset="UTF-8">'
        + '<style>body{font-family:Arial,sans-serif;padding:30px;color:#1e293b;}'
        + 'h1{font-size:20px;margin-bottom:4px;}'
        + 'h2{font-size:15px;margin:28px 0 10px;color:#1e293b;border-bottom:2px solid #e2e8f0;padding-bottom:6px;}'
        + '.sub{font-size:12px;color:#64748b;margin-bottom:20px;}</style>'
        + '</head><body>'
        + '<h1>Domingos &amp; Feriados â€” RelatÃ³rio RH</h1>'
        + '<div class="sub">Gerado em ' + new Date().toLocaleString('pt-BR') + '</div>'
        + '<h2>â˜€ï¸ Domingos <span style="font-size:12px;font-weight:400;color:#64748b;">(' + periodoDom + ')</span></h2>'
        + gerarTabela(registrosDom, fatTotalDom)
        + '<h2 style="margin-top:36px;">ðŸŽ‰ Feriados <span style="font-size:12px;font-weight:400;color:#64748b;">(' + periodoFer + ')</span></h2>'
        + gerarTabela(registrosFer, fatTotalFer)
        + '<div style="margin-top:24px;padding:12px 16px;background:#f1f5f9;border-radius:8px;text-align:right;font-size:15px;font-weight:700;">Total Geral: <span style="color:#dc2626;">' + fmt(fatTotalDom + fatTotalFer) + '</span></div>'
        + '</body></html>';

    const win = window.open('', '_blank');
    win.document.write(conteudo);
    win.document.close();
    win.print();
};
