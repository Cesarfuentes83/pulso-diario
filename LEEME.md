# Pulso diario

App web de calorías, peso y entrenamiento. Sin dependencias ni servidor de datos: todo queda en el navegador (`localStorage`).

- **En el computador:** abre `index.html` con doble clic.
- **En el celular:** publica esta carpeta en un hosting estático con HTTPS, ábrela y elige «Agregar a pantalla de inicio». Así funciona también sin conexión.
- **Pruebas:** `node tests/pruebas.js`

Los datos no pasan de un navegador a otro. Para moverlos: Más → Exportar respaldo, y luego Importar respaldo en el otro equipo.

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Alimentos precargados |
| `js/calculos.js` | TMB, meta, macros, media móvil, revisión de 14 días, progresión |
| `js/rutinas.js` | Ejercicios y generador del plan |
| `js/estado.js` | Guardado, respaldo y CSV |
| `js/graficos.js`, `js/app.js` | Gráfico e interfaz |
