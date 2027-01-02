# vclass

Monorepo for AI-powered Japanese language learning agents.

## Projects

| Project | Description | Interface | Status |
|---------|-------------|-----------|--------|
| [vclass](projects/vclass/) | Roleplay with animated 3D avatar | Web (Next.js) | Active |
| [vclass-console](projects/vclass-console/) | Roleplay via terminal | CLI (Python) | Active |

---

## vclass

Web app for practicing Japanese through immersive roleplay with an animated VRM avatar. The avatar speaks back via TTS, listens via mic, checks your grammar before sending, and exports Anki decks from your conversation.

### Features

- **3D Avatar** — animated VRM character with lip sync
- **Roleplay scenarios** — first meeting, haircut, job interview (JLPT N5)
- **Voice I/O** — ElevenLabs TTS + STT with language-aware transcription
- **Grammar check** — ignores accents, shows minor corrections in the chat and asks for review only when meaning is unclear
- **Explain** — detailed breakdown of any sentence (pre-fetched, no extra clicks)
- **Anki export** — exports conversation as `.apkg` deck with audio per card

### Requirements

- [OpenRouter](https://openrouter.ai) API key
- [ElevenLabs](https://elevenlabs.io) API key + Voice ID
- A VRM model (the default "Arisa" model is included — see below)
- Docker (recommended) or Node.js 20+

### Quickstart with Docker

```bash
git clone https://github.com/natanlimaodev-max/vclass.git
cd vclass

# 1. Configure environment
cp projects/vclass/.env.example projects/vclass/.env.local
# Edit .env.local with your API keys

# 2. (Optional) The default avatar is included. To use another model, place it at
#    projects/vclass/public/models/<ModelName>/_VRM/<ModelName>.vrm
#    and set NEXT_PUBLIC_VRM_URL=/models/<ModelName>/_VRM/<ModelName>.vrm

# 3. Run
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

### Quickstart without Docker

```bash
cd projects/vclass
npm install

cp .env.example .env.local
# Edit .env.local with your API keys

npm run dev
```

### Environment Variables

```env
OPENROUTER_API_KEY=sk-or-...        # openrouter.ai
ELEVENLABS_API_KEY=sk-...           # elevenlabs.io
ELEVENLABS_VOICE_ID=21m00Tcm4T...   # voice ID from ElevenLabs dashboard
OPENROUTER_MODEL=openai/gpt-4o-mini # any model on OpenRouter
APP_PASSWORD=                       # optional: password prompt for the whole app
RATE_LIMIT_PER_MINUTE=60            # optional: API requests per minute per IP (0 = off)
```

> **Before exposing the app to the internet, set `APP_PASSWORD`.** The API routes
> use your OpenRouter and ElevenLabs keys, so an open deployment lets anyone spend
> your credits.

### Registros da API no SigNoz

Para ativar o envio no servidor, defina `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` com
a URL completa do receptor OTLP/HTTP, por exemplo `http://signoz-ingester:4318/v1/logs`.
Sem essa variável, o envio fica desligado. O servidor envia o registro depois
de responder e descarta o evento se o coletor estiver indisponível.

Em **Logs**, filtre por `service.name = vclass`. Cada chamada da API registra
rota, duração em milissegundos e status HTTP. Falhas incluem `error.type` e,
quando disponível, `upstream.status_code`. Para investigar uma correção, filtre
por `http.route = /api/grammar` e confira `grammar.result`, idioma e nível.
`warning` indica um aviso sem interrupção e `rejected` indica um pedido de revisão.
`no_prompt` e `invalid_response`
indicam que a verificação não foi concluída. O registro não inclui frases,
explicações, áudio, cabeçalhos ou chaves de acesso.

No Docker, o servidor precisa resolver o endereço do coletor. Se o contêiner
do coletor for recriado e perder o vínculo com a rede do VClass, reconecte
o receptor à rede usando os nomes da instalação local.

```sh
docker network connect --alias signoz-ingester vclass_default signoz-ingester-1
```

### Deploying for free (Vercel Hobby)

The Hobby plan is free for personal, non-commercial use. Hosting costs nothing;
OpenRouter and ElevenLabs usage is billed by those services.

1. The default avatar ships with the repo, so there's nothing to host. (For a
   model you can't commit, upload it to e.g. Cloudflare R2 with public access and
   a CORS rule allowing `GET` from your domain, and use its URL in step 4.)
2. On [vercel.com/new](https://vercel.com/new), import this repository.
3. Set **Root Directory** to `projects/vclass` and keep *Include files outside
   the root directory in the Build Step* enabled (the API reads `shared/`).
4. Add the environment variables:
   `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `ELEVENLABS_API_KEY`,
   `ELEVENLABS_VOICE_ID`, **`APP_PASSWORD`** and, only for an external model,
   `NEXT_PUBLIC_VRM_URL`.
5. Deploy. Every push to `main` redeploys automatically.

Notes for serverless hosting:
- `APP_PASSWORD` is what protects your API keys. The in-memory rate limit is
  per function instance, so it's only a soft limit there.
- The Anki deck is built in the browser, so long conversations aren't limited by
  the host's request size.

### Development

```bash
cd projects/vclass
npm run lint && npm run typecheck && npm test && npm run build
```

See [ARCHITECTURE.md](projects/vclass/ARCHITECTURE.md) for how the app is put together.

### VRM Models

The default avatar, **Arisa** by Dai Yong Xiang, is included at
`projects/vclass/public/models/Arisa/_VRM/Arisa.vrm` under CC BY
(see [CREDITS.md](projects/vclass/public/models/Arisa/CREDITS.md)).

Other `.vrm` files stay gitignored. To use your own model, place it at
`projects/vclass/public/models/<Name>/_VRM/<Name>.vrm` and set
`NEXT_PUBLIC_VRM_URL` to its path. Free VRM models: [VRoid Hub](https://hub.vroid.com)

---

## vclass-console

Console agent for practicing Japanese through immersive roleplay scenarios. Speak or type; the AI speaks back via TTS.

### Requirements

- Python 3.11+
- [OpenRouter](https://openrouter.ai) API key
- [ElevenLabs](https://elevenlabs.io) API key + Voice ID
- Microphone (for voice input)
- `ffplay` (from ffmpeg) for audio playback

### Setup

```bash
cd projects/vclass-console
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env with your API keys

python main.py
```

---

## Monorepo Structure

```
vclass/
├── projects/
│   ├── vclass/     # Next.js web app
│   └── vclass-console/       # Python CLI
├── shared/
│   ├── contexts/           # Scenario .md files (shared by both projects)
│   └── prompts/            # LLM prompt templates
├── docker-compose.yml
└── README.md
```
