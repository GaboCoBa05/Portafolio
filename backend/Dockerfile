FROM node:20-slim

# Instalar herramientas para compilar sqlite3 nativo en Linux
RUN apt-get update && apt-get install -y python3 make g++ sqlite3 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar paquetes
COPY package*.json ./

# Forzar la instalación limpia de módulos dentro de Linux
RUN npm install

# Copiar el código del backend excluyendo node_modules locales
COPY src ./src

EXPOSE 3000

CMD ["npm", "start"]