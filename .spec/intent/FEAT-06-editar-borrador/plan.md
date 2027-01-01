# Plan — FEAT-06

## Análisis

- La calculadora parte siempre vacía (`useQuoteForm`).
- Cambiar "Cantidad de Bandejas" borra los datos de todas las bandejas.
- `quote_snapshot` guarda bandejas, precios y opciones. Los proyectos anteriores solo tienen
  `project_details` (sin diseño, servicio ni opción de retención).

## Cambios propuestos

1. Botón "Editar" en el detalle y en el listado, solo si el proyecto está en borrador.
2. Ruta `/project/:id/edit`: la calculadora precargada con nombre, bandejas y opciones.
3. Agregar o quitar una bandeja sin perder las demás.
4. "Guardar cambios" actualiza el mismo proyecto (conserva su fecha de creación).
   Las bandejas nuevas se insertan antes de borrar las antiguas, para no perder datos si algo falla.
5. Pruebas del armado del formulario desde un proyecto guardado y E2E de editar y guardar.

## Impacto

`App.jsx`, `MultiStepForm.jsx`, `useQuoteForm.js`, `Step1TrayCount.jsx`, `Step2TrayInputs.jsx`,
`Step3Summary.jsx`, `ProjectDetail.jsx`, `SavedProjects.jsx`, `database.js`.
Sin cambios en la base de datos.

## Preguntas (con propuesta)

1. Precios al editar: ¿se mantienen los guardados en el proyecto, con una casilla
   "Usar precios actuales"? Los proyectos anteriores sin precios guardados usan los actuales.
2. ¿Se puede editar también el nombre? Propuesta: sí.
