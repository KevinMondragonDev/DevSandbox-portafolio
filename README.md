# DevSandbox-portafolio

> Mi portafolio personal: un cuarto nocturno en 3D (Three.js) donde cada objeto abre una parte de mi CV, mis proyectos o mi calendario de formación continua, en español e inglés.

**Categoría:** DevSandbox · **Tipo:** página estática (HTML, CSS y JavaScript con Three.js incluido en `vendor/`, sin compilación) · **Publicado en:** <https://sideproject-portafolio.vercel.app>

## Qué significa el nombre

El prefijo de mis repositorios indica el tamaño del proyecto:

| Prefijo | Tamaño | Qué es |
|---|---|---|
| **`DevSandbox-`** ← este | Hasta 8 h | Un proyecto pequeño para practicar un tema concreto: un espacio para probar, equivocarse y terminar rápido |
| `NightBuilds-` | 8 h o más | Un proyecto grande, con varias piezas (base de datos, orquestación, nube o API) y decisiones de diseño propias |

Este es un **DevSandbox**: archivos estáticos, sin compilación ni backend.

## De qué va

- **CV** con experiencia, habilidades y educación; se guarda como PDF desde el botón de la página.
- **Proyectos:** solo los repositorios con prefijo `DevSandbox-` o `NightBuilds-`, cada uno con su categoría. Los que aún no empiezo aparecen aparte, en gris, como «En construcción».
- **Formación continua:** calendario de cursos y certificaciones.
- **Navegación:** el menú de abajo (Cuarto, Sobre mí, Trabajo, Formación, CV) lleva la cámara a cada objeto; sin WebGL se muestra una versión plana.

Todo lo que aparece es información real y medida.

## Cómo se ve en local

Los módulos de JavaScript necesitan un servidor; con Python basta:

```
python -m http.server 5173
```

y abre <http://localhost:5173>. No hay nada que instalar.

## Créditos

Modelos y texturas de [Poly Haven](https://polyhaven.com) (CC0), detallados en `m/CREDITOS.txt`. Three.js (MIT) y N8AO (licencia en `vendor/n8ao/LICENSE`).
