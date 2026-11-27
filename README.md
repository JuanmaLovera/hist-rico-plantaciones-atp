# Mapa histórico de plantaciones · A Todo Pulmón Paraguay Respira

Mapa web de las plantaciones registradas por ATP entre 2009 y 2026, a partir de la base de datos consolidada de plantaciones.

**Ver el mapa:** https://juanmalovera.github.io/hist-rico-plantaciones-atp/

## Qué muestra

- Puntos agrupados por cercanía; el tamaño de cada punto depende de los árboles plantados.
- Cinco tipos de plantación: Campaña A Todo Pulmón, proyectos de cooperación, Paraguay Planta, comunidades indígenas y empresas e instituciones.
- Círculo relleno = ubicación exacta; solo contorno = ubicación referencial (aproximada).
- Filtros por período, proyecto, departamento, distrito y precisión; gráfico de árboles por año (clic en una barra para filtrar ese año); animación año por año.
- Vista por departamento (árboles plantados según los filtros).

## Datos y privacidad

`data/plantaciones.json` se genera con `scripts/actualizar_datos.py` a partir del CSV publicado de la planilla. El script **no incluye** nombres de beneficiarios, fuentes internas ni observaciones, y redondea las coordenadas exactas a 3 decimales (unos 100 m).

Se actualiza solo todos los días con GitHub Actions (`.github/workflows/actualizar-datos.yml`), o a mano desde la pestaña **Actions → Actualizar datos del mapa → Run workflow**. Para usar otra planilla publicada, cargá su enlace CSV como secreto `CSV_URL` del repositorio.

Recomendado: publicar en la planilla solo una pestaña pública sin datos personales, en lugar de la hoja Consolidado completa.

Límites departamentales: `data/departamentos.json`, simplificados del shapefile Departamentos_Paraguay.

## Archivos

- `index.html`, `style.css`, `app.js`: la página.
- `vendor/`: Leaflet 1.9.4 y Leaflet.markercluster 1.5.3.
- `data/`: plantaciones y límites departamentales.
- `scripts/actualizar_datos.py`: genera los datos desde la planilla.
