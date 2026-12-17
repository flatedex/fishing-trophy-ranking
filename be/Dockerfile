# syntax=docker/dockerfile:1

FROM golang:1.25.4-alpine AS base
WORKDIR /src
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .

FROM base AS build
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server \
    && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/migrate ./cmd/migrate

FROM alpine:3.22 AS runtime
RUN apk add --no-cache ca-certificates wget \
    && addgroup -S app \
    && adduser -S app -G app
WORKDIR /app
COPY --from=build /out/server /out/migrate ./
USER app
EXPOSE 8080
ENTRYPOINT ["/app/server"]

FROM base AS dev
EXPOSE 8080
CMD ["go", "run", "./cmd/server"]

FROM base AS test
CMD ["go", "test", "-count=1", "./..."]
