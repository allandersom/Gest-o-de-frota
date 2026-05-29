// =============================================================
// MAIN APP MODULE
// =============================================================
// Carrega os modulos do app em uma ordem controlada. Os handlers
// globais window.* permanecem expostos porque o HTML atual ainda usa
// onclick inline em varios pontos.

import './init.js';
import './ui/navigation.js';
import './ui/modals.js';
import './features/lancamentos.js';
import './features/rankings.js';
import './features/dom-feriados.js';
import './features/projecao.js';
import './features/rotas.js';
import './features/auditoria.js';
import './features/backup-restore.js';
import './features/cadastro-motoristas.js';
import './features/faltas-atestados.js';
import './data/supabase-store.js';

window.carregarDadosDoSupabase();
