# Web de GEMPPA (SEJ714)

- `docs/`: la web. `publications.js` contiene las publicaciones; `content.js`, el resto de los textos en inglés y `content.es.js` su versión en español. Las páginas son `index.html` (inglés) y `es/index.html` (español).
- `tools/publications.py`: busca en OpenAlex y Crossref los artículos que faltan, a partir del ORCID de cada miembro.
- `.github/workflows/`: publica la web tras cada cambio y busca artículos nuevos el día 1 de cada mes.

Cada artículo nuevo llega como *issue*. Cerrarlo como *completed* lo publica; cerrarlo como *not planned* lo descarta.
Para que los artículos se publiquen sin aprobación, cambia `MODE: review` por `MODE: add` en `check-publications.yml`.

En Settings > Pages, la fuente (*Source*) debe ser *GitHub Actions*.
