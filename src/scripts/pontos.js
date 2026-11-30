/* Consulta de pontos INOVACAR — chama o Apps Script Web App (ou os dados de teste). */

(() => {
  'use strict';

  const root = document.querySelector('[data-pontos]');
  if (!root) return;

  const $ = (sel) => root.querySelector(sel);
  const api = (root.dataset.api || '').trim();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mockDb = {};
  let premios = [];
  try { mockDb = JSON.parse(root.dataset.mock || '{}'); } catch { mockDb = {}; }
  try { premios = JSON.parse(root.dataset.premios || '[]'); } catch { premios = []; }

  const card = $('[data-pontos-card]');
  const form = $('[data-pontos-form]');
  const field = $('[data-pontos-field]');
  const input = $('[data-pontos-codigo]');
  const btn = $('[data-pontos-submit]');
  const erro = $('[data-pontos-erro]');
  const result = $('[data-pontos-result]');
  const extra = $('[data-pontos-extra]');
  const fill = $('[data-pontos-fill]');
  const detail = $('[data-pontos-detail]');
  const stops = [...root.querySelectorAll('[data-pontos-stop]')];
  const prizes = [...root.querySelectorAll('[data-pontos-prize]')];
  const scroller = $('[data-pontos-scroll]');

  let saldo = null; // null = ainda não consultou
  const tipoLabel = { gasto: 'Serviço na oficina', indicacao: 'Indicação de um amigo', resgate: 'Troca', ajuste: 'Ajuste' };

  const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const formatData = (iso) => {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
  };

  /* ---------- Barra de recompensas ---------- */

  // Paragens à mesma distância: o prémio i fica em (i+1)/n. O enchimento interpola dentro do troço.
  function fracaoBarra(s) {
    const n = premios.length;
    let antes = 0;
    for (let i = 0; i < n; i++) {
      const custo = premios[i].pontos;
      if (s < custo) return (i + (s - antes) / (custo - antes)) / n;
      antes = custo;
    }
    return 1;
  }

  function mostrarDetalhe(i, animar = true) {
    const p = premios[i];
    if (!p) return;
    stops.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    prizes.forEach((b, j) => b.classList.toggle('is-picked', j === i));
    // No telemóvel a barra desliza: centra a paragem escolhida.
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      const r = stops[i].getBoundingClientRect();
      const sr = scroller.getBoundingClientRect();
      const left = scroller.scrollLeft + (r.left + r.width / 2) - sr.left - scroller.clientWidth / 2;
      scroller.scrollTo({ left: Math.max(0, left), behavior: reduce || !animar ? 'auto' : 'smooth' });
    }
    const ok = saldo !== null && saldo >= p.pontos;
    $('[data-pontos-detail-name]').textContent = p.nome;
    let estado = `${p.pontos} pts`;
    if (saldo !== null) estado = ok ? 'Já pode trocar' : `Faltam ${p.pontos - saldo} pts`;
    $('[data-pontos-detail-state]').textContent = estado;
    detail.classList.toggle('is-ok', ok);
    if (animar && !reduce) {
      detail.classList.remove('swap');
      void detail.offsetWidth;
      detail.classList.add('swap');
    }
  }

  // Cartões de prémios: estado de cada um quando há saldo.
  function pintarPremios(s) {
    root.classList.toggle('has-saldo', s !== null);
    prizes.forEach((b, i) => {
      const p = premios[i];
      if (!p) return;
      const ok = s !== null && s >= p.pontos;
      b.classList.toggle('is-ok', ok);
      const st = b.querySelector('[data-pontos-prize-state]');
      if (st) st.textContent = s === null ? '' : ok ? 'Disponível' : `Faltam ${p.pontos - s} pts`;
    });
  }

  // Tocar num prémio escolhe-o na barra e sobe até ao cartão.
  prizes.forEach((b, i) =>
    b.addEventListener('click', () => {
      mostrarDetalhe(i);
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }),
  );

  function pintarBarra(s) {
    const f = fracaoBarra(s);
    // As paragens acendem à medida que o enchimento lá chega (1 s no total).
    stops.forEach((b, i) => {
      const pos = (i + 1) / premios.length;
      b.style.setProperty('--delay', reduce ? '0ms' : `${Math.round(Math.min(pos / Math.max(f, 0.01), 1) * 900)}ms`);
      b.classList.toggle('is-ok', s >= premios[i].pontos);
    });
    fill.style.setProperty('--fill', String(f));
    $('[data-pontos-track]').setAttribute('aria-label', `${s} pontos`);
  }

  stops.forEach((b, i) => b.addEventListener('click', () => mostrarDetalhe(i)));

  /* ---------- Pedir o código de cliente ---------- */

  // O código: 8 letras e algarismos sem os que se confundem (sem I, L, O, 0, 1), escrito ABCD-2345.
  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const limparCodigo = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const formatar = () => {
    const c = limparCodigo(input.value);
    input.value = c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
  };

  input?.addEventListener('input', () => {
    formatar();
    if (!erro.hidden) mostrarErro('');
  });

  function mostrarErro(msg) {
    erro.textContent = msg;
    erro.hidden = !msg;
    field.classList.toggle('is-invalid', Boolean(msg));
    input.toggleAttribute('aria-invalid', Boolean(msg));
    if (msg && !reduce) {
      field.classList.remove('shake');
      void field.offsetWidth;
      field.classList.add('shake');
    }
  }

  // Contador: sobe até ao saldo e desacelera no fim.
  function contar(el, alvo) {
    if (reduce || alvo <= 0) { el.textContent = String(alvo); return; }
    const dur = Math.min(1000, 450 + alvo);
    const t0 = performance.now();
    const passo = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = String(Math.round(alvo * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  /* ---------- Resultado ---------- */

  function mostrarResultado(data) {
    saldo = Math.max(0, Number(data.saldo) || 0);
    if (data.premios && data.premios.length) {
      // A folha manda prémios: se a lista mudou, recarrega a página com os novos não é preciso;
      // só actualizamos nomes/custos das paragens existentes quando o número coincide.
      const novos = [...data.premios].map((p) => ({ ...p, pontos: Number(p.pontos) || 0 })).sort((a, b) => a.pontos - b.pontos);
      if (novos.length === premios.length) {
        premios = novos;
        stops.forEach((b, i) => {
          b.querySelector('.pts-dot-pts').textContent = String(premios[i].pontos);
          b.setAttribute('aria-label', `${premios[i].nome}, ${premios[i].pontos} pontos`);
        });
      }
    }

    $('[data-pontos-hello]').textContent = `Olá, ${data.nome || 'cliente'}`;

    const movs = data.movimentos || [];
    $('[data-pontos-history]').hidden = movs.length === 0;
    $('[data-pontos-history]').open = false;
    $('[data-pontos-movimentos]').innerHTML = movs
      .map((m) => {
        const pts = Number(m.pontos) || 0;
        const nota = m.nota ? ` · ${escapeHtml(m.nota)}` : '';
        return `<li class="pts-move">
          <span class="pts-move-what">${escapeHtml(tipoLabel[m.tipo] || m.tipo || '')}</span>
          <span class="pts-move-when t-num">${formatData(m.data)}${nota}</span>
          <span class="pts-move-pts t-num ${pts < 0 ? 'is-neg' : 'is-pos'}">${pts > 0 ? '+' : ''}${pts}</span>
        </li>`;
      })
      .join('');

    const entrar = () => {
      form.hidden = true;
      form.classList.remove('is-leaving');
      result.hidden = false;
      extra.hidden = false;
      result.classList.add('is-entering');
      extra.classList.add('is-entering');
      card.dataset.state = 'result';
      contar($('[data-pontos-saldo]'), saldo);
      requestAnimationFrame(() => pintarBarra(saldo));
      pintarPremios(saldo);
      const proximo = premios.findIndex((p) => p.pontos > saldo);
      mostrarDetalhe(proximo === -1 ? premios.length - 1 : proximo, false);
      $('[data-pontos-hello]').focus({ preventScroll: true });
    };
    if (reduce) { entrar(); return; }
    form.classList.add('is-leaving');
    setTimeout(entrar, 160);
  }

  function voltar() {
    saldo = null;
    result.hidden = true;
    extra.hidden = true;
    result.classList.remove('is-entering');
    extra.classList.remove('is-entering');
    form.hidden = false;
    card.dataset.state = 'ask';
    pintarBarra(0);
    pintarPremios(null);
    stops.forEach((b) => b.classList.remove('is-ok'));
    mostrarDetalhe(0, false);
    input.value = '';
    input.focus();
  }

  async function consultar(codigo) {
    if (!api) { mostrarErro('A consulta ainda não está disponível. Ligue para a oficina.'); return; }
    btn.disabled = true;
    btn.classList.add('is-loading');
    try {
      let data;
      if (api === 'mock') {
        await new Promise((r) => setTimeout(r, 400));
        data = mockDb[codigo] || { ok: false, erro: 'nao_encontrado' };
      } else {
        const res = await fetch(api, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ codigo }),
        });
        data = await res.json();
      }
      if (!data || data.ok === false) {
        if (data && data.erro === 'nao_encontrado') mostrarErro('Não encontrámos este código. Confirme-o ou peça-o na oficina.');
        else if (data && data.erro === 'codigo_invalido') mostrarErro('O código tem 8 letras e algarismos, como ABCD-2345.');
        else if (data && data.erro === 'muitas_tentativas') mostrarErro('Muitas tentativas seguidas. Espere um minuto e tente de novo.');
        else mostrarErro('Não foi possível consultar agora. Tente daqui a pouco.');
        return;
      }
      mostrarResultado(data);
    } catch {
      mostrarErro('Sem ligação ao serviço de pontos. Verifique a internet e tente de novo.');
    } finally {
      btn.disabled = false;
      btn.classList.remove('is-loading');
    }
  }

  const pedir = (c) => {
    if (c.length !== 8 || [...c].some((x) => !LETRAS.includes(x))) {
      mostrarErro('O código tem 8 letras e algarismos, como ABCD-2345.');
      input.focus();
      return;
    }
    mostrarErro('');
    consultar(c);
  };

  form?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    pedir(limparCodigo(input.value));
  });

  // O link da oficina traz o código (/pontos/?c=ABCD2345): abre logo o saldo e tira-o da barra de endereço.
  const doLink = limparCodigo(new URLSearchParams(location.search).get('c'));
  if (doLink && input) {
    history.replaceState(null, '', location.pathname + location.hash);
    input.value = doLink;
    formatar();
    pedir(doLink);
  }

  $('[data-pontos-reset]')?.addEventListener('click', voltar);
})();
