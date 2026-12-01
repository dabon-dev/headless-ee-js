# Example Nuxt frontend as a standalone production image.
# It talks to EE only over HTTP (NUXT_EE_ENDPOINT); nothing from the add-on repo is used.

FROM node:22-bookworm-slim AS build
WORKDIR /repo
COPY . .
# Installs the workspace and builds packages/* then examples/nuxt (workspace order)
RUN npm ci && npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /repo/examples/nuxt/.output ./.output
USER node
CMD ["node", ".output/server/index.mjs"]
