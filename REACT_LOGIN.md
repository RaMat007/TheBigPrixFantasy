# Traspaso de login a React en ZEUS

Este cambio no activa el traspaso por sí solo. Tras comprobar el login
público por HTTPS y la sesión de React, configurar
`BIGPRIX_REACT_ORIGIN` en las variables o secretos de Streamlit con
el origen HTTPS de ZEUS, sin ruta ni parámetros.

En la pestaña «Iniciar sesión», pulsar «Entrar a BigPrix» abre
`/login` de React en la misma pestaña. No se envían tokens ni claves.
Las sesiones activas siguen en Streamlit; registro y recuperación
también. Al quitar la variable, vuelve el formulario anterior.
