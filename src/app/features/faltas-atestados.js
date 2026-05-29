import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// â”€â”€â”€ RELATÃ“RIO DE FALTAS / ATESTADOS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

window.popularSelectFaltas = function () {
    const sel = document.getElementById('filtroFaltasMot');
    if (!sel) return;
    const atual = sel.value;
    sel.innerHTML = '<option value="todos">Todos os Motoristas</option>';
    (window.motoristas || []).forEach(m => {
        const opt = document.createElement('option');
        opt.value = m; opt.textContent = m;
        sel.appendChild(opt);
    });
    if (atual) sel.value = atual;
};

window.renderizarRelatorioFaltas = function () {
    const banco   = window.bancoDadosCloud || {};
    const motFilt = document.getElementById('filtroFaltasMot')?.value || 'todos';
    const inicio  = document.getElementById('filtroFaltasInicio')?.value || '';
    const fim     = document.getElementById('filtroFaltasFim')?.value || '';
    const cont    = document.getElementById('tabelaFaltasContainer');
    if (!cont) return;

    const fmtD = s => { const [y,m,d] = s.split('-'); return d+'/'+m+'/'+y; };
    const statusLabel = { falta:'Falta', atestado:'Atestado', folga:'Folga',
        polioff:'Poli OFF', licenca:'FÃ©rias', desligado:'Desligado' };
    const statusColor = { falta:'#dc2626', atestado:'#d97706', folga:'#64748b',
        polioff:'#ea580c', licenca:'#7c3aed', desligado:'#991b1b' };

    // Coleta registros com falta ou atestado (dias Ãºteis â€” seg a sÃ¡b)
    const registros = [];
    for (const [dataStr, dadosDia] of Object.entries(banco)) {
        const dataObj = new Date(dataStr + 'T00:00:00');
        const dow = dataObj.getDay();
        if (dow === 0) continue; // ignora domingos aqui
        if (inicio && dataStr < inicio) continue;
        if (fim    && dataStr > fim)    continue;
        for (const [mot, dados] of Object.entries(dadosDia)) {
            if (motFilt !== 'todos' && mot !== motFilt) continue;
            if (!dados.status || dados.status === 'normal') continue;
            registros.push({ dataStr, mot, dados });
        }
    }
    registros.sort((a, b) => a.mot.localeCompare(b.mot) || a.dataStr.localeCompare(b.dataStr));

    if (registros.length === 0) {
        cont.innerHTML = '<p style="color:#94a3b8;font-style:italic;">Nenhum registro de falta ou atestado no perÃ­odo.</p>';
        return;
    }

    let html = '<table style="width:100%;border-collapse:collapse;font-size:13px;">';
    html += '<thead><tr style="background:#f1f5f9;">'
        + '<th style="text-align:left;padding:8px 10px;border:1px solid #ddd;">Motorista</th>'
        + '<th style="padding:8px 10px;border:1px solid #ddd;">Data</th>'
        + '<th style="padding:8px 10px;border:1px solid #ddd;">Status</th>'
        + '<th style="padding:8px 10px;border:1px solid #ddd;">ObservaÃ§Ã£o</th>'
        + '<th style="padding:8px 10px;border:1px solid #ddd;">Anexo</th>'
        + '</tr></thead><tbody>';

    let nomePrev = '';
    registros.forEach(function(r) {
        const isNovo = r.mot !== nomePrev;
        if (isNovo) nomePrev = r.mot;
        const label = statusLabel[r.dados.status] || r.dados.status;
        const cor   = statusColor[r.dados.status] || '#475569';
        const obs   = r.dados.observacao || 'â€”';
        const anexo = r.dados.anexoUrl
            ? `<a href="${r.dados.anexoUrl}" target="_blank" style="color:#2563eb;font-weight:600;text-decoration:underline;">Ver anexo</a>`
            : '<span style="color:#94a3b8;font-style:italic;">NÃ£o anexado</span>';

        html += '<tr style="background:' + (isNovo ? '#f8fafc' : '#fff') + ';">'
            + '<td style="padding:6px 10px;border:1px solid #ddd;font-weight:' + (isNovo?'700':'400') + ';color:' + (isNovo?'#1e293b':'#475569') + ';">' + (isNovo ? r.mot : '') + '</td>'
            + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + fmtD(r.dataStr) + '</td>'
            + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;"><span style="background:' + cor + ';color:#fff;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:700;">' + label + '</span></td>'
            + '<td style="padding:6px 10px;border:1px solid #ddd;font-size:12px;color:#475569;max-width:200px;">' + obs + '</td>'
            + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + anexo + '</td>'
            + '</tr>';
    });
    html += '</tbody></table>';
    cont.innerHTML = html;
};

window.exportarPdfFaltasAtestados = function (tipo) {
    const banco   = window.bancoDadosCloud || {};
    const motFilt = document.getElementById('filtroFaltasMot')?.value || 'todos';
    const inicio  = document.getElementById('filtroFaltasInicio')?.value || '';
    const fim     = document.getElementById('filtroFaltasFim')?.value || '';

    const fmtD = s => { const [y,m,d] = s.split('-'); return d+'/'+m+'/'+y; };
    const fmt  = v => (v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
    const statusLabel = { falta:'Falta', atestado:'Atestado', folga:'Folga',
        polioff:'Poli OFF', licenca:'FÃ©rias', desligado:'Desligado' };
    const statusColor = { falta:'#dc2626', atestado:'#d97706', folga:'#64748b',
        polioff:'#ea580c', licenca:'#7c3aed', desligado:'#991b1b' };

    const tiposFiltro = tipo === 'todos' ? ['falta','atestado','folga','polioff','licenca','desligado']
        : tipo === 'falta'    ? ['falta']
        : ['atestado'];

    const registros = [];
    for (const [dataStr, dadosDia] of Object.entries(banco)) {
        const dataObj = new Date(dataStr + 'T00:00:00');
        if (dataObj.getDay() === 0) continue;
        if (inicio && dataStr < inicio) continue;
        if (fim    && dataStr > fim)    continue;
        for (const [mot, dados] of Object.entries(dadosDia)) {
            if (motFilt !== 'todos' && mot !== motFilt) continue;
            if (!dados.status || !tiposFiltro.includes(dados.status)) continue;
            registros.push({ dataStr, mot, dados });
        }
    }
    registros.sort((a, b) => a.mot.localeCompare(b.mot) || a.dataStr.localeCompare(b.dataStr));

    const titulos = { falta:'RelatÃ³rio de Faltas', atestado:'RelatÃ³rio de Atestados', todos:'RelatÃ³rio de Faltas e Atestados' };
    const periodoTxt = (inicio && fim) ? (fmtD(inicio) + ' a ' + fmtD(fim)) : 'Todo o perÃ­odo';
    const motTxt = motFilt === 'todos' ? 'Todos os motoristas' : motFilt;

    let linhas = '';
    if (registros.length === 0) {
        linhas = '<tr><td colspan="5" style="padding:16px;text-align:center;color:#94a3b8;font-style:italic;">Nenhum registro encontrado.</td></tr>';
    } else {
        let nomePrev = '';
        registros.forEach(function(r) {
            const isNovo = r.mot !== nomePrev;
            if (isNovo) nomePrev = r.mot;
            const label = statusLabel[r.dados.status] || r.dados.status;
            const cor   = statusColor[r.dados.status] || '#475569';
            const obs   = r.dados.observacao || 'â€”';
            const anexoTxt = r.dados.anexoUrl
                ? `<a href="${r.dados.anexoUrl}" style="color:#2563eb;">Ver anexo</a>`
                : '<span style="color:#94a3b8;font-style:italic;">NÃ£o anexado</span>';
            linhas += '<tr style="background:' + (isNovo ? '#f8fafc' : '#fff') + ';">'
                + '<td style="padding:6px 10px;border:1px solid #ddd;font-weight:' + (isNovo?'700':'400') + ';">' + (isNovo ? r.mot : '') + '</td>'
                + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + fmtD(r.dataStr) + '</td>'
                + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;"><span style="background:' + cor + ';color:#fff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">' + label + '</span></td>'
                + '<td style="padding:6px 10px;border:1px solid #ddd;font-size:12px;color:#475569;">' + obs + '</td>'
                + '<td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">' + anexoTxt + '</td>'
                + '</tr>';
        });
    }

    const conteudo = `<html><head><meta charset="UTF-8">
<style>
body{font-family:Arial,sans-serif;padding:30px;color:#1e293b;}
h1{font-size:20px;margin-bottom:4px;}
.sub{font-size:12px;color:#64748b;margin-bottom:20px;}
table{width:100%;border-collapse:collapse;font-size:13px;}
th{background:#f1f5f9;padding:8px 10px;border:1px solid #ddd;text-align:center;}
th:first-child{text-align:left;}
</style></head><body>
<h1>${titulos[tipo]}</h1>
<div class="sub">
    PerÃ­odo: ${periodoTxt} &nbsp;|&nbsp; Motorista: ${motTxt}<br>
    Gerado em ${new Date().toLocaleString('pt-BR')}
</div>
<table>
<thead><tr>
<th style="text-align:left;">Motorista</th>
<th>Data</th><th>Status</th><th>ObservaÃ§Ã£o</th><th>Anexo</th>
</tr></thead>
<tbody>${linhas}</tbody>
</table>
</body></html>`;

    const win = window.open('', '_blank');
    win.document.write(conteudo);
    win.document.close();
    win.print();
};
