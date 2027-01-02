# Tarefa: expressões do boneco conforme a emoção da voz

Amostra em que o rosto da Arisa muda de acordo com a emoção da fala gerada no ElevenLabs.

## Etapas

- [x] **Conferir as expressões que o boneco já tem**
- [x] **Criar alegria, raiva, tristeza e surpresa no rosto**
- [x] **Ligar a emoção da voz à expressão do boneco**
- [x] **Montar a página de amostra para ver e ouvir** (endereço `/expressoes` do VClass)
- [x] **Testar no navegador e ajustar o visual**
- [x] **Levar as expressões para a conversa de verdade**
- [x] **Testar a conversa em inglês e japonês**
- [x] **Publicar no site em uso**

## Na conversa de verdade

- O modelo de texto escreve as marcas de emoção (`shared/prompts/emotion.txt`). Elas vão para a voz e o rosto, e não aparecem no chat, na explicação nem no Anki.
- Se a voz com emoção falhar, entra a voz antiga, e depois a do navegador. Nesses casos, o rosto fica com a primeira emoção da fala.
- Respostas reais em inglês e japonês vieram com as marcas. No Firefox, com uma resposta fixa em inglês e a voz real, o rosto passou por surpresa e raiva e voltou ao neutro. Falta alguém ouvir a voz.
- Para voltar à versão anterior do site, a imagem está guardada como `vclass-vclass:antes-emocoes-a4e9e951`.

## Resultado do teste

- As seis expressões foram fotografadas no Firefox e todas mudam o rosto.
- A fala "Tudo junto" passou por surpresa, alegria, tristeza e raiva na ordem certa e voltou ao neutro no fim. O teste rodou sem som: falta alguém ouvir a voz.
- No primeiro teste, a boca ficava travada aberta na alegria e na surpresa. Agora olhos e boca são controlados à parte, e a boca acompanha a fala.
- A amostra está no contêiner `vclass-expressoes`, em `http://127.0.0.1:3100/expressoes`, separada do site em uso.

## Como a emoção chega ao rosto

O ElevenLabs não devolve a emoção da fala: ela vai no texto, em marcas como `[happy]` e `[sad]`.
A mesma marca muda a voz e o rosto. O serviço devolve o tempo de cada letra, inclusive das marcas,
e por isso o rosto troca no instante em que a voz troca, até no meio da frase.

- Testado com uma frase curta: os modelos `eleven_v4` e `eleven_v3` aceitam as marcas e devolvem os tempos. A amostra usa o `eleven_v4`.

## O que foi conferido

O modelo (`projects/vclass/public/models/Arisa/_VRM/Arisa.vrm`, VRM 0.x) já traz as expressões prontas.
Não é preciso editar o arquivo, só acionar cada uma pelo código:

| Emoção | Nome no arquivo | Nome esperado no three-vrm |
| --- | --- | --- |
| Alegria | Joy | `happy` |
| Raiva | Angry | `angry` |
| Tristeza | Sorrow | `sad` |
| Tranquilidade | Fun | `relaxed` |
| Surpresa | Surprised (fora do padrão) | `Surprised` |

- Há também formas separadas de sobrancelha, olhos e boca, úteis se a expressão inteira brigar com a fala.
- Hoje o código só usa a boca (`aa`) e o piscar (`blink`), em `lib/AvatarController.ts`.
- As expressões inteiras também mexem nos olhos e na boca. É preciso conferir se piscar e falar ficam naturais com elas.
- Hoje a voz usa o `eleven_multilingual_v2`, e a resposta da conversa não traz emoção nenhuma.
- As bibliotecas não estão instaladas fora do Docker. O site em uso roda no contêiner `vclass`, na porta 3000.
