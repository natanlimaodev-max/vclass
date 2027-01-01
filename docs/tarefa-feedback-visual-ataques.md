# Tarefa: feedback visual dos ataques (A Vila Murada)

O jogo fica no Mac, em `~/projetos-pessoais/A Vila Murada`. Este documento está no VClass só porque o pedido foi aberto aqui.

## Etapas

- [x] **Estudar o vídeo de referência**
- [x] **Comparar com o que o jogo já tem**
- [x] **Escolher entre o pacote grátis e efeito próprio**
- [x] **Faísca, clarão e pausa no acerto**
- [x] **Terceiro golpe mais forte**
- [x] **Testar só o golpe e gravar vídeo**

Concluída em `tarefa-feedback-visual-golpes.md`, com efeito próprio. O que segue é a análise de antes da execução.

## Referência

- Vídeo: https://www.instagram.com/p/DhmMP_ZiJ2s/ ("zelda hit vfx", 32,7 s, 30 quadros por segundo). Compara o acerto de Breath of the Wild com a versão da autoria do vídeo.
- O fim do vídeo anuncia o efeito de graça para Unity e Godot, em patreon.com/jonquildotdev.
- A página do Patreon mostrou a publicação "FREE Toon Zelda Hit VFX for Unity and Godot", com acerto normal, fraco e crítico. Licença, versão do Unity e compatibilidade com URP **não foram confirmadas**: a publicação não abriu sem login.

## O que o vídeo mostra

### Um acerto normal, quadro a quadro

Tempos lidos nos quadros do primeiro golpe; 1 quadro = 0,033 s.

| momento | o que aparece |
|---|---|
| 6 quadros antes | rastro branco, largo, acompanhando a ponta da espada |
| quadro do acerto | tudo de uma vez: estrela branca, clarão laranja, risco horizontal, pontos de luz; os dois personagens ficam tingidos de vermelho |
| 1 a 2 quadros depois | o risco horizontal some |
| 2 a 6 quadros depois | a imagem quase não muda, o que dá a sensação de pausa |
| 7 a 8 quadros depois | a estrela encolhe e se rasga em pedaços amarelos |
| 9 quadros depois | estrela e clarão já sumiram; sobram fagulhas caindo, por mais de 0,2 s |

O efeito forte dura cerca de 0,3 s. Ele nasce no tamanho quase cheio, sem crescer devagar, e é isso que dá a pancada.

### As nove camadas

| camada | papel | no normal | no crítico |
|---|---|---|---|
| Estrela | miolo branco com pontas amarelas, que se rasga | sim | sim |
| Coroa | contorno de espinhos que se abre | sim, discreta | não dá para distinguir |
| Brilho | luz laranja e vermelha que tinge tudo em volta | sim | maior |
| Fagulhas | riscos que voam e caem | sim | sim |
| Poeira | pontos de luz soltos | sim | sim |
| Anel | círculo que se expande | não visto | sim |
| Raios | feixes longos saindo do centro | não visto | sim |
| Risco de lente | linha horizontal azulada, muito curta | sim | sim |
| Clarão | bola branca que encolhe | não dá para separar da estrela | sim, cobre boa parte da tela |

### Combo e crítico

- No combo de 9 acertos, cada acerto cria outra estrela em um ponto diferente do corpo. Com todas acumuladas, quase não se vê o inimigo: não copiar essa quantidade.
- O contador cresce a cada acerto e volta ao tamanho normal.
- No crítico há preparo longo e limpo, depois um clarão enorme, anel, raios e o inimigo arremessado. O contraste com o preparo é o que dá força.

## O que o jogo já tem

| peça | situação no código |
|---|---|
| Rastro da espada | existe, em `EspadaDoHeroi` e `VisualDoRastro` |
| Inimigo pisca ao apanhar | existe no goblin, 0,12 s |
| Empurrão | existe |
| Instante do acerto | existe: `AnimacaoDoHeroi.Impacto` chama `EspadaDoHeroi.Acertar` |
| Brilho na câmera (bloom) | ligado, limiar 0,95 e intensidade 0,35 |
| Faísca e clarão no acerto | falta |
| Pausa no acerto | falta |
| Tremor de câmera | falta; o Cinemachine 3.1.7 já está instalado |
| Diferença entre golpe comum e final | falta: os três usam o mesmo dano e empurrão |
| Som | falta, segundo `Docs/polimento_v2.md` |

## Proposta

1. **Acerto comum (golpes 1 e 2):** estrela, brilho laranja, fagulhas e poeira, no ponto tocado pela espada. Pausa de 0,05 s. Sem tremor ou com um bem leve.
2. **Golpe final (o 3):** o mesmo, cerca de 1,5 vez maior, com anel e raios. Pausa de 0,09 s, tremor curto e empurrão maior.
3. **Golpe no vazio:** só o rastro. Nada de faísca nem pausa, para o acerto continuar especial.
4. **Ficar de fora por enquanto:** contador de acertos, texto "CRITICAL!" e clarão de tela cheia.

Os números são ponto de partida, a ajustar vendo o vídeo do jogo.

### Cuidados ao montar

- `Acertar` usa uma esfera na frente do herói e não devolve o ponto do toque. Calcular com `colisor.ClosestPoint` a partir da lâmina, e só criar o efeito quando `LevarDano` devolver verdadeiro.
- Um golpe pode acertar vários inimigos: uma faísca em cada, mas uma única pausa e um único tremor.
- `MenuPausa` também mexe no `Time.timeScale`: a pausa do acerto não pode desfazer a do menu.
- `AnimacaoDoHeroi.Update` sai logo no começo quando o tempo está em zero, e o clique dado ali se perde. Usar 0,05 em vez de 0, ou parar só os animadores.
- O pico de brilho é forte. Limitar o tamanho e o acúmulo, para não esconder o goblin nem piscar demais a tela.
- Há mudanças sem commit no jogo, inclusive na cena e em scripts de combate: conferir antes e testar em cena separada, em `Assets/Testes/`.
- Testar só o golpe, sem rodar morte, dano no herói e rolamento.

## Decisão pendente

Baixar o pacote grátis, que exige entrar no Patreon e conferir a licença, ou criar o efeito próprio no Unity. Recomendação: experimentar o pacote primeiro, porque é exatamente o efeito do vídeo; se não servir, criar o próprio com as camadas acima.
