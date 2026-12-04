# Run and release

Run `docker compose up --build` from the root and open http://127.0.0.1:4173. The API port is private to the Compose network. Select **Load sample statement**, expand **View evidence**, and set a case to **Reviewed**. Compose uses the synthetic-only configuration. Run `docker compose down` to stop and discard memory state.

For private ingestion, use the native loopback startup in the root README. For external release, put the synthetic-only configuration behind HTTPS and an ingress rate limiter. Verify health, sample workflow and upload denial before sharing a URL. External deployment and release URL are pending.
