<p align="center">
  <img src="assets/logo.svg" alt="outdraw" width="104">
</p>

<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw convierte una conversación en una pizarra que se dibuja sola mientras la gente habla.</strong>
</p>

<p align="center">
  Para una clase, una llamada de Discord con amigos o una presentación en directo. Hecho para Burn the Chat.
</p>

<p align="center">
  <a href="docs/packs.md"><img src="https://img.shields.io/badge/Docs-Leer-1d1d1b?style=flat-square&logo=readthedocs&logoColor=white" alt="Documentación"></a>
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/Roadmap-Estado-1d1d1b?style=flat-square&logo=githubprojects&logoColor=white" alt="Roadmap"></a>
  <a href="https://www.burnthechat.com"><img src="https://img.shields.io/badge/Built%20for-Burn%20the%20Chat%20%C2%B7%20Track%203-ff4d1c?style=flat-square&logo=fireship&logoColor=ffc531&labelColor=140d0a" alt="Burn the Chat, track 3"></a>
</p>

<p align="center">
  <a href="#arrancar-en-local">Arrancar en local</a> ·
  <a href="https://outdraw-landing.vercel.app">Landing</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <img src="assets/readme/said.png" alt="Una frase hablada sobre un bot, con palabras rodeadas y subrayadas, y debajo un diagrama que une reads the error, decides y tries again" width="100%">
</p>

> **Estado: prototipo funcional.** La web, la generación de pizarras con un LLM real, los modelos ONNX locales y el micro del navegador funcionan hoy. El bot de Discord solo se ha probado contra una conexión de voz simulada y el notebook de entrenamiento del gate solo se ha ejecutado en su modo de prueba reducido.

## Qué es outdraw

Casi toda la interfaz generativa vive en un hilo de mensajes. Cuando alguien explica algo en clase, o un grupo lo discute en una llamada, el hilo entierra la estructura de lo que se está diciendo. outdraw cambia el hilo por una sola pizarra que dibuja lo que dices mientras lo dices.

En reposo la pantalla enseña la explicación y nada más. Los controles aparecen cuando te acercas a un borde.

<p align="center">
  <img src="assets/readme/rooms.png" alt="Ilustración de una llamada de Discord donde la pizarra enseña un ticket de quién debe qué" width="100%">
  <br><sub>Ilustración de la landing: la misma voz en una llamada de Discord.</sub>
</p>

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

Necesita Node 22.12 o superior.

```bash
npm install
npm run dev            # app en http://localhost:5173, API en 127.0.0.1:3001
npm run dev:landing    # landing en el puerto 5174
```

Sin clave de API ni los modelos opcionales, outdraw funciona igual con su generador local y sus reglas de texto. La voz, los modelos, los controles y las comprobaciones están en [docs/running.md](docs/running.md) (en inglés).

## Documentación

- [docs/running.md](docs/running.md): instalación, voz, modelos, controles y comprobaciones.
- [docs/packs.md](docs/packs.md): todos los componentes de los tres packs, el banco de memes y las imágenes web.
- [docs/genz-voice.md](docs/genz-voice.md): cómo escribe el pack Gen-Z en español e inglés, con fuentes.
- [docs/ml-architecture.md](docs/ml-architecture.md): el gate, sus modelos, su comportamiento medido y el entrenamiento.
- [docs/discord.md](docs/discord.md): configuración de la Activity y del bot de voz.
- [docs/visual-inspiration.md](docs/visual-inspiration.md): la investigación visual de la landing y el logo.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisiones y preguntas abiertas.
- [ROADMAP.md](ROADMAP.md): qué está hecho y qué viene después.
