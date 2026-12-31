# FIX-02 — Correcciones de la auditoría de cálculos

## Objetivo

Que lo cotizado, lo impreso en el PDF y lo guardado sean el mismo número, que un proyecto
antiguo no cambie de precio y cubrir los costos que hoy no se cobran.

## Contexto

Auditoría de todos los cálculos (31-12-2026). Desde el 01-01-2027 la retención de boleta de
honorarios pasa de 15,25% a 16%.

## Fuera de alcance

- IVA / boleta de venta: se mantiene boleta de honorarios, porque el negocio es un servicio
  de impresión 3D y no venta de productos por catálogo (decisión del usuario).
- FEAT-05 (costo máquina derivado del kWh): sigue en pausa.

## Estado

Implementado en la rama `fix/FIX-02-calculos`. Pendiente: crear la columna `quote_snapshot` en Supabase
y probar en pantalla antes de desplegar.
