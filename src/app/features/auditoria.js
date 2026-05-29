import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// AUDITORIA
// =============================================================
window.carregarAuditoriaLancamentos = async function () {
    const tbody = document.querySelector('#tabelaAuditoria tbody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-slate-400 font-medium py-8">Carregando auditoria...</td></tr>';

    const { data, error } = await supabase
        .from('lancamentos_historico')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(100);

    if (error) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-red-500 font-bold py-8">Erro ao carregar auditoria: ${error.message}</td></tr>`;
        return;
    }

    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-slate-400 font-medium py-8">Nenhum histÃ³rico encontrado.</td></tr>';
        return;
    }

    const acaoLabel = {
        criar:                  'Criou',
        editar:                 'Editou',
        excluir:                'Excluiu',
        excluir_mes_motorista:  'Apagou mÃªs',
        excluir_tudo:           'Apagou tudo',
        importar_ia:            'Importou IA',
    };

    function formatarDataHora(valor) {
        if (!valor) return '-';
        return new Date(valor).toLocaleString('pt-BR');
    }

    function resumoMudanca(item) {
        const antes  = item.dados_antes  || {};
        const depois = item.dados_depois || {};

        if (item.acao === 'criar') {
            return `Qtd: ${depois.quantidade_servicos ?? '-'} | Valor: ${formatarMoeda(Number(depois.valor_faturamento || 0))}`;
        }
        if (item.acao === 'editar') {
            const partes = [];
            if (antes.quantidade_servicos !== depois.quantidade_servicos)
                partes.push(`Qtd: ${antes.quantidade_servicos ?? '-'} â†’ ${depois.quantidade_servicos ?? '-'}`);
            if (Number(antes.valor_faturamento || 0) !== Number(depois.valor_faturamento || 0))
                partes.push(`Valor: ${formatarMoeda(Number(antes.valor_faturamento || 0))} â†’ ${formatarMoeda(Number(depois.valor_faturamento || 0))}`);
            if ((antes.status_servico || '') !== (depois.status_servico || ''))
                partes.push(`Status: ${antes.status_servico || '-'} â†’ ${depois.status_servico || '-'}`);
            return partes.length ? partes.join(' | ') : 'Alterou dados do lanÃ§amento';
        }
        if (item.acao === 'excluir') {
            return `Excluiu qtd ${antes.quantidade_servicos ?? '-'} no valor ${formatarMoeda(Number(antes.valor_faturamento || 0))}`;
        }
        return item.observacao || '-';
    }

    tbody.innerHTML = '';
    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="text-slate-700 font-bold">${formatarDataHora(item.criado_em)}</td>
            <td class="font-black">${acaoLabel[item.acao] || item.acao}</td>
            <td class="text-xs text-slate-600">${item.usuario_email || '-'}</td>
            <td class="font-bold">${item.motorista_nome || '-'}</td>
            <td>${item.data_servico ? formatarDataParaExibicao(item.data_servico) : '-'}</td>
            <td class="text-xs text-slate-500">${resumoMudanca(item)}</td>
        `;
        tbody.appendChild(tr);
    });

    lucide.createIcons();
};

// =============================================================
