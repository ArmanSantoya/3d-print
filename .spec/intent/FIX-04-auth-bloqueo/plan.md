# Plan — FIX-04

## Causa

`AuthContext.jsx` hace consultas a Supabase (con `await`) dentro de `onAuthStateChange`.
Al recargar, la librería (auth-js 2.105.1) emite `SIGNED_IN` durante su inicialización y espera a
que el callback termine. La consulta del callback espera a que termine la inicialización: se
bloquean entre sí y toda llamada posterior a Supabase, incluido `signOut()`, queda esperando.

Los límites de 5 s y 8 s de FIX-01 solo liberan la pantalla, y dejan al usuario sin permisos.

Evidencia: tras recargar, la consola muestra "Checking user access" y no sale ninguna petición
a Supabase.

## Cambios

1. El callback de `onAuthStateChange` solo guarda el usuario, sin `await`.
2. Los permisos se consultan en un efecto aparte, cuando cambia el id del usuario.
3. `ProtectedRoute` espera hasta que los permisos de ese usuario estén resueltos.
4. `logout()` espera `signOut()` un máximo de 3 s; después limpia la sesión local y redirige.
5. Si la consulta de permisos falla o tarda, se muestra "Reintentar" en vez de tratar al
   usuario como sin permisos.

## Pruebas

Recargas repetidas en rutas protegidas, volver a la pestaña tras un rato y cerrar sesión.
La prueba de logout requiere que el usuario vuelva a iniciar sesión.

Sin cambios en la base de datos.
