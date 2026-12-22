package dev.finspect.api;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Persists account-scoped, parsed analysis snapshots in local H2. */
@Service
public final class AuditHistory {
    public record Summary(String id, String createdAt, String updatedAt, String from, String through,
                          int accepted, int importCount, int findingCount) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public AuditHistory(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
        jdbc.execute("CREATE TABLE IF NOT EXISTS finspect_analysis_history ("
                + "audit_id VARCHAR(36) NOT NULL, account_email VARCHAR(254) NOT NULL, "
                + "created_at TIMESTAMP NOT NULL, updated_at TIMESTAMP NOT NULL, "
                + "statement_from VARCHAR(10), statement_through VARCHAR(10), "
                + "accepted INTEGER NOT NULL, import_count INTEGER NOT NULL, finding_count INTEGER NOT NULL, "
                + "payload CLOB NOT NULL, PRIMARY KEY (audit_id, account_email))");
    }

    public synchronized void save(String email, AuditController.View view) {
        if (email == null || email.isBlank()) return;
        Timestamp previousCreated = jdbc.query("SELECT created_at FROM finspect_analysis_history WHERE audit_id = ? AND account_email = ?",
                rs -> rs.next() ? rs.getTimestamp(1) : null, view.id().toString(), email);
        Timestamp now = Timestamp.from(Instant.now());
        Timestamp created = previousCreated == null ? now : previousCreated;
        try {
            String payload = mapper.writeValueAsString(view);
            jdbc.update("MERGE INTO finspect_analysis_history "
                            + "(audit_id, account_email, created_at, updated_at, statement_from, statement_through, accepted, import_count, finding_count, payload) "
                            + "KEY (audit_id, account_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    view.id().toString(), email, created, now, view.from(), view.through(), view.accepted(),
                    view.importCount(), view.findings().size(), payload);
        } catch (JacksonException exception) {
            throw new IllegalStateException("analysis_history_serialization_failed", exception);
        }
    }

    public synchronized List<Summary> list(String email) {
        return jdbc.query("SELECT audit_id, created_at, updated_at, statement_from, statement_through, accepted, import_count, finding_count "
                        + "FROM finspect_analysis_history WHERE account_email = ? ORDER BY updated_at DESC",
                (rs, row) -> new Summary(rs.getString("audit_id"), rs.getTimestamp("created_at").toInstant().toString(),
                        rs.getTimestamp("updated_at").toInstant().toString(), rs.getString("statement_from"),
                        rs.getString("statement_through"), rs.getInt("accepted"), rs.getInt("import_count"),
                        rs.getInt("finding_count")), email);
    }

    public synchronized AuditController.View get(String email, UUID id) {
        List<String> payloads = jdbc.query("SELECT payload FROM finspect_analysis_history WHERE audit_id = ? AND account_email = ?",
                (rs, row) -> rs.getString("payload"), id.toString(), email);
        if (payloads.isEmpty()) return null;
        try {
            return mapper.readValue(payloads.getFirst(), AuditController.View.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("analysis_history_read_failed", exception);
        }
    }

    public synchronized boolean delete(String email, UUID id) {
        return jdbc.update("DELETE FROM finspect_analysis_history WHERE audit_id = ? AND account_email = ?",
                id.toString(), email) > 0;
    }
}
