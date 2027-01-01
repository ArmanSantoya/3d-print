# Plan — FIX-03

1. `ProjectDetail.jsx`: es "sin boleta" si el snapshot tiene `applyRetention: false`, o si es un
   proyecto antiguo con `total_cost = liquid_cost`. En ese caso se reemplaza el bloque de
   retención por "No se cobró como boleta" y el monto cobrado.
2. Proyectos antiguos (no guardaron si hubo boleta): botón "Se cobró sin boleta", con
   confirmación, que deja `total_cost = liquid_cost`. Su PDF se genera sin retención.
3. Prueba de la regla y despliegue.

Sin cambios en la base de datos.
