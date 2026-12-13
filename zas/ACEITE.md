# Zás! — critérios de aceite (v1)

Cada item é verificável. Entre parênteses, o teste que cobre.

1. A partida dura 60 s e termina sozinha, indo para a tela de resultado. (core: "partida termina"; navegador: "fim da partida")
2. Frutas e bombas são lançadas de baixo, sobem em arco e caem pela gravidade; o que sai da tela some. (core: "lançamento e queda")
3. Uma lâmina (mão) que passa por uma fruta **rápido** corta a fruta e soma 10 pontos. (core: "corte rápido")
4. Movimento lento sobre a fruta **não** corta. (core: "movimento lento")
5. Uma mão que some e reaparece longe não gera corte por "teletransporte". (core: "sem teletransporte")
6. Combo: 3 ou mais frutas cortadas pela mesma mão com menos de 0,35 s entre cortes dão bônus de 10 × quantidade. (core: "combo")
7. Cortar bomba tira 30 pontos (sem ficar negativo) e zera o combo. (core: "bomba")
8. O núcleo suporta N jogadores com placares separados (preparado para 2 jogadores). (core: "dois jogadores")
9. Posição da mão vem espelhada (mão direita do jogador aparece à direita da tela). (core: "espelhamento")
10. No navegador: a página abre sem erros no console, o jogo começa, um corte com o mouse soma pontos e a partida mostra o resultado no fim. (navegador)
11. O MediaPipe carrega dos arquivos locais (sem CDN) e processa quadros da câmera sem erro. (navegador: "mediapipe")
12. Menus podem ser usados só com as mãos: segurar a mão sobre o botão por ~1 s aciona. (core: "botão por mão")
