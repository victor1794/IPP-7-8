# Практическая работа 8 — список покупок gRPC

Node.js, Protocol Buffers, `@grpc/grpc-js`, `@grpc/proto-loader` и Express. Контракт — `shopping.proto`, сервер — `server.js`, gRPC-клиент — `grpc-client.js`, браузерный мост — `client.js`, интерфейс — `public/`, исходные данные — `data/products.json`, проверки — `tests/`.

В Windows PowerShell из папки проекта:

```powershell
npm.cmd install
npm.cmd run server
```

Во втором окне той же папки:

```powershell
npm.cmd run client
```

Откройте `http://localhost:3000/`. Добавление, изменение, удаление и отметка «Куплено» вызывают Express-мост, который отправляет RPC настоящему gRPC-серверу на `127.0.0.1:50051`. Изменения сохраняются в `data/products.json`.

В третьем окне выполните `npm.cmd test`. Тесты поднимают отдельный gRPC-сервер на порту 51051 и работают с временной копией JSON. Рабочие данные при тестировании не изменяются. Оба процесса останавливаются `Ctrl+C` в соответствующих окнах.
