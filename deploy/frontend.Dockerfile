# syntax=docker/dockerfile:1.7
# PeakSift frontend: Next.js built as a self-contained server, built from frontend/.
#
#   docker build -f deploy/frontend.Dockerfile --build-arg NEXT_PUBLIC_API_URL=/api \
#     -t peaksift-frontend frontend
#
# NEXT_PUBLIC_API_URL is compiled into the browser bundle: "/api" when the reverse proxy
# serves the API under the same origin (deploy/nginx), or the API's https:// origin.

FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_API_URL=/api
# The company facts of the Terms of Service and the Privacy Policy (lib/legal.ts), compiled into
# those static pages. With LEGAL_REQUIRED=true (the production Compose file) the build stops
# while any is missing, naming the settings only.
ARG LEGAL_REQUIRED=false
ARG LEGAL_ENTITY=
ARG LEGAL_CONTACT_EMAIL=
ARG LEGAL_POSTAL_ADDRESS=
ARG LEGAL_COUNTRY=
ARG LEGAL_COURTS=
ARG LEGAL_MINIMUM_AGE=
ARG LEGAL_LIABILITY_CAP=
ARG LEGAL_BACKUP_DAYS=
ARG LEGAL_HOSTING_PROVIDER=
ARG LEGAL_STORAGE_PROVIDER=
ARG LEGAL_AI_PROVIDERS=
ARG LEGAL_REVIEWED=
ARG LEGAL_UPDATED=
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1 \
    LEGAL_ENTITY=${LEGAL_ENTITY} \
    LEGAL_CONTACT_EMAIL=${LEGAL_CONTACT_EMAIL} \
    LEGAL_POSTAL_ADDRESS=${LEGAL_POSTAL_ADDRESS} \
    LEGAL_COUNTRY=${LEGAL_COUNTRY} \
    LEGAL_COURTS=${LEGAL_COURTS} \
    LEGAL_MINIMUM_AGE=${LEGAL_MINIMUM_AGE} \
    LEGAL_LIABILITY_CAP=${LEGAL_LIABILITY_CAP} \
    LEGAL_BACKUP_DAYS=${LEGAL_BACKUP_DAYS} \
    LEGAL_HOSTING_PROVIDER=${LEGAL_HOSTING_PROVIDER} \
    LEGAL_STORAGE_PROVIDER=${LEGAL_STORAGE_PROVIDER} \
    LEGAL_AI_PROVIDERS=${LEGAL_AI_PROVIDERS} \
    LEGAL_REVIEWED=${LEGAL_REVIEWED} \
    LEGAL_UPDATED=${LEGAL_UPDATED}
RUN if [ "$LEGAL_REQUIRED" = "true" ]; then node --experimental-strip-types scripts/check-legal.mts; fi
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
# The image's unprivileged "node" user owns nothing but runs the server.
COPY --from=build /src/.next/standalone ./
COPY --from=build /src/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
