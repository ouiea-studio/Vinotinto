# Vinotinto

App de la casa. Esta rama (`gh-pages`) es la que se publica.
Los datos viven en Firebase y no están en este repositorio.

## Google Calendar
- Va en un solo sentido, de Vinotinto a Google: viajes y fechas del Calendario. Reservas, códigos y pagos no salen de la app.
- `google/Codigo.gs` se pega en script.google.com, en la cuenta dueña del calendario. Ejecutar `preparar` una vez y después implementarlo como aplicación web (ejecutar como yo, acceso de cualquier usuario).
- La dirección que termina en `/exec` va en `googleCalendar`, en `config.js`. Vacía = apagado, y el botón vuelve a generar un .ics.
- Si cambia `Codigo.gs`: pegarlo de nuevo y usar Administrar implementaciones > Editar > Versión nueva, para conservar la dirección.
- Prueba: `TZ=America/Bogota node build/prueba-google.mjs`, con los emuladores andando.
