# Dendropoly

Ecological civilization simulator. Migration from the existing hosted game is pending import of the complete source archive.

## Deployment
Deploy the complete source using the supplied Dockerfile on Railway. Mount a persistent volume at `/data`, set `DATABASE_PATH=/data/worlds.sqlite`, use one replica, and generate a public domain. Keep the original deployment active until gameplay and save migration are verified.

Do not commit secrets or live save databases. This repository is not yet a playable build.
