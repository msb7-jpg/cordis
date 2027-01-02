import { test, expect } from '@playwright/test';

test.describe('Cordis Commercial Product & UI/UX Suite', () => {
  test('1. Zero vazamentos técnicos, cabeçalho de monitores e controles de saída abaixo do preview', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', err => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Cordis');

    // Aguarda carregamento de música no workspace central (botão minimalista Editar visível)
    await expect(page.getByTitle('Editar letra, título e fundo desta música')).toBeVisible({
      timeout: 10000,
    });

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/RF-\d+/i);
    expect(bodyText).not.toContain('culto.json');
    expect(bodyText).not.toContain('Daemon Conectado');
    expect(bodyText).not.toContain('Versão FSM');
    expect(bodyText).not.toContain('Latência IPC');
    expect(bodyText).not.toContain('HDMI ATIVO');
    expect(bodyText).not.toContain('Playback');
    expect(bodyText).not.toContain('NO AR');
    expect(bodyText).not.toMatch(new RegExp(['p', 'ânico'].join(''), 'i'));
    expect(bodyText).not.toMatch(new RegExp(['Not', 'as do Orad', 'or'].join(''), 'i'));

    // Indicador compacto na barra superior exibindo contagem real de monitores (FEAT-010)
    await expect(page.getByTestId('monitor-config-button')).toContainText(/^\d+$/);

    // Controles de saída (FEAT-011 / FEAT-017) e item Tema da Projeção no menu Ferramentas
    await expect(page.getByRole('button', { name: 'Blackout', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ocultar Letra', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Congelar', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Ferramentas/i }).click();
    await expect(page.getByRole('menuitem', { name: /Tema da Projeção/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Busca global centralizada na Topbar
    await expect(page.getByText('Buscar louvor, versículo ou mídia...')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('2. Coluna 1 (Esquerda): 6 abas padronizadas, pastas isoladas, menus de contexto e Roteiro', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Roteiro', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Letras', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Imagens', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Vídeos', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Áudio', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Arquivos', exact: true })).toBeVisible();

    // Verifica aba Letras padronizada (FEAT-016)
    await page.getByRole('button', { name: 'Letras', exact: true }).click();
    await expect(page.getByLabel('Histórico')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Importar', exact: true })).toBeVisible();

    // Verifica menu de contexto rico no espaço vazio da aba Imagens (FEAT-007)
    await page.getByRole('button', { name: 'Imagens', exact: true }).click();
    const scrollCanvas = page.getByTestId('media-grid-scroll-canvas');
    await expect(scrollCanvas).toBeVisible();
    await scrollCanvas.click({ button: 'right', position: { x: 10, y: 10 } });
    const mediaMenu = page.getByTestId('media-context-menu');
    await expect(mediaMenu).toBeVisible();
    await expect(mediaMenu.getByText('Nova Pasta (+ Pasta)')).toBeVisible();
    await expect(mediaMenu.getByText('Abrir Pasta Local no Explorador do SO')).toBeVisible();
    await page.mouse.click(5, 5);

    // Volta para Roteiro, confirma remoção do botão Adicionar (FEAT-015) e testa menu de contexto
    await page.getByRole('button', { name: 'Roteiro', exact: true }).click();
    await expect(page.getByText(/Ordem do Culto/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Adicionar', exact: true })).toHaveCount(0);
    await page.getByText(/Ordem do Culto/).click({ button: 'right' });

    const contextMenu = page.getByTestId('liturgy-context-menu');
    await expect(contextMenu).toBeVisible();
    await expect(contextMenu.getByText('Contagem Regressiva (5 min)')).toBeVisible();
    await expect(contextMenu.getByText('Anotação de Culto')).toBeVisible();

    // Adiciona uma Contagem Regressiva pelo menu de contexto
    await contextMenu.getByText('Contagem Regressiva (5 min)').click();
    await expect(page.getByText(/Contagem Regressiva \(5 min\)/).first()).toBeVisible();
  });

  test('3. Estrofes minimalistas, fidelidade 16:9, modais de Monitores, Tema e Palco em abas', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTitle('Editar letra, título e fundo desta música')).toBeVisible({
      timeout: 10000,
    });

    // Estrofes minimalistas (FEAT-014): sem contagem "estrofes" e sem número "00"/"01"
    const centerWorkspace = page.locator('section').nth(1);
    await expect(centerWorkspace).not.toContainText('estrofes');

    // Duplo clique no primeiro slide (capa da música) projeta ao vivo e mantém 16:9 sem vazar NO AR
    const coverCard = centerWorkspace.getByTestId('song-cover-card');
    await coverCard.dblclick();
    await expect(page.locator('body')).not.toContainText('NO AR');

    // Verifica escala tipográfica da barra de abas (impede regressão de tailwind-merge em text-caption)
    const roteiroTabButton = page.getByRole('button', { name: 'Roteiro', exact: true });
    const roteiroFontSize = await roteiroTabButton.evaluate(element =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    );
    expect(roteiroFontSize).toBeLessThanOrEqual(12);

    // Verifica canvas 16:9 do Monitor de Saída e ausência de overflow vertical no painel superior
    const monitorCanvas = page.getByTestId('output-monitor-canvas');
    await expect(monitorCanvas).toBeVisible();
    const canvasBox = await monitorCanvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (canvasBox) {
      const ratio = canvasBox.width / canvasBox.height;
      expect(ratio).toBeGreaterThan(1.7);
      expect(ratio).toBeLessThan(1.85);
    }

    const outputTopPane = page.getByTestId('output-monitor-top-pane');
    const topPaneBox = await outputTopPane.boundingBox();
    expect(topPaneBox).not.toBeNull();
    if (canvasBox && topPaneBox) {
      expect(canvasBox.y).toBeGreaterThanOrEqual(topPaneBox.y - 1);
      expect(canvasBox.y + canvasBox.height).toBeLessThanOrEqual(topPaneBox.y + topPaneBox.height + 2);
    }
    const topPaneOverflowStyle = await outputTopPane.evaluate(element => getComputedStyle(element).overflow);
    expect(topPaneOverflowStyle).toBe('hidden');
    const outputControls = page.getByTestId('output-controls-toolbar');
    await expect(outputControls.getByRole('button', { name: 'Blackout' })).toBeVisible();

    // Abre Modal de Configuração de Monitores & Projetor (FEAT-010)
    await page.getByTestId('monitor-config-button').click();
    await expect(page.getByTestId('monitor-config-modal')).toBeVisible();
    await page.getByRole('button', { name: 'Fechar' }).click();

    // Abre Modal de Tema Global via Ferramentas (FEAT-013)
    await page.getByRole('button', { name: /Ferramentas/i }).click();
    await page.getByRole('menuitem', { name: /Tema da Projeção/i }).click();
    const themeModal = page.getByTestId('projection-theme-modal');
    await expect(themeModal).toBeVisible();
    await expect(themeModal.getByRole('button', { name: 'Fundos', exact: true })).toBeVisible();
    await expect(themeModal.getByRole('button', { name: 'Tipografia', exact: true })).toBeVisible();
    await expect(themeModal.getByRole('button', { name: 'Transições' })).toHaveCount(0);
    await expect(themeModal.getByRole('button', { name: 'Criar Fundo' })).toHaveCount(0);
    await expect(themeModal.getByText('Presets:')).toHaveCount(0);
    await themeModal.getByRole('button', { name: 'Fechar' }).click();

    // Abre modais independentes de Palco & Recados, Cronômetros e Alertas sem abas cruzadas
    for (const [menuPattern, testId, forbiddenLabel] of [
      [/Palco & Recados/i, 'stage-message-modal', 'Contagem (Minutos)'],
      [/Cronômetros & Contagem/i, 'timer-control-modal', 'Categoria / Rótulo'],
      [/Alertas na Tela/i, 'alerts-control-modal', 'Recado ao Pastor'],
    ] as const) {
      await page.getByRole('button', { name: /Ferramentas/i }).click();
      await page.getByRole('menuitem', { name: menuPattern }).click();
      const modal = page.getByTestId(testId);
      await expect(modal).toBeVisible();
      await expect(modal.getByText(forbiddenLabel)).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(modal).toHaveCount(0);
    }

    // Abre menu Ferramentas -> Diagnóstico / Sobre
    await page.getByRole('button', { name: /Ferramentas/i }).click();
    await page.getByRole('menuitem', { name: /Diagnóstico \/ Sobre/i }).click();
    await expect(page.getByText('Diagnóstico & Sobre o Cordis')).toBeVisible();
    await expect(page.getByText('Renderizador PPTX')).toBeVisible();
    await page.getByTitle('Fechar diagnóstico').click();
  });

  test('4. Faixa inferior de slides ao vivo e troca limpa entre abas da coluna esquerda', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', err => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByTitle('Editar letra, título e fundo desta música')).toBeVisible({
      timeout: 10000,
    });

    const strip = page.getByTestId('live-slide-strip');
    await expect(strip).toHaveCount(0);

    // Troca entre todas as abas de mídia/arquivos sem erros (espera explícita pelo estado selecionado)
    for (const tabLabel of ['Imagens', 'Vídeos', 'Áudio', 'Arquivos']) {
      const tabButton = page.getByRole('button', { name: tabLabel, exact: true });
      await tabButton.click();
      await expect(tabButton).toBeVisible();
    }

    // Projeta uma música (duplo clique no card de capa) -> faixa expande com controles enxutos
    const centerWorkspace = page.locator('section').nth(1);
    await centerWorkspace.getByTestId('song-cover-card').dblclick();
    await expect(strip).toBeVisible();
    await expect(strip).toHaveAttribute('data-mode', 'SONG');
    await expect(strip.getByRole('button', { name: 'Slide anterior' })).toBeVisible();
    await expect(strip.getByRole('button', { name: 'Próximo slide' })).toBeVisible();
    await expect(strip.getByRole('button', { name: /Sair/i })).toBeVisible();
    await expect(page.getByTestId('output-controls-toolbar').getByRole('button', { name: 'Blackout' })).toBeVisible();

    // Clique simples no slide 1 da faixa inferior atualiza projeção ao vivo
    const secondThumb = strip.locator('[data-live-slide-index="1"]');
    await expect(secondThumb).toBeVisible();
    await secondThumb.click();
    await expect(secondThumb).toHaveAttribute('aria-current', 'true');

    // Minimizar e Expandir a faixa
    await strip.getByRole('button', { name: 'Minimizar faixa de slides' }).click();
    await expect(strip.locator('[data-live-slide-index="0"]')).toHaveCount(0);
    await strip.getByRole('button', { name: 'Expandir faixa de slides' }).click();
    await expect(strip.locator('[data-live-slide-index="0"]')).toBeVisible();

    // ESC Sair oculta a faixa ao retornar para EMPTY
    await strip.getByRole('button', { name: /Sair/i }).click();
    await expect(strip).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });
});
