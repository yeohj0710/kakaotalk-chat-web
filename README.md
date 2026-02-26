# kakaotalk-chat-web

Next.js web client for your local chatbot model server.

## 1) Configure env
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

- `MODEL_API_URL`: local/tunnel model API endpoint
- `MODEL_API_PASSWORD`: same value as `CHATBOT_PASSWORD` in model repo

## 2) Run web app
```bash
npm run dev
```
Open `http://localhost:3000`.

## 3) Required model-side server
From `kakaotalk-trained-ai-chatbot` repo:

```bash
python -m chatbot.sft_ops serve --host 127.0.0.1 --port 8000 --config_sft configs/sft.yaml --env_path .env
```

The web app calls:
- `POST /api/chat` (Next.js server route)
- which proxies to `MODEL_API_URL`

## 4) Optional cloud access
If you want internet access to your local model:

```bash
npm run tunnel:model
```

The script prints:
- `MODEL_API_URL=https://<random>.trycloudflare.com/v1/chat`

Use that value in Vercel environment variables.
