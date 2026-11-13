# Silextech
SilexTech es un e-commerce destinado a la venta de componentes y todo lo relacionado al pc gaming en su mayoría.
Usando React, Typescript y TailwindCSS para el frontend y Node.js, Express y PostgreQSL para el backend, así como pnpm de gestor de paquetes.

# Requisitos previos para poder ejecutar el proyecto 
- Node.js
- pnpm
- Base de datos(Supabase)

# Instrucciones para la ejecución del proyecto 

## 1. Clonar el repositorio:
- git clone https://github.com/Alkerg/SilexTech.git
- cd silextech

## 2. Clear variables de entorno:

  - **Backend:** 
    Crea un archivo `.env` dentro de la carpeta `backend/` tomando como
    referencia `backend/.env.example`:
      ```env
      DATABASE_URL=<SUPABASE_CONNECTION_POOL_URL>
      ```

  - **Frontend:** Crea un archivo `.env` dentro de la carpeta `frontend/`:
      ```env
      VITE_API_URL=http://localhost:3000/api
      ```

    ---
## 3. Instalación de dependencias y ejecución:

  Debes levantar ambos servicios (Backend y Frontend) en terminales separadas:

  ### 1. Backend


    cd backend
    pnpm install
    pnpm run dev
  
   La API se ejecutará en: `http://localhost:3000`
   Puedes comprobar el estado del servidor en: `http://localhost:3000/health`

  ### 2. Frontend

    cd frontend
    pnpm install
    pnpm run dev
    ```
   La aplicación web abrirá en: `http://localhost:5173` (o el puerto indicado por Vite).

   



