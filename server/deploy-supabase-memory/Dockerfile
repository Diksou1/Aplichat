FROM gcr.io/cubic-9dfb1/iconos-crm-backend:pix-maestra-wa
WORKDIR /app
COPY supabaseMemoryService.js /tmp/supabaseMemoryService.js
COPY patch-memory.js /tmp/patch-memory.js
RUN node /tmp/patch-memory.js && node --check dist/models/Message.js && node --check dist/services/supabaseMemoryService.js
ENV PORT=8080
ENV NODE_ENV=production
ENV SUPABASE_URL=https://alhvyfxsojhspxtqyxwy.supabase.co
EXPOSE 8080
CMD ["node", "dist/index.js"]
