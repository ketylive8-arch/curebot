# בנייה עם digest קבוע לתמונת הבסיס; משתמש לא-root; מערכת קבצים לקריאה בלבד (נאכף ב-ECS)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:22-alpine
RUN apk add --no-cache openssl && addgroup -g 1000 bot && adduser -D -u 1000 -G bot bot
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY *.js entrypoint.sh package.json ./
USER 1000:1000
EXPOSE 8443
ENTRYPOINT ["/app/entrypoint.sh"]
