FROM node:24.21.0-alpine3.24

WORKDIR /usr/app

# Copiar package.json y package-lock.json (si existe)
COPY package.json package-lock.json* ./

# Instalar dependencias con npm (npm ci es ideal si existe package-lock.json)
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copiar el resto del código fuente
COPY . .

# Exponer el puerto de NestJS
EXPOSE 3000

# Comando para desarrollo con hot reload
CMD ["npm", "run", "start:dev"]
    