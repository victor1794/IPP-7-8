# Практическая работа 7 — библиотека GraphQL

Node.js, Express, `graphql` и `graphql-http`. SDL находится в `schema.graphql`, сервер и обработчики — в `server.js`, браузерный клиент — в `public/`, исходные книги — в `data/books.json`, проверки — в `tests/`.

В Windows PowerShell из папки проекта:

```powershell
npm.cmd install
npm.cmd start
```

Откройте `http://localhost:4000/`. Здесь можно добавлять, изменять и удалять книги. Страница `http://localhost:4000/playground.html` позволяет вручную выполнить GraphQL-запрос и увидеть JSON. Endpoint — `http://localhost:4000/graphql`.

Пример запроса:

```graphql
query { books { id name genre author { name } } }
```

В отдельном окне PowerShell запустите `npm.cmd test`. Тесты поднимают собственный сервер на порту 4107 и используют временную копию JSON; рабочие данные не меняются. Ручные изменения клиента сохраняются в `data/books.json`. Сервер останавливается `Ctrl+C`.
