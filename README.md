# VoxFlow

Transcrição ao vivo da fala do usuário. O modo padrão usa a API de reconhecimento de voz disponível no navegador e não exige chave OpenAI. Opcionalmente, pode ativar OpenAI Realtime no próprio VoxFlow, com a chave guardada no backend. O histórico de texto fica no `localStorage` do navegador.

## Requisitos e instalação

- Node.js 20 ou mais recente.
- Para o paliativo do navegador: Chrome ou Edge atualizado, em `localhost` ou HTTPS, e permissão de microfone.
- OpenAI API key é opcional; só é necessária se marcar “Usar OpenAI Realtime”. A API pode gerar cobrança por uso.

Na raiz `C:\workspace\VoxFlow`:

```powershell
npm install
```

Copie `.env.example` para `.env`. Deixe `OPENAI_API_KEY` vazia para manter OpenAI desligada. Preencha a chave apenas se quiser habilitar o modo opcional.

## Iniciar

Na raiz do projeto:

```powershell
npm run dev
```

Abra `http://localhost:3000`. O modo navegador capta apenas o microfone. O reconhecimento de fala do navegador pode depender de um serviço online do próprio navegador e seu suporte varia; o VoxFlow não envia esse áudio para OpenAI nesse modo. O áudio de uma aba/tela compartilhada só pode ser transcrito no modo OpenAI Realtime. Ao compartilhar, selecione a origem e permita o áudio no seletor do navegador.

Para iniciar sem reinicialização automática, use `npm start`. Se `npm` ou `node` não forem reconhecidos, instale Node.js LTS e abra um novo PowerShell.

## Endpoints

- `GET /api/v1/status` — estado da API e configuração OpenAI.
- `POST /api/v1/realtime/session` — cria credencial efêmera OpenAI para o modo opcional.
- `POST /api/v1/transcriptions` — transcreve um arquivo enviado em `multipart/form-data`, campo `audio`; requer OpenAI.

## Testes

```powershell
npm test
```

O teste real de microfone depende das permissões do navegador. OpenAI Realtime requer chave válida e conectividade externa.
