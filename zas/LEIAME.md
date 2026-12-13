# Zás!

Jogo de cortar frutas com as mãos, pela webcam. Roda no navegador (Chrome ou Edge) de um PC ou notebook ligado à TV por HDMI.

## Como jogar em casa

1. Copie esta pasta inteira para o computador.
2. Abra o jogo:
   - **Windows:** dois cliques em `iniciar-windows.bat`.
   - **Mac/Linux:** rode `./iniciar.sh` no terminal.
   - Os dois precisam do [Python](https://www.python.org/downloads/) instalado (no Windows, marque "Add python.exe to PATH" na instalação). Quem tem Node.js também pode rodar `npx serve -l 8080 .` nesta pasta.
3. O navegador abre em `http://localhost:8080`. Clique em **Começar** e permita a câmera.
4. Na tela inicial, pare a mão sobre o botão **JOGAR** por 1 segundo.

Abrir o `index.html` direto com dois cliques não funciona: o navegador bloqueia a câmera e o rastreador fora de um servidor local.

## Dicas para a TV

- Webcam em cima ou embaixo da TV, apontada para o jogador. Fique de 1,5 a 2,5 m.
- Luz de frente para o jogador ajuda muito. Evite janela clara atrás.
- `F` liga a tela cheia, `P` pausa. Sem câmera, o jogo usa o mouse.
- Funciona sem internet: o rastreador de mãos (MediaPipe 1.2.3) e o modelo estão na pasta `vendor/`. Só a fonte vem da internet, e sem ela o jogo usa uma fonte do sistema.

## Regras (v1)

- Partida de 60 s. Fruta cortada: +10. Precisa ser um golpe rápido; passar a mão devagar não corta.
- Combo: 3 ou mais frutas no mesmo golpe (menos de 0,35 s entre cortes) dão +10 por fruta de bônus.
- Bomba: −30 pontos e zera o combo. A partida continua.
- O recorde fica salvo no navegador.

## Para desenvolver

- `src/core.js`: regras puras (sem tela), já com placar por jogador.
- `src/input.js`: mãos (MediaPipe) e mouse, entregando "lâminas" `{id, player, x, y, t}`.
- `src/render.js`: frutas desenhadas em código, rastros, suco, textos.
- `src/audio.js`: todos os sons são sintetizados (WebAudio).
- `src/main.js`: telas e laço do jogo.
- Testes: `node --test tests/core.test.mjs` (regras) e `node tests/browser.test.mjs` (Chrome com câmera falsa, precisa de Playwright).
- Parâmetros de URL: `?entrada=mouse` força o mouse, `?dur=20` muda a duração.

### Caminho para 2 jogadores

Em `main.js`, `PLAYERS = 2` e `assignPlayer: (p) => (p.x < 800 ? 0 : 1)`. O núcleo já separa placares e combos por jogador. Faltam o HUD com dois placares e a divisão das frutas por metade da tela.
