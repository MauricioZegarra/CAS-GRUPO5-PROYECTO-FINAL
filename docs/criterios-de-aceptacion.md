# MediFácil — Requisitos y criterios de aceptación

Versión 1.1.0 · resultado de `npm run quality` del 2026-12-14 · 16 de 16 aceptados

Un requisito se acepta cuando pasan todas las pruebas enlazadas a él.

| ID | Requisito | Característica ISO/IEC 25010 | Criterio de aceptación | Pruebas | Resultado |
|---|---|---|---|---|---|
| RF-01 | Registrar un medicamento con datos validados | Functional suitability | Con datos válidos se guarda y aparece en Hoy; con un dato fuera de los límites se explica el error y no se guarda nada | 29 pruebas, de TC-01 a E2E-02 | Aceptado |
| RF-02 | Generar el calendario de todo el tratamiento | Functional suitability | El número de dosis es igual a días × 24 / frecuencia (redondeado hacia arriba) y todas están a intervalos exactos | 13 pruebas, de TC-06 a E2E-01 | Aceptado |
| RF-03 | Recordar en cada hora de dosis (notificación local) | Functional suitability | Solo las dosis pendientes futuras generan recordatorio, como máximo 40, con nombre y cantidad | 8 pruebas, de TC-83 a TC-102 | Aceptado |
| RF-04 | Registrar cada dosis como tomada u omitida | Functional suitability | Un toque registra la dosis y muestra la siguiente | 17 pruebas, de TC-09 a E2E-03 | Aceptado |
| RF-05 | Mostrar historial, dosis perdidas y adherencia | Functional suitability | Una dosis sin registrar pasa a perdida después de 60 min; adherencia = tomadas / (tomadas + omitidas + perdidas) | 16 pruebas, de TC-10 a E2E-05 | Aceptado |
| RF-06 | Posponer un recordatorio 10 min, hasta 3 veces | Safety | Cada posposición mueve la dosis 10 min; después de la tercera la opción desaparece | 8 pruebas, de TC-57 a E2E-04 | Aceptado |
| RF-07 | Corregir errores: deshacer y confirmar la eliminación | Interaction capability | DESHACER devuelve la dosis a pendiente; eliminar exige una segunda confirmación | 6 pruebas, de TC-63 a E2E-06 | Aceptado |
| RF-08 | Compartir un reporte de adherencia con el médico | Compatibility | El reporte de 7 días incluye adherencia general y por medicina, dosis no tomadas y aviso de salud, en texto plano | 13 pruebas, de TC-73 a E2E-07 | Aceptado |
| RF-09 | Usar la app en español o inglés | Interaction capability | Un toque cambia todas las pantallas, el reporte y los recordatorios; la elección se conserva al reabrir | 11 pruebas, de TC-88 a E2E-12 | Aceptado |
| RF-10 | Cambiar entre modo día y modo noche | Interaction capability | Un toque cambia todas las pantallas; todo texto mantiene un contraste ≥ 4,5:1 en ambos modos; la elección se conserva | 6 pruebas, de TC-95 a E2E-13 | Aceptado |
| RF-11 | Pantalla de carga e introducción en el primer uso | Interaction capability | La introducción aparece solo la primera vez y se puede volver a abrir desde Historial | TC-95, E2E-14 | Aceptado |
| RNF-01 | Tarea principal en 3 toques o menos | Interaction capability | Registrar una medicina desde el primer uso ≤ 3 toques; registrar una dosis = 1 toque | E2E-01, E2E-03 | Aceptado |
| RNF-02 | Recordatorio a la hora de la dosis | Reliability | Desviación entre la hora programada y la hora de la dosis ≤ 1 min | TC-84 | Aceptado |
| RNF-03 | Respuesta de cada pantalla en 2 s o menos | Performance efficiency | Inicio (incluida la pantalla de carga) y cambio de pantalla ≤ 2000 ms | E2E-09 | Aceptado |
| RNF-04 | Datos de salud guardados solo en el dispositivo | Security | Cero peticiones a otros servidores durante el uso completo; los datos se recuperan al reabrir | TC-110, E2E-08, E2E-10 | Aceptado |
| RNF-05 | Cobertura de pruebas del dominio de 80 % o más | Maintainability | Cobertura de líneas y de ramas ≥ 80 % | cobertura 100 % / 100 % | Aceptado |
