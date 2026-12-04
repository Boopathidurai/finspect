package dev.finspect.api;

import dev.finspect.engine.Audit;
import dev.finspect.engine.Statement;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.core.env.Environment;
import org.springframework.beans.factory.annotation.Autowired;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class AuditController {
    private static final int CAPACITY = 32;
    private static final Duration LIFETIME = Duration.ofMinutes(30);
    private static final byte[] SAMPLE = """
            date,description,amount,currency,account,reference
            2025-01-31,Stream House,-199,INR,demo,a
            2025-02-28,Streamhouse,-199,INR,demo,b
            2025-03-31,Streamhouse,-199,INR,demo,c
            2025-04-30,Streamhouse,-239,INR,demo,d
            2025-05-02,Cloud Desk,-499,INR,demo,e
            2025-05-02,Cloud Desk,-499,INR,demo,f
            2025-05-06,PayPal *UNKNOWN,-100,INR,demo,g
            """.getBytes(StandardCharsets.UTF_8);

    private record Stored(String token, Instant expires, Statement.Import statement,
                          Audit.Settings settings, Audit.Terms terms, Audit.Result result, Map<String, Status> statuses) {}
    public enum Status { REVIEWED, CONFIRMED, DISMISSED, RESOLVED }
    public record Source(String id, int row, String date, String merchant, String currency, String amount, String direction) {}
    public record View(UUID id, int accepted, List<Statement.Warning> warnings, String from, String through,
                       List<Audit.Series> series, List<Audit.Finding> findings, List<Source> sources,
                       Map<String, Status> statuses, Audit.Settings settings) {}
    public record Created(String token, View audit) {}
    public record Decision(String findingId, Status status) {}
    public record Capabilities(boolean localImport) {}

    private final Map<UUID, Stored> audits = new LinkedHashMap<>();
    private final boolean localImport;
    private final MeterRegistry metrics;

    @Autowired
    public AuditController(@Value("${finspect.local-import:false}") boolean localImport, MeterRegistry metrics,
                           Environment environment) {
        this(localImport && Set.of("127.0.0.1", "::1").contains(environment.getProperty("server.address", "")), metrics);
    }

    AuditController(boolean localImport, MeterRegistry metrics) {
        this.localImport = localImport;
        this.metrics = metrics;
    }

    @GetMapping("/capabilities")
    public Capabilities capabilities() {
        return new Capabilities(localImport);
    }

    @PostMapping("/audits/sample")
    public ResponseEntity<Created> sample() {
        return create(SAMPLE);
    }

    @PostMapping(value = "/audits/import", consumes = "text/csv")
    public ResponseEntity<Created> upload(InputStream stream) throws IOException {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        return create(stream.readNBytes(Statement.MAX_BYTES + 1));
    }

    @GetMapping("/audits/{id}")
    public synchronized ResponseEntity<View> get(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        return privateResponse(view(id, require(id, authorization)));
    }

    @GetMapping("/audits/{id}/findings")
    public synchronized ResponseEntity<List<Audit.Finding>> findings(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        return privateResponse(require(id, authorization).result.findings());
    }

    @PatchMapping("/audits/{id}/case")
    public synchronized ResponseEntity<View> decide(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
                                                    @RequestBody Decision decision) {
        Stored current = require(id, authorization);
        if (decision.status == null || current.result.findings().stream().noneMatch(finding -> finding.id().equals(decision.findingId))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_decision");
        }
        current.statuses.put(decision.findingId, decision.status);
        return privateResponse(view(id, current));
    }

    @PutMapping("/audits/{id}/terms")
    public synchronized ResponseEntity<View> terms(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
                                                   @RequestBody Audit.Terms terms) {
        Stored current = require(id, authorization);
        Statement.Transaction anchor = current.statement.transactions().stream()
                .filter(row -> row.id().equals(terms.transactionId()) && !row.ambiguous()
                        && row.direction() == Statement.Direction.DEBIT).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_transaction"));
        BigDecimal amount = terms.refundAmount();
        if ((terms.refundDue() == null) != (amount == null)
                || (amount != null && (amount.signum() <= 0 || amount.scale() < 0
                || amount.scale() > anchor.currency().getDefaultFractionDigits() || amount.precision() > 16))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_refund_terms");
        }
        return update(id, current, current.settings, terms);
    }

    @PutMapping("/audits/{id}/settings")
    public synchronized ResponseEntity<View> settings(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
                                                      @RequestBody Audit.Settings settings) {
        Stored current = require(id, authorization);
        if (!valid(settings.growth(), BigDecimal.ONE) || !valid(settings.minimumInr(), new BigDecimal("1000000"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_settings");
        }
        return update(id, current, settings, current.terms);
    }

    private static boolean valid(BigDecimal value, BigDecimal maximum) {
        return value != null && value.scale() >= 0 && value.scale() <= 4 && value.signum() >= 0 && value.compareTo(maximum) <= 0;
    }

    private ResponseEntity<View> update(UUID id, Stored current, Audit.Settings settings, Audit.Terms terms) {
        Audit.Result result = Audit.inspect(current.statement, settings, terms);
        Map<String, Status> statuses = new HashMap<>();
        Map<String, Audit.Finding> prior = new HashMap<>();
        current.result.findings().forEach(finding -> prior.put(finding.id(), finding));
        for (Audit.Finding finding : result.findings()) {
            if (current.statuses.containsKey(finding.id()) && finding.equals(prior.get(finding.id()))) {
                statuses.put(finding.id(), current.statuses.get(finding.id()));
            }
        }
        Stored updated = new Stored(current.token, current.expires, current.statement, settings, terms, result, statuses);
        audits.put(id, updated);
        return privateResponse(view(id, updated));
    }

    private ResponseEntity<Created> create(byte[] bytes) {
        long start = System.nanoTime();
        metrics.counter("finspect.import.attempts").increment();
        try {
            Statement.Import statement = Statement.read(bytes, null);
            metrics.counter("finspect.import.rows", "outcome", "accepted").increment(statement.transactions().size());
            metrics.counter("finspect.import.rows", "outcome", "rejected").increment(
                    statement.warnings().stream().filter(warning -> warning.code().equals("rejected_row")).count());
            Audit.Result result = Audit.inspect(statement, Audit.Settings.DEFAULT, null);
            result.findings().forEach(finding -> metrics.counter("finspect.findings", "rule", finding.rule()).increment());
            UUID id = UUID.randomUUID();
            Stored stored = new Stored(UUID.randomUUID().toString(), Instant.now().plus(LIFETIME), statement,
                    Audit.Settings.DEFAULT, null, result, new HashMap<>());
            synchronized (this) {
                expire();
                if (audits.size() >= CAPACITY) audits.remove(audits.keySet().iterator().next());
                audits.put(id, stored);
            }
            return privateResponse(new Created(stored.token, view(id, stored)));
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        } finally {
            metrics.timer("finspect.import.duration").record(Duration.ofNanos(System.nanoTime() - start));
        }
    }

    private Stored require(UUID id, String authorization) {
        expire();
        Stored stored = audits.get(id);
        if (stored == null || !("Bearer " + stored.token).equals(authorization)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "audit_unavailable");
        }
        return stored;
    }

    @Scheduled(fixedDelay = 60_000)
    synchronized void expire() {
        Instant now = Instant.now();
        audits.values().removeIf(audit -> !audit.expires.isAfter(now));
    }

    private static View view(UUID id, Stored stored) {
        var statement = stored.statement;
        var sources = statement.transactions().stream().map(row -> new Source(row.id(), row.row(), row.date().toString(),
                row.merchant(), row.currency().getCurrencyCode(), row.amount().toPlainString(), row.direction().name())).toList();
        return new View(id, sources.size(), statement.warnings(), Objects.toString(statement.from(), null),
                Objects.toString(statement.through(), null), stored.result.series(), stored.result.findings(), sources,
                Map.copyOf(stored.statuses), stored.settings);
    }

    private static <T> ResponseEntity<T> privateResponse(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }
}
