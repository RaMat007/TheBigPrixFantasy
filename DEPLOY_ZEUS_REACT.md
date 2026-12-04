# Despliegue de pruebas en ZEUS (sin afectar otros servicios)

**No ejecutar como root ni sustituir servicios existentes.** La rama `feat/react-2` es una versión de desarrollo. El actual sitio Streamlit sigue funcionando por separado.

## 1. Preparación en una carpeta independiente

```bash
cd ~/Projects
git clone --branch feat/react-2 https://github.com/RaMat007/TheBigPrixFantasy.git BIGPRIX_REACT
cd BIGPRIX_REACT
python3 -m venv .venv
.venv/bin/pip install -r api/requirements.txt
cd frontend && npm ci || npm install
npm run build
cd ..
```

Usar una versión Node.js compatible con el Vite del proyecto (Node >=18). Ningún paso cambia ni reinicia SSH, NetworkManager, Tailscale o aplicaciones de ZEUS.

## 2. Credenciales y sesiones

Crear un archivo privado en `~/Projects/BIGPRIX_REACT/.env.zeus` con permisos 600, que contenga:

```dotenv
DATABASE_URL=postgresql://USUARIO:CLAVE@HOST:PUERTO/BASE
BIGPRIX_SESSION_SECRET=GENERAR_SECRETO_ALEATORIO_DE_AL_MENOS_32_CARACTERES
BIGPRIX_COOKIE_SECURE=false
```

Usar inicialmente **una credencial de solo lectura de PostgreSQL** en la base real, sin alterar tablas ni registros. No añadir `.env.zeus` a Git; cargar variables localmente desde la shell. `BIGPRIX_COOKIE_SECURE=false` solo para pruebas HTTP en localhost. Para acceso público HTTPS debe ser `true`.

```bash
cd ~/Projects/BIGPRIX_REACT
set -a; source .env.zeus; set +a
.venv/bin/uvicorn api.main:app --host 127.0.0.1 --port 8090
```

En otra terminal, para desarrollo React: `cd ~/Projects/BIGPRIX_REACT/frontend && npm run dev`. Verificar API: `curl -fsS http://127.0.0.1:8090/api/health`.

## 3. Acceso remoto seguro

Para comprobar desde AIR sin abrir servicios a Internet, iniciar desde **AIR**, por separado:

```bash
ssh -N -L 5173:127.0.0.1:5173 alpha@ZEUS_TAILSCALE_IP
```

Abrir `http://127.0.0.1:5173` en AIR. Este comando solo abre un túnel desde AIR; no altera ni cierra el demonio SSH de ZEUS.

Para producción faltan la configuración del proxy HTTPS, un servicio systemd específico, pruebas de regresión de reglas y la fase de picks autenticados. No migrar DNS ni apagar Streamlit antes de completar esas validaciones.

## Riesgos conocidos

- La aplicación anterior emplea SHA-256 sin salt para contraseñas. Esta compatibilidad es temporal; migrar a Argon2id con rehash al iniciar sesión.
- No habilitar selección de picks hasta verificar las reglas de cierre por zona horaria y sincronización de puntuaciones.
- No reutilizar la base de desarrollo para ejecutar `init_db()` en producción.
- El backend no maneja el estado de conexión a ZEUS ni sustituye configuraciones de Tailscale.

## Puesta en producción del login

La rama `work/react-login-cutover` incluye la interfaz existente y hace que
FastAPI entregue **React compilado** en `/` y `/login` junto con `/api`.
No se necesita exponer Vite ni el puerto 8090. Antes de integrar en ZEUS,
comprueba el estado de Git y conserva cualquier cambio local.

1. Compila con `cd frontend && npm ci && npm run build`. Mantén
   `BIGPRIX_COOKIE_SECURE=true` y la configuración existente de base y
   sesiones en el servicio `bigprix-api.service`.
2. Reinicia únicamente el servicio de BigPrix API después de publicar el
   código y la compilación. El proxy HTTPS del dominio público de BigPrix
   debe apuntar toda la ruta al servicio en `127.0.0.1:8090`.
3. Desde una red fuera de la tailnet, comprueba que el origen HTTPS devuelve
   `200` en `/login` (con su JS cargado) y `/api/ready`.
   Prueba la sesión de una cuenta autorizada, incluyendo recargar tras
   entrar. La comprobación de disponibilidad no sustituye dicha prueba.
4. Solo entonces despliega el cambio separado de Streamlit
   (`work/react-login-handoff`) y configura `BIGPRIX_REACT_ORIGIN` con
   ese origen HTTPS, sin ruta ni parámetros. Streamlit conserva los
   usuarios ya conectados, el registro y la recuperación de contraseña.
   El botón «Entrar a BigPrix» en la pestaña de login lleva a React sin
   transportar credenciales ni tokens. No uses una IP privada o de Tailscale.
5. Prueba el enlace desde el sitio habitual con una ventana privada. Para
   revertir únicamente el traspaso, elimina `BIGPRIX_REACT_ORIGIN` del
   despliegue de Streamlit; volverá a mostrar su formulario de login.

No requiere migraciones de base, modificación de picks, ni apagar Streamlit.
