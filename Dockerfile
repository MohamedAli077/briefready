# The website and the API as one service on one address.
FROM node:20-slim AS web
WORKDIR /web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web/ ./
ENV VITE_API_URL=same
RUN npm run build

FROM python:3.12-slim
WORKDIR /srv
COPY services/api/requirements.txt services/api/constraints.txt ./
RUN pip install --no-cache-dir -r requirements.txt -c constraints.txt
COPY services/api/app ./app
COPY --from=web /web/dist ./web
ENV WEB_DIR=/srv/web DATABASE_PATH=/srv/data/briefready.db
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8787}"]
