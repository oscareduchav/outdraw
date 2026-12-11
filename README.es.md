<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw convierte voz en directo, llamadas de Discord y flujos de agentes en pizarras OpenUI compartidas para visualizar y enseñar sin depender de un chat.</strong>
</p>

<p align="center">
  Para clases, llamadas con amigos en Discord, presentaciones en directo o cualquier sesión donde cambias el harness de entrada sobre el mismo lienzo.
</p>

<p align="center">
  <a href="#arrancar-en-local">Arrancar en local</a> · <a href="README.md">English</a> · <a href="docs/packs.md">Packs UI</a> · <a href="ROADMAP.md">Roadmap</a>
</p>

> **Estado: prototipo funcional.** La web, la generación de pizarras con un LLM real, los modelos ONNX locales y el micro del navegador funcionan hoy. El bot de Discord solo se ha probado contra una conexión de voz simulada y el notebook de entrenamiento del gate solo se ha ejecutado en su modo de prueba reducido.

## Qué es outdraw

Casi toda la interfaz generativa vive en un hilo de mensajes. Cuando alguien explica algo en clase, o un grupo lo discute en una llamada, el hilo entierra la estructura de lo que se está diciendo. outdraw cambia el hilo por una sola pizarra que dibuja lo que dices mientras lo dices.

En reposo la pantalla enseña la explicación y nada más. Los controles aparecen cuando te acercas a un borde.

## Cómo funciona

| Paso | Qué ocurre | Código |
|---|---|---|
| **Escuchar** | El micro del navegador (troceado y enviado a un Whisper local) o un bot de Discord que oye a cada persona por separado | [audioHarness.js](src/lib/harnesses/audioHarness.js), [discordVoice.js](server/discordVoice.js) |
| **Decidir** | Un gate local contesta `WAIT`, `EVOLVE` o `NEW_SCENE`, para que una pausa para respirar no se convierta en una diapositiva nueva | [server/gate/](server/gate/policy.js), [docs/ml-architecture.md](docs/ml-architecture.md) |
| **Dibujar** | Un LLM compatible con OpenAI emite OpenUI Lang. Sin clave de API, un generador local produce pizarras reales | [promptBuilder.js](server/promptBuilder.js), [fallbackOpenUI.js](server/fallbackOpenUI.js) |
| **Enseñar** | Una pizarra legible desde el fondo del aula, con una escena centrada cada vez o como muro espacial | [App.vue](src/App.vue) |

## Qué puedes hacer hoy

- **Hablar y ver cómo se construye la pizarra.** El gate une frases a medias, ignora las muletillas en español e inglés y abre una escena nueva cuando cambias de tema.
- **No perder la pizarra mientras cambia.** La escena se actualiza bloque a bloque según llega la respuesta. Las frases se procesan de una en una y, si el modelo falla o manda algo que no se puede dibujar, se queda la última pizarra buena y sale un aviso corto.
- **Elegir cómo dibuja.** Combina **Elastic** (diagramas, gráficas, pasos), **Excalidraw** (bocetos editables) y **Gen-Z** (memes, tickets, tier lists, icebergs, bingo, chats y más).
- **Soltar un meme que encaje.** 19 plantillas locales de arte en dominio público, fotos CC0 y dibujos propios, con cajas de texto ancladas y votos a favor, meh y en contra.
- **Dar clase con un susurro al oído.** En modo `Profe`, avisos privados y cortos proponen una pregunta de control o una pausa, espaciados según la `Asiduidad`.
- **Seguir una llamada en el navegador.** Una persona puede capturar el audio de la pestaña y su micro, y compartir la pizarra en pantalla. La captura depende del navegador y aún no se ha probado con una llamada real ([configuración](docs/discord.md)).
- **Usarlo en Discord.** Los participantes comparten una pizarra alimentada por un bot de voz ([configuración y pruebas](docs/discord.md)).
- **Entrenar tu propio gate.** Exporta las decisiones de la app, corrígelas y ajusta un modelo con el [notebook de Colab](ml/train_gate_colab.ipynb).

## Arrancar en local

Necesita Node 22.12 o posterior.

```bash
npm install
npm run models:download   # opcional, unos 220 MB: cambio de tema, memes y fin de turno
cp .env.example .env      # opcional: sin LLM_API_KEY se usa el generador local
npm run dev
```

Abre `http://localhost:5173`. La API escucha en `127.0.0.1:3001`.

Para la voz, outdraw usa un servidor Whisper en `WHISPER_URL` (no incluido en este repo) que responde a `GET /health` y a `POST /transcribe?lang=es` con `{"text": "..."}`. Si no lo hay, el micro usa el `SpeechRecognition` del navegador.
El modo de llamada en el navegador necesita Whisper y un navegador que permita compartir el audio de la pestaña elegida.

Sin los modelos descargados todo sigue funcionando: el gate usa sus reglas de texto y los memes se eligen por palabras clave.

## Controles

| Haz esto | Para |
|---|---|
| Llevar el ratón al borde superior | Cambiar modo, packs, vista, asiduidad, nivel, harness, micro y tema |
| Llevar el ratón al borde inferior | Escribir una frase, forzar escena nueva, abrir notas, limpiar |
| `H` | Fijar u ocultar los controles |
| `/` | Escribir |
| `M` / `N` / `T` / `D` | Micro / escena nueva / notas y transcripción / frase de ejemplo |
| `↑` `↓` | Escena anterior o siguiente |

En pantallas táctiles, toca un borde.

## Verificar

```bash
npm test             # tests unitarios y de integración; los de modelos se saltan si no están descargados
npm run build
npm run gate:eval    # cada decisión del gate sobre las transcripciones de prueba, reglas contra modelos
```

## Documentación

- [docs/packs.md](docs/packs.md): todos los componentes de los tres packs, el banco de memes y las imágenes web.
- [docs/genz-voice.md](docs/genz-voice.md): cómo escribe el pack Gen-Z en español e inglés, con fuentes.
- [docs/ml-architecture.md](docs/ml-architecture.md): el gate, sus modelos, el comportamiento medido y el entrenamiento.
- [docs/discord.md](docs/discord.md): configuración de la Activity y del bot de voz.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisiones y preguntas abiertas.
- [docs/prior-art.md](docs/prior-art.md) y [docs/research.md](docs/research.md): investigación previa.
- [ROADMAP.md](ROADMAP.md): lo hecho y lo siguiente.
