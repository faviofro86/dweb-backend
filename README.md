# dweb-backend

Backend REST para el front Angular de `EdificioControl`.

## Stack

- Node.js
- Express
- Prisma ORM
- MySQL, recomendado en Amazon RDS
- Elastic Beanstalk para despliegue

## Variables de entorno

Copia `.env.example` a `.env` en local y define:

```env
DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/edificio_control"
PORT=3000
CORS_ORIGIN="http://localhost:4200"
```

En Elastic Beanstalk configura las mismas variables desde `Configuration > Software > Environment properties`.

Para produccion, `CORS_ORIGIN` debe contener la URL real de Amplify:

```env
CORS_ORIGIN="https://main.TU-ID.amplifyapp.com,https://TU-DOMINIO.com"
```

## Comandos

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev
```

## Local con Docker

```bash
docker compose up -d mysql
npm install
npm run prisma:deploy
npm run seed
npm start
```

La base local usa el puerto `3307` del host:

```env
DATABASE_URL="mysql://dweb:dweb_password@localhost:3307/edificio_control"
```

Para produccion:

```bash
npm start
```

## Endpoints principales

- `GET /health`
- `GET /api/state`
- `GET /api/dashboard`
- `GET /api/visits`
- `POST /api/visits`
- `PATCH /api/visits/:id/checkout`
- `GET /api/pending-visits`
- `PATCH /api/pending-visits/:id/approve`
- `PATCH /api/pending-visits/:id/reject`
- `GET /api/rooms`
- `GET /api/bookings`
- `POST /api/bookings`
- `DELETE /api/bookings/:id`
- `GET /api/spaces`
- `POST /api/spaces`
- `PUT /api/spaces/:id`
- `PATCH /api/spaces/:id/occupancy`
- `GET /api/activity`

## Despliegue en Elastic Beanstalk

1. Crea una base de datos RDS MySQL.
2. Crea la base `edificio_control`.
3. Crea una aplicacion Elastic Beanstalk con plataforma Node.js.
4. Usa Node.js 20 o 22.
5. Configura `DATABASE_URL` y `CORS_ORIGIN` en `Configuration > Software > Environment properties`.
6. Sube el contenido de esta carpeta `back`, no la carpeta contenedora.

Archivos ya preparados:

- `Procfile`: indica a Beanstalk ejecutar `npm start`.
- `.ebignore`: evita subir `node_modules`, `.env`, Docker y ZIPs locales.
- `.platform/hooks/postdeploy/01_migrate.sh`: ejecuta `npm run prisma:deploy` despues del despliegue si `DATABASE_URL` esta definido.

Para crear un ZIP manual desde PowerShell:

```powershell
cd C:\Users\Favio\Documents\dweb\back
Compress-Archive -Path src,prisma,.platform,package.json,package-lock.json,Procfile,.ebignore,.env.example,README.md -DestinationPath ..\dweb-backend-beanstalk.zip -Force
```

Sube `dweb-backend-beanstalk.zip` en Elastic Beanstalk.
