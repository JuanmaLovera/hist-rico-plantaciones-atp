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

`plantaciones.json` se genera con `actualizar_datos.py` a partir del CSV publicado de la planilla. El script **no incluye** nombres de beneficiarios, fuentes internas ni observaciones, y redondea las coordenadas exactas a 3 decimales (unos 100 m).

Se actualiza solo todos los días con GitHub Actions (`.github/workflows/actualizar-datos.yml`), o a mano desde la pestaña **Actions → Actualizar datos del mapa → Run workflow**. Para usar otra planilla publicada, cargá su enlace CSV como secreto `CSV_URL` del repositorio.

Recomendado: publicar en la planilla solo una pestaña pública sin datos personales, en lugar de la hoja Consolidado completa.

Límites departamentales: `departamentos.json`, simplificados del shapefile Departamentos_Paraguay.

## Archivos

Todo está en la raíz del repositorio:

- `index.html`, `style.css`, `app.js`: la página.
- `leaflet.js`, `leaflet.css`, `leaflet.markercluster.js`, `MarkerCluster.css` y los `.png` de Leaflet: librerías (Leaflet 1.9.4 y Leaflet.markercluster 1.5.3).
- `plantaciones.json` y `departamentos.json`: datos.
- `actualizar_datos.py`: genera `plantaciones.json` desde la planilla.
- `.github/workflows/actualizar-datos.yml`: actualización automática diaria.
