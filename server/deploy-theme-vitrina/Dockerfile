FROM gcr.io/cubic-9dfb1/iconos-crm-backend:pix-maestra-pdf
WORKDIR /app
COPY patch-theme.js /tmp/patch-theme.js
RUN node /tmp/patch-theme.js && node --check dist/controllers/catalogController.js
ENV PORT=8080
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "dist/index.js"]
