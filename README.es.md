<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw convierte voz en directo, llamadas de Discord y flujos de agentes en pizarras OpenUI compartidas para visualizar y enseñar sin depender de un chat.</strong>
</p>

<p align="center">
  Para clases, llamadas con amigos en Discord, presentaciones en directo o cualquier sesión donde cambias el harness de entrada sobre el mismo lienzo.
</p>

<p align="center">
  <a href="README.md">English</a>
</p>

> **Estado: prototipos e investigación.** Este repositorio reúne hoy los prototipos HTML ya creados, la evaluación técnica previa y las decisiones abiertas. Todavía no hay aplicación unificada construida aquí.

## Qué es outdraw

La mayoría de interfaces generativas viven dentro de un hilo de mensajes lineal. Cuando alguien explica un tema en clase o un grupo habla en una llamada, el chat esconde la estructura compartida. **outdraw** plantea una superficie espacial viva con OpenUI y dibujo, separando el **lienzo visual** del **harness** que lo alimenta (micrófono, llamada de Discord o bus de agentes) y de las opciones activas (prompt, modelo y componentes).

## Cómo funciona

| Capa | Papel | Estado actual |
|---|---|---|
| **Pizarra visual** | Lienzo espacial + diagramas, tarjetas, gráficos y esquemas OpenUI en vivo | Prototipado en `prototypes/` (`Clase viva` y `Hablas y se genera`) |
| **Harness de entrada** | Fuente intercambiable que alimenta la sesión (micro de clase, Discord Activity + bot de voz opcional, relé WebSocket) | Evaluado en [docs/prior-art.md](docs/prior-art.md); sin conectar aún |
| **Ejes configurables** | **Modo** (`visualizador` vs. `profe`), **pack de UI** (`elastic`, `excali`, `genz`), **disposición** (bloques `centrado` estilo rutas de Kolmi vs. `canvas` espacial) y **asiduidad / nivel** | Definido en [docs/DECISIONS.md](docs/DECISIONS.md); sin conectar aún |

## Qué hay hoy en el repo

- **Incluye** [prototypes/clase-viva.html](prototypes/clase-viva.html), un prototipo HTML funcional (*Clase viva*) con Web Speech API (`SpeechRecognition`) y reproducción simulada, seguimiento del guion y tiempos, generación de diapositivas en directo, chivatos para el orador y vista móvil del alumno.
- **Incluye** [prototypes/hablas-y-se-genera.html](prototypes/hablas-y-se-genera.html), una maqueta visual de voz en directo transformada en gráficos de barras, líneas temporales y tarjetas.
- **Documenta** el análisis `search-first` de piezas reutilizables (`@openuidev/channels`, `excalidraw/excalidraw`, `discord/embedded-app-sdk`) y trabajo previo en [docs/prior-art.md](docs/prior-art.md).
- **Reúne** la investigación previa sobre UI generativa bocetada (`Rough.js`, `Excalidraw`, legibilidad de diagramas) y lienzos colaborativos humano-agente en [docs/research.md](docs/research.md).

## Probar los prototipos en local

```bash
python3 -m http.server 8080
```

Abre después `http://localhost:8080/prototypes/clase-viva.html` o `http://localhost:8080/prototypes/hablas-y-se-genera.html`.

## Documentación

- [docs/prior-art.md](docs/prior-art.md): prototipos existentes, repositorios reutilizables y veredictos OSS (`Excalidraw`, `tldraw`, Discord Activities).
- [docs/research.md](docs/research.md): investigación destilada sobre UI bocetada en tiempo real, legibilidad y lienzos compartidos tipo Blackboard.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisiones tomadas y preguntas abiertas.
- [ROADMAP.md](ROADMAP.md): siguientes pasos para cerrar alcance y empezar la implementación.
