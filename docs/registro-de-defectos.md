# MediFácil — Registro de defectos

Versión 1.1.0 · IEEE 730 · 9 hallazgos, 9 cerrados · densidad: 5,5 por KNCLOC

| ID | Versión | Severidad | Característica | Origen | Hallazgo | Corrección | Verificado por | Estado |
|---|---|---|---|---|---|---|---|---|
| DEF-01 | 1.0.0 | Alta | Adecuación funcional | Revisión de código | La adherencia contaba solo las dosis registradas; una dosis nunca registrada no bajaba el porcentaje (la definición de la OMS usa las dosis que correspondían). | Nueva función adherenceAt: tomadas / (tomadas + omitidas + perdidas). | TC-67, TC-68, TC-69, TC-70, E2E-05 | Cerrado |
| DEF-02 | 1.0.0 | Media | Capacidad de interacción | Inspección de usabilidad | Eliminar borraba una medicina y su historial con un toque. | Confirmación en dos pasos en Historial. | E2E-06 | Cerrado |
| DEF-03 | 1.0.0 | Media | Capacidad de interacción | Inspección de usabilidad | Una dosis registrada por error no se podía corregir. | Aviso DESHACER durante 10 s después de cada registro (RF-07). | TC-63, TC-64, TC-65, TC-66, E2E-03 | Cerrado |
| DEF-04 | 1.0.0 | Baja | Fiabilidad | Análisis de valores límite | La cantidad por dosis no tenía límite superior. | Límite de 1000 por dosis. | TC-53, TC-54 | Cerrado |
| DEF-05 | 1.0.0 | Baja | Seguridad | Análisis de valores límite | El nombre y la unidad no tenían longitud máxima. | Nombre 60 y unidad 20 caracteres, en el modelo y en el formulario. | TC-51, TC-52, TC-55, TC-56 | Cerrado |
| DEF-06 | 1.0.0 | Baja | Mantenibilidad | Métricas estáticas (puerta de calidad) | TodayScreen llegó a complejidad ciclomática 11 (límite 10). | División en Welcome, UndoBanner, NextDoseCard y TodayList; máximo actual: 9. | metrics:maxCC, E2E-01, E2E-03, E2E-04 | Cerrado |
| DEF-07 | 1.0.0 | Alta | Seguridad | Auditoría de dependencias (npm audit) | 8 vulnerabilidades conocidas en dependencias de compilación (1 crítica, 1 alta, 5 moderadas, 1 baja). | Actualizaciones compatibles y versión fijada de minimatch en @expo/fingerprint. | audit:total | Cerrado |
| DEF-08 | 1.1.0 | Media | Capacidad de interacción | Inspección de usabilidad | DESHACER tenía contraste 2,6:1 sobre el fondo azul, menos que el 4,5:1 de WCAG 2.2 AA. | Color propio para acciones sobre fondos oscuros y prueba de contraste de cada texto en ambos modos. | TC-98, TC-99 | Cerrado |
| DEF-09 | 1.1.0 | Media | Mantenibilidad | Mutation testing | Con 100 % de cobertura, las 99 pruebas no detectaban 13 de 140 defectos inyectados (límites del período del reporte, límite de recordatorios, orden por hora, fin de la gracia). | 10 pruebas nuevas (TC-100 a TC-109). El defecto restante (clave de orden 101 por 102) no cambia el comportamiento. | TC-100, TC-109, metrics:MA-7 | Cerrado |

## Distribución

| Severidad | Cantidad |
|---|---|
| Alta | 2 |
| Media | 4 |
| Baja | 3 |

Fuente: `quality/defects.json`. Un hallazgo se cierra cuando pasan las pruebas que lo verifican.
