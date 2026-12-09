<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw convierte voz en directo, llamadas de Discord y flujos de agentes en pizarras OpenUI compartidas para visualizar y enseñar sin depender de un chat.</strong>
</p>

<p align="center">
  Para clases, llamadas con amigos en Discord, presentaciones en directo o cualquier sesión donde cambias el harness de entrada sobre el mismo lienzo.
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="docs/packs.md">Packs UI</a> · <a href="ROADMAP.md">Roadmap</a>
</p>

> **Estado: aplicación base funcional.** Hoy `outdraw` corre como una app Vue 3 + OpenUI Lang (`@openuidev/vue-lang`) + Express con tres packs UI combinables (`elastic`, `excali`, `genz`), resolución de imágenes reales de internet (`WebImage`), vistas `Centrado` y `Canvas`, captura de micrófono en navegador y streaming SSE con respaldo local sin configuración.

## Qué es outdraw

La mayoría de interfaces generativas viven dentro de un hilo de mensajes lineal. Cuando alguien explica un tema en clase o un grupo habla en una llamada, el chat esconde la estructura compartida. **outdraw** convierte esa superficie en un lienzo visual en vivo con OpenUI y dibujo, separando el **tablero** del **harness** que lo alimenta (micro del navegador, Discord Activity prevista + bot de voz o guion de presentación) y cinco ejes independientes.

## Cómo funciona

| Capa | Papel | Estado actual |
|---|---|---|
| **Pizarra visual** | Estética neutra monocroma con vista **Centrado** (escenas scroll-snap a pantalla completa) y **Canvas** (muro espacial con zoom) | Implementado en [src/App.vue](src/App.vue), [SceneCentered.vue](src/components/SceneCentered.vue), [SceneCanvas.vue](src/components/SceneCanvas.vue) |
| **Packs UI** | Catálogos OpenUI Lang combinables: **Elastic** (`elastic-ui` + Rough.js `ink`), **Excalidraw** (`@excalidraw/excalidraw` + Mermaid), **Gen-Z / Memes** (plantillas Imgflip, pegatinas, votaciones, termómetro) y `WebImage` | Implementado en [src/lib/openui/packs/](src/lib/openui/packs/index.js) ([docs/packs.md](docs/packs.md)) |
| **Imágenes web en vivo** | `WebImage` puntual (cuando el tema pide foto real): OpenUI Gateway -> Wikipedia -> Openverse -> Wikimedia Commons | Implementado en [server/imageSearch.js](server/imageSearch.js) y [server/memes.js](server/memes.js) |
| **Streaming LLM / SSE** | Emite OpenUI Lang en `/api/board/stream` (`LLM_API_KEY` o respaldo local) evolucionando la escena actual salvo cambio claro de tema | Implementado en [server/index.js](server/index.js), [promptBuilder.js](server/promptBuilder.js), [fallbackOpenUI.js](server/fallbackOpenUI.js) |
| **Harnesses de entrada** | Micro continuo vía Whisper local (`/api/transcribe` con VAD) + subtítulos en vivo + `SpeechRecognition` + presets + stub de Discord | Conectado en [src/lib/harnesses/](src/lib/harnesses/audioHarness.js); gate ML de disparo planificado en [docs/ml-architecture.md](docs/ml-architecture.md) |

## Ejes configurables

1. **Modo:** `Visualizador` (acompañamiento visual silencioso) o `Profe` (notas de guía y comprobación en vivo).
2. **Packs UI (combinables):** `Elastic`, `Excalidraw`, `Gen-Z / Memes`.
3. **Disposición:** `Centrado` (una escena por pantalla) o `Canvas` (columnas espaciales con paneo y zoom).
4. **Asiduidad y nivel:** frecuencia (`Baja`, `Media`, `Continua`) y profundidad (`Simple`, `Técnico`) pasadas al prompt y al generador.
5. **Harness:** `Micro / Clase`, `Discord` o `Presentación`.

## Arrancar en local

```bash
npm install
cp .env.example .env   # opcional: deja LLM_API_KEY vacío para usar el modo SSE local sin API
npm run dev
```

Arranca el servidor Express en `http://127.0.0.1:3001` y la web de Vite en `http://localhost:5173`.

## Verificar

```bash
npm test
npm run build
```

## Documentación

- [docs/packs.md](docs/packs.md): catálogo detallado de `elastic`, `excali`, `genz` y `WebImage`.
- [docs/ml-architecture.md](docs/ml-architecture.md): arquitectura ML en 3 capas (`Whisper` -> `Gate de turno y tema` -> `OpenUI LLM`), SOTA 2025–2026, RAG de memes y reparto local/Colab.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisiones tomadas y preguntas abiertas.
- [docs/prior-art.md](docs/prior-art.md): prototipos existentes, repositorios reutilizables y evaluación OSS (`Excalidraw`, `tldraw`, Discord Activities).
- [docs/research.md](docs/research.md): investigación previa sobre UI bocetada, legibilidad y lienzos compartidos tipo Blackboard.
- [ROADMAP.md](ROADMAP.md): hitos completados de la base y siguientes fases de audio en tiempo real y Discord.
