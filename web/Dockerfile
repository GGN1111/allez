# Build from the repository root: docker build -f web/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /src
# Install in its own layer. This also generates the API client, so it needs the contract.
COPY package.json package-lock.json ./
COPY packages/ packages/
COPY web/package.json web/
COPY mobile/package.json mobile/
RUN npm ci --workspace @allez/web --workspace @allez/api-client
COPY web/ web/
ARG VITE_PUBLIC_URL
RUN npm run build:web

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /src/web/dist /usr/share/nginx/html
EXPOSE 8080
