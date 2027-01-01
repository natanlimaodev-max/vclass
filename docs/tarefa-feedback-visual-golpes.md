# Tarefa: Feedback visual dos golpes no A Vila Murada

O pedido foi aberto pelo VClass, mas o trabalho é no jogo, no Mac.
Estudo completo, já com tudo junto: `Docs/conhecimento/feedback_visual_golpes.md`, na pasta do jogo.
Análise dos dois vídeos: `Docs/referencias/ref_feedback_golpes_01.md`, na mesma pasta.

Este documento é o que vale. A segunda análise, em `docs/tarefa-feedback-visual-ataques.md`, já foi juntada ao estudo.

## Etapas

- [x] **Estudar o que existe e propor os efeitos**
- [x] **Analisar os dois vídeos do Instagram**
- [x] **Juntar os vídeos com a análise independente**
- [x] **Clarão no inimigo e pausa no acerto**
- [x] **Lascas no ponto do acerto**
- [ ] **Arco da espada em meia-lua**
- [ ] **Estrela e anel no golpe 3 e na morte**
- [ ] **Reação do inimigo, câmera e pedaços do alvo**
- [ ] **Testar só os golpes, em cena separada**

## O que ficou da junção

- Vídeo do boneco de treino: base de todo golpe (meia-lua, silhueta branca, pausa e lascas).
- Vídeo do Zelda: só no golpe 3 e na morte (estrela, anel e raios), porque em todo acerto ele esconde o inimigo.
- Análise própria: o piscar do goblin não funciona com o material pintado, e a câmera da vila está sem pós-processamento, então o efeito precisa de forma desenhada.

## Onde parou

O Natan pediu para criar o nosso próprio efeito, com os vídeos de base. Os arquivos mudam direto no jogo, no Mac, sem commit lá, porque já havia muita coisa sem commit na pasta.

### Clarão e pausa: feito em 01/01/2027

- `EspadaDoHeroi.Acertar` avisa quem foi atingido, o ponto do toque, a direção, o número do golpe e se matou. `EfeitosDoGolpe` ouve e cuida de tudo; é ali que ficam as durações.
- `Clarao` pinta o inimigo inteiro de creme, pela propriedade `_Clarao` do `PintadoTextura`.
- A pausa para só o herói (`AnimacaoDoHeroi.Pausar`) e o alvo (`Congelar`), sem mexer no `Time.timeScale`.
- Medido no Play: clarão de 0,08 s e 0,12 s; pausa de 0,05 s, 0,08 s no golpe 3 e 0,12 s na morte; herói não escorrega na pausa; rolar interrompe a pausa; o tempo parado no meio da pausa não a estraga.
- Ensaio: `testa_golpe_efeitos.cs`, em `~/projetos-pessoais/estudo-animacoes/heroi`, no Mac.

### Lascas: feito em 01/01/2027

- `DesenhosDoGolpe` guarda os desenhos do ponto do acerto; `GolpeDesenhado.shader`, em `Assets/Arte/VFX/Resources`, desenha a forma com miolo creme e borda dourada, sem textura e sem brilho de pós-processamento.
- 7 lascas no golpe comum, 12 no golpe 3 e na morte, 3 para cada alvo além do primeiro; duram cerca de 0,18 s e seguem o caminho da espada, sempre de frente para a câmera.
- Golpe no vazio não solta nada. Conferido em fotos do jogo.
- Ensaio de fotos: `folha_efeitos.cs`, na mesma pasta do outro.
