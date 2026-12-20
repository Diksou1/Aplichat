# ETAPA 1: Construcción
FROM node:20 AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar todas las dependencias para poder construir
RUN npm install

# Copiar el resto del código
COPY . .

# Compilar TypeScript
RUN npm run build

# ETAPA 2: Ejecución (Imagen final ligera)
FROM node:20-slim

WORKDIR /app

# Copiar solo lo necesario para ejecución
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public

# Instalar solo dependencias de producción
RUN npm install --only=production

# bcrypt requiere binarios nativos; npm install --only=production los reconstruirá para Linux Slim
# Si hay problemas con dependencias nativas, se pueden instalar herramientas de compilación aquí:
# RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

ENV PORT=8080
ENV NODE_ENV=production

EXPOSE 8080

CMD ["node", "dist/index.js"]
