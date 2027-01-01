# Tarefa: Feedback visual dos golpes no A Vila Murada

O pedido foi aberto pelo VClass, mas o trabalho é no jogo, no Mac.
Estudo completo, já com tudo junto: `Docs/conhecimento/feedback_visual_golpes.md`, na pasta do jogo.
Análise dos dois vídeos: `Docs/referencias/ref_feedback_golpes_01.md`, na mesma pasta.

Este documento é o que vale. A segunda análise, em `docs/tarefa-feedback-visual-ataques.md`, já foi juntada ao estudo.

## Etapas

- [x] **Estudar o que existe e propor os efeitos**
- [x] **Analisar os dois vídeos do Instagram**
- [x] **Juntar os vídeos com a análise independente**
- [x] **Conferir cada efeito isolado nos dois vídeos e no jogo**
- [x] **Documentar as camadas, o ritmo e os ajustes para a vila**
- [x] **Verificar o estudo ilustrado no navegador**
- [x] **Clarão no inimigo e pausa no acerto**
- [x] **Lascas no ponto do acerto**
- [x] **Arco da espada em meia-lua**
- [x] **Estrela e anel no golpe 3 e na morte**
- [x] **Reação do inimigo, câmera e pedaços do alvo**
- [x] **Testar só os golpes em cena separada e revisar o vídeo**
- [x] **Comparar a transparência e a espessura dos rastros nos vídeos**
- [x] **Ajustar o rastro no jogo e conferir os cortes**
- [x] **Publicar o estudo ilustrado com o antes e o depois**
- [x] **Comparar a grossura do nosso rastro com a da referência**
- [x] **Engrossar o rastro sem perder a transparência**
- [x] **Estudar o pacote grátis do vídeo do Zelda**

## O que ficou da junção

- Vídeo do boneco de treino: base de todo golpe (meia-lua, silhueta branca, pausa e lascas).
- Vídeo do Zelda: só no golpe 3 e na morte (estrela, anel e raios), porque em todo acerto ele esconde o inimigo.
- Análise própria: o piscar do goblin não funciona com o material pintado, e a câmera da vila está sem pós-processamento, então o efeito precisa de forma desenhada.

## Execução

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

### Arco em meia-lua: feito em 01/01/2027

- `ArcoDaEspada`, em `Assets/Scripts/Combat`, monta a malha pelo caminho real da lâmina, com o mesmo shader das lascas. Substitui o rastro fino; durações, larguras e inclinação ficam nele.
- Cada trecho dura 0,15 s, e 0,22 s no golpe 3, que também é mais largo e passa 15% da ponta. Aparece também no golpe no vazio e para junto com a pausa do acerto.
- Vista de perfil, pela câmera do jogo, a lua virava um risco; por isso ela se inclina para a câmera (`inclinacao`). Com 0,75 o golpe 3 cobria o inimigo; ficou 0,5.
- Conferido em fotos, de lado e pela câmera do jogo, parado com acerto e correndo no vazio. As medidas da pausa e do clarão continuam iguais.
- O `VisualDoRastro` ainda está no jogador, na cena, mas não faz mais nada. Não foi tirado porque a cena tem mudanças de outra pessoa ou tarefa ainda não salvas.
- Ensaio de fotos: `folha_arco.cs`, na mesma pasta dos outros.

### Estrela e anel concluídos em 01/01/2027

- No golpe 3, o primeiro alvo recebe uma estrela de 0,9 m e um anel por 0,2 s. Cada morte, em qualquer golpe, ganha uma estrela de 1,5 m, um anel e dez raios por 0,3 s. O efeito da morte substitui o do golpe 3.
- `EfeitosDoGolpe` define os tamanhos e as durações. `DesenhosDoGolpe` anima cada forma com um emissor reutilizável. O shader `GolpeDesenhado` desenha as oito pontas, o anel e os raios em creme e dourado.
- Com a simulação automática do Unity, a primeira emissão após 6 s sem uso desapareceu no quadro seguinte. O ensaio comparativo confirmou que `AlwaysSimulate` mantém os raios visíveis. O ajuste vale para os quatro emissores.
- No Play, o ensaio `folha_efeitos.cs` registrou as fotos de lado e pela câmera do jogo. O golpe 3 sem morte teve estrela e anel. As mortes nos golpes 1 e 3 tiveram também os raios. Os golpes comuns, inclusive contra dois alvos, mostraram só lascas no ponto do acerto. No vazio apareceu só o arco. O console ficou sem erros.

### Reação do inimigo, câmera e pedaços do alvo concluídos em 01/01/2027

- Durante a pausa, `PausaDoAlvo` faz só o corpo do inimigo vivo tremer. O goblin e o slime voltaram à posição local inicial sem deslocar a raiz na pausa. Com o alvo parado, o recuo medido foi de 0,98 m no golpe comum e 1,48 m no golpe 3. As mortes mantêm a queda do goblin e o achatamento do slime.
- `EfeitosDoGolpe` envia um único impulso ao Cinemachine por golpe. O balanço dura 0,15 s no golpe 3 e 0,2 s na morte. O golpe comum não gera impulso. O ajuste `balancoDaCamera` em zero também eliminou o impulso na morte. O ouvinte entra na câmera virtual durante o jogo, sem editar a cena.
- O goblin solta lascas de madeira e o slime solta gotas roxas. São 4 no golpe 3 e 8 na morte por alvo. Os pedaços caem e somem em 0,42 a 0,56 s. Os dois emissores reutilizam o shader dos desenhos.
- O ensaio `estudo-animacoes/heroi/testa_reacao_golpe.cs` mediu seis casos no Play com acertos diretos e alvos temporários. As fotos confirmaram as duas formas. Duas mortes simultâneas soltaram 8 pedaços de cada tipo com um só impulso. O console ficou sem erros nem avisos e o Play foi desligado.

### Teste dos golpes e revisão do vídeo em 01/01/2027

Os seis casos passaram no Play de `Assets/Testes/Teste_Golpes.unity`, no Mac. O ensaio iniciou cada corte separadamente e deixou o evento da animação disparar o acerto. O goblin e o slime ficaram sem ataque nem perseguição. A gravação usou uma câmera lateral para mostrar a mão e o recuo.

| Trecho do vídeo | Resultado |
| --- | --- |
| 0 a 2,4 s | No ar, a meia-lua acompanhou a lâmina sem pausa, partículas de impacto ou impulso na câmera. |
| 2,4 a 4,8 s | O acerto comum clareou o goblin, soltou 7 lascas e o empurrou 0,98 m. |
| 4,8 a 7,2 s | O terceiro golpe soltou 12 lascas, estrela, anel e 4 pedaços de madeira. O recuo chegou a 1,48 m. |
| 7,2 a 9,6 s | Na morte do slime, o anel com raios abriu sobre o clarão. Saíram 8 gotas roxas e o corpo achatou. |
| 9,6 a 12 s | Os dois alvos perderam 25 de vida no mesmo quadro. Houve uma estrela, um anel, 15 lascas, 4 pedaços de madeira e 4 gotas. |
| 12 a 15,4 s | O menu abriu durante o impacto do segundo golpe. Por 60 quadros, o relógio, a ponta da espada e a raiz do alvo ficaram parados. Ao continuar, o golpe terminou e o goblin recuou 0,98 m. |

O vídeo está em `~/Vídeos/vila-murada-golpes.mp4` no notebook. São 924 quadros de jogo a 60 fps, sem saltos, seguidos de quatro repetições a um quarto da velocidade, até 28,2 s. A revisão local com a skill watch mostrou o cabo na mão direita durante o preparo e o corte. A ponta ficou pelo menos 27 cm acima do chão. No terceiro golpe, a estrela cobre o goblin por um instante. Na repetição, aos 20,48 s, já se veem o corpo recuando e a madeira se separando.

O ensaio mediu o impulso no canal 32 do Cinemachine para separar o impacto da oscilação normal da câmera. Os dez raios são desenhados pelo shader em uma única partícula. O console ficou limpo durante os testes. Ao sair do Play, o Unity voltou à vila com as alterações anteriores ainda sem salvar e exibiu quatro avisos sobre as malhas de colisão das pedras.

### Análise ilustrada dos dois vídeos em 01/01/2027

- `docs/efeitos-dos-golpes/index.html` mostra os 13 efeitos do combo e as 9 camadas do crítico, quadro a quadro, com um comparador entre a referência e a vila. Cópia em `~/Documentos/efeitos-dos-golpes`, no notebook.
- `docs/rastro-espada/index.html` mostra o antes e o depois do rastro, que já foi refeito no jogo: fino, azul e translúcido. Cópia em `~/Documentos/estudo-rastro-espada`.
- As duas páginas têm ligação uma para a outra e foram testadas no WebKit, sem abrir janela, em tela de computador e de celular.
- Os outros ajustes são sugestões e não foram aplicados. O primeiro é reduzir a estrela do golpe 3 de 0,90 m para 0,60 m e abrir o anel depois dela.

### O rastro ficou fino demais: comparação em 01/01/2027

O Natan achou o rastro novo fino demais perto do da Solunar. Comparação a olho dos quadros `corte-2` e `corte-3` com `depois`, mais a leitura do código. Nada foi mudado no jogo.

| Ponto | Referência | Nosso |
| --- | --- | --- |
| Largura | faixa larga, da borda de fora até perto dos pés do herói | malha de 29% da lâmina, e 36% no golpe 3 |
| O que se vê | a faixa inteira tem cor | quase só o fio claro; o resto da faixa some no chão |
| Cor | violeta forte por fora, azul diluído por dentro | azul acinzentado, parecido com o chão e a grama |
| Textura | riscos irregulares ao longo da curva | degradê liso |
| Câmera | vê o arco de cima, aberto | vê o arco quase de lado, o que o achata |

O corte foi exagerado porque a largura e a opacidade caíram juntas. O problema do rastro antigo era ser opaco, não ser largo.

Ponto de partida para o ajuste, ainda não testado:

- `ArcoDaEspada`: `larguraComum` de 0,29 para 0,45 e `larguraFinal` de 0,36 para 0,55.
- `GolpeDesenhado`, forma 6: faixa com mais peso que o fio, violeta mais forte na borda de fora e riscos suaves. Manter a transparência e a cauda que some.
- Conferir também pela câmera do jogo, onde o arco aparece mais fino.

### Rastro largo e transparente: feito em 02/01/2027

- `ArcoDaEspada`: largura de 0,29 para 0,56 da lâmina, e de 0,36 para 0,66 no golpe 3; opacidade de 0,54 para 0,62; inclinação de 0,5 para 0,85, porque a câmera do jogo via os golpes 2 e 3 de perfil.
- `GolpeDesenhado`, forma 6: azul diluído por dentro, violeta forte por fora, riscos ao longo da curva e fio claro mais discreto.
- A primeira tentativa, com 0,45 e 0,55, ainda ficava fina na câmera do jogo.
- Testado no Play, com o combo no vazio, acertos, mortes do goblin e do slime na cena de teste (733 quadros) e o combo no goblin na vila de verdade (409 quadros). Nenhum salto nem erro no console, e a cena da vila não foi alterada.
- Vídeo de antes e agora: `~/Vídeos/vila-murada-rastro-largo.html`, no notebook. Ensaio, montagem e os arquivos de antes: `estudo-animacoes/heroi/rastro-largo`, no Mac.
- Falta só o Natan ver e dizer se gostou.

### Pacote grátis do vídeo do Zelda: estudado em 01/01/2027

O Natan baixou os dois arquivos, que estão em Downloads, no Mac: `Jonquil-Toon-Hits-URP-v1.0-RC4.unitypackage` e `Jonquil-Toon-Hits-Godot-v1.0-RC3.zip`. Foram lidos por dentro, sem importar no jogo nem rodar.

**Licença:** nenhum dos dois traz arquivo ou texto de licença, e o Natan não achou nada na página. Serve para estudar; antes de publicar o jogo com esses arquivos, convém perguntar ao autor.

**O que vem no de Unity:** quatro efeitos prontos (normal, fraco, crítico e ponto fraco), oito materiais, um shader, uma imagem com todas as formas e uma cena de demonstração. Não tem scripts.

| Exigência do pacote | A Vila Murada |
| --- | --- |
| Unity 6.3 ou mais novo | 6000.4.5f1, serve |
| URP e cor linear | URP 17.4.0 e linear, serve |
| Textura de profundidade e HDR | ligadas no `PC_RPAsset`; no `Mobile_RPAsset` falta a profundidade |
| Pós-processamento com Bloom | desligado na câmera da `VilaMurada_v2` e da `Teste_Golpes`; sem ele o efeito perde o brilho |

**Como o efeito é feito** (tempos e tamanhos lidos na versão Godot, que o autor diz ter a mesma aparência):

- Normal: 25 pontas soltas, em três grupos, formam a estrela. Ela dura 0,13 s, com clarão de 0,17 s, 64 grãos, 12 faíscas rápidas e 24 que caem em até 0,97 s.
- Fraco: o mesmo desenho, com um quarto do tamanho e menos peças.
- Crítico: soma tela branca de 0,13 s, dois anéis de 0,20 s que abrem rápido e freiam, e 12 raios de 0,15 a 0,23 s.
- Ponto fraco: igual ao crítico, mais curto.

**O que aproveitar no nosso:** pontas irregulares e sorteadas em vez de estrela simétrica, anel com falhas de pincelada e faíscas que caem depois que a estrela some.

**Cuidados:** os tamanhos são grandes para a vila (só a coroa da estrela normal tem 4,3 m), cada efeito acende uma luz e o crítico clareia boa parte da tela.

**Próximo passo sugerido, ainda não feito:** importar o pacote numa cena separada, em `Assets/Testes/`, e comparar com a nossa estrela, com e sem Bloom.
