# 01 — Clasificador de mails

Script de Node que le manda 5 mails de prueba a la API de Gemini y devuelve, para cada uno,
un JSON con `categoria` (`urgente` / `normal` / `spam`) y `razon`.

## Cómo correrlo

1. Copiá tu API key de Gemini en un archivo `.env`: `GEMINI_API_KEY=tu_key`
2. `npm install`
3. `node --env-file=.env index.mjs`
