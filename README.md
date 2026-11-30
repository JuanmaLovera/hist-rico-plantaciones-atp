# Mapa histórico de plantaciones · A Todo Pulmón Paraguay Respira

Mapa web de las plantaciones registradas por ATP entre 2009 y 2026, a partir de la base de datos consolidada de plantaciones.

**Ver el mapa:** https://juanmalovera.github.io/hist-rico-plantaciones-atp/

## Qué muestra

- Puntos agrupados por cercanía; el tamaño de cada punto depende de los árboles plantados.
- Cuatro tipos de plantación, tomados tal cual de la columna Area de la planilla: Institucional (actividades propias de ATP), Proyectos, Paraguay Planta y Plantaciones corporativas.
- Las plantaciones sin coordenadas (por ejemplo, plantines donados por el vivero) se suman a los totales y al gráfico y se listan en el panel «Sin ubicación en el mapa», pero no se dibujan.
- Círculo relleno = ubicación exacta; solo contorno = ubicación referencial (aproximada).
- Filtros por período, proyecto, departamento, distrito y precisión; gráfico de árboles por año (clic en una barra para filtrar ese año); animación año por año.
- Vista por departamento (árboles plantados según los filtros).

## Datos y privacidad

El mapa lee la planilla publicada **directamente** cada vez que alguien lo abre, así que los cambios en la planilla aparecen solos (Google tarda unos 5 minutos en actualizar la versión publicada). Si la planilla no responde, usa `plantaciones.json` como respaldo.

La página no muestra nombres de beneficiarios, fuentes internas ni observaciones, y redondea las coordenadas exactas a 3 decimales (unos 100 m). Aun así, la hoja publicada completa se puede descargar desde Google: lo recomendable es publicar una pestaña sin datos personales y poner su enlace en `CSV_URL`, al final de `app.js`.

`plantaciones.json` (el respaldo) se regenera con `actualizar_datos.py`, a mano o con la GitHub Action de `.github/workflows/actualizar-datos.yml` si está en el repositorio.

Límites departamentales: `departamentos.json`, simplificados del shapefile Departamentos_Paraguay.

## Archivos

Todo está en la raíz del repositorio:

- `index.html`, `style.css`, `app.js`: la página.
- `leaflet.js`, `leaflet.css`, `leaflet.markercluster.js`, `MarkerCluster.css` y los `.png` de Leaflet: librerías (Leaflet 1.9.4 y Leaflet.markercluster 1.5.3).
- `plantaciones.json` y `departamentos.json`: datos.
- `actualizar_datos.py`: genera `plantaciones.json` desde la planilla.
- `.github/workflows/actualizar-datos.yml`: actualización automática diaria.
