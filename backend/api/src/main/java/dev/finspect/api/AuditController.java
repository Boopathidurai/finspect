package dev.finspect.api;

import dev.finspect.engine.Audit;
import dev.finspect.engine.Statement;
import dev.finspect.engine.PdfStatementReader;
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
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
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

    private record Stored(String ownerEmail, String token, Instant expires, List<Statement.Import> imports, Statement.Import statement,
                          Audit.Settings settings, Audit.Terms terms, Audit.Result result, Map<String, Status> statuses) {}
    public enum Status { REVIEWED, CONFIRMED, LEGITIMATE, UNRESOLVED, DISMISSED, RESOLVED }
    public record Source(String id, String caseKey, int importNumber, int row, String date, String merchant, String currency, String amount, String direction) {}
    public record ImportWarning(int importNumber, int row, String code) {}
    public record View(UUID id, int accepted, int importCount, int suppressedImports,
                       List<ImportWarning> warnings, String from, String through,
                       List<Audit.Series> series, List<Audit.Finding> findings, List<Source> sources,
                       Map<String, Status> statuses, Audit.Settings settings) {}
    public record Created(String token, View audit) {}
    public record Decision(String findingId, Status status) {}
    public record Capabilities(boolean localImport) {}
    public record MappedCsv(String csv, Statement.Mapping mapping) {}

    private final Map<UUID, Stored> audits = new LinkedHashMap<>();
    private final boolean localImport;
    private final MeterRegistry metrics;
    private final AuditHistory history;

    @Autowired
    public AuditController(@Value("${finspect.local-import:false}") boolean localImport, MeterRegistry metrics,
                           Environment environment, AuditHistory history) {
        this(localImport && Set.of("127.0.0.1", "::1").contains(environment.getProperty("server.address", "")), metrics, history);
    }

    AuditController(boolean localImport, MeterRegistry metrics) {
        this(localImport, metrics, null);
    }

    AuditController(boolean localImport, MeterRegistry metrics, AuditHistory history) {
        this.localImport = localImport;
        this.metrics = metrics;
        this.history = history;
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

    @PostMapping(value = "/audits/import/mapped", consumes = "application/json")
    public ResponseEntity<Created> uploadMapped(@RequestBody MappedCsv request) {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        metrics.counter("finspect.import.attempts").increment();
        try {
            return create(mapped(request));
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        }
    }

    @PostMapping(value = "/audits/import", consumes = "application/pdf")
    public ResponseEntity<Created> uploadPdf(InputStream stream) throws IOException {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        long start = System.nanoTime();
        metrics.counter("finspect.import.attempts").increment();
        try {
            Statement.Import statement = PdfStatementReader.read(stream.readNBytes(Statement.MAX_BYTES + 1));
            return create(statement);
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        } finally {
            metrics.timer("finspect.import.duration").record(Duration.ofNanos(System.nanoTime() - start));
        }
    }

    @PutMapping(value = "/audits/{id}/imports", consumes = "text/csv")
    public synchronized ResponseEntity<View> appendCsv(@PathVariable("id") UUID id,
            @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
            InputStream stream) throws IOException {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        Stored current = require(id, authorization);
        return append(id, current, stream.readNBytes(Statement.MAX_BYTES + 1), false);
    }

    @PutMapping(value = "/audits/{id}/imports", consumes = "application/pdf")
    public synchronized ResponseEntity<View> appendPdf(@PathVariable("id") UUID id,
            @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
            InputStream stream) throws IOException {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        Stored current = require(id, authorization);
        return append(id, current, stream.readNBytes(Statement.MAX_BYTES + 1), true);
    }

    @PutMapping(value = "/audits/{id}/imports/mapped", consumes = "application/json")
    public synchronized ResponseEntity<View> appendMapped(@PathVariable("id") UUID id,
            @RequestHeader(name = "Authorization", defaultValue = "") String authorization,
            @RequestBody MappedCsv request) {
        if (!localImport) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "sample_only");
        Stored current = require(id, authorization);
        if (current.imports.size() >= 10) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "too_many_imports");
        metrics.counter("finspect.import.attempts").increment();
        try {
            return appendParsed(id, current, mapped(request));
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        }
    }

    private static Statement.Import mapped(MappedCsv request) {
        if (request == null || request.csv() == null || request.mapping() == null
                || request.csv().getBytes(StandardCharsets.UTF_8).length > Statement.MAX_BYTES)
            throw new IllegalArgumentException("invalid_mapping");
        return Statement.readMapped(request.csv().getBytes(StandardCharsets.UTF_8), request.mapping());
    }

    private ResponseEntity<View> append(UUID id, Stored current, byte[] bytes, boolean pdf) {
        if (current.imports.size() >= 10) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "too_many_imports");
        metrics.counter("finspect.import.attempts").increment();
        long start = System.nanoTime();
        try {
            Statement.Import next = pdf ? PdfStatementReader.read(bytes) : Statement.read(bytes, null);
            return appendParsed(id, current, next);
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        } finally {
            metrics.timer("finspect.import.duration").record(Duration.ofNanos(System.nanoTime() - start));
        }
    }

    private ResponseEntity<View> appendParsed(UUID id, Stored current, Statement.Import next) {
            List<Statement.Import> imports = new ArrayList<>(current.imports);
            imports.add(next);
            Statement.Import combined = combine(imports);
            if (combined.transactions().size() > 10_000) throw new IllegalArgumentException("too_many_rows");
            Audit.Result result = Audit.inspect(combined, current.settings, current.terms);
            Map<String, Status> statuses = retainedStatuses(current, result);
            Stored updated = new Stored(current.ownerEmail, current.token, current.expires, List.copyOf(imports), combined,
                    current.settings, current.terms, result, statuses);
            audits.put(id, updated);
            return privateResponse(view(id, updated));
    }

    private static Statement.Import combine(List<Statement.Import> imports) {
        List<Statement.Transaction> rows = Audit.merge(imports);
        List<Statement.Warning> warnings = imports.stream().flatMap(input -> input.warnings().stream()).toList();
        return new Statement.Import(rows, warnings,
                rows.stream().map(Statement.Transaction::date).min(Comparator.naturalOrder()).orElse(null),
                rows.stream().map(Statement.Transaction::date).max(Comparator.naturalOrder()).orElse(null),
                "combined");
    }

    @GetMapping("/audits/{id}")
    public synchronized ResponseEntity<View> get(@PathVariable("id") UUID id, @RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        return privateResponse(view(id, require(id, authorization)));
    }

    @DeleteMapping("/audits/{id}")
    public synchronized ResponseEntity<Void> wipe(@PathVariable("id") UUID id,
            @RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        require(id, authorization);
        audits.remove(id);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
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
        Map<String, Status> statuses = retainedStatuses(current, result);
        Stored updated = new Stored(current.ownerEmail, current.token, current.expires, current.imports, current.statement, settings, terms, result, statuses);
        audits.put(id, updated);
        return privateResponse(view(id, updated));
    }

    private static Map<String, Status> retainedStatuses(Stored current, Audit.Result result) {
        Map<String, Status> statuses = new HashMap<>();
        Map<String, Audit.Finding> prior = new HashMap<>();
        current.result.findings().forEach(finding -> prior.put(finding.id(), finding));
        for (Audit.Finding finding : result.findings()) {
            if (current.statuses.containsKey(finding.id()) && finding.equals(prior.get(finding.id()))) {
                statuses.put(finding.id(), current.statuses.get(finding.id()));
            }
        }
        return statuses;
    }

    private ResponseEntity<Created> create(byte[] bytes) {
        long start = System.nanoTime();
        metrics.counter("finspect.import.attempts").increment();
        try {
            Statement.Import statement = Statement.read(bytes, null);
            return create(statement);
        } catch (IllegalArgumentException exception) {
            metrics.counter("finspect.import.failures").increment();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_statement");
        } finally {
            metrics.timer("finspect.import.duration").record(Duration.ofNanos(System.nanoTime() - start));
        }
    }

    private ResponseEntity<Created> create(Statement.Import statement) {
        metrics.counter("finspect.import.rows", "outcome", "accepted").increment(statement.transactions().size());
        metrics.counter("finspect.import.rows", "outcome", "rejected").increment(
                statement.warnings().stream().filter(warning -> warning.code().equals("rejected_row")).count());
        Audit.Result result = Audit.inspect(statement, Audit.Settings.DEFAULT, null);
        result.findings().forEach(finding -> metrics.counter("finspect.findings", "rule", finding.rule()).increment());
        UUID id = UUID.randomUUID();
        Stored stored = new Stored(requestOwner(), UUID.randomUUID().toString(), Instant.now().plus(LIFETIME), List.of(statement), statement,
                Audit.Settings.DEFAULT, null, result, new HashMap<>());
        synchronized (this) {
            expire();
            if (audits.size() >= CAPACITY) audits.remove(audits.keySet().iterator().next());
            audits.put(id, stored);
        }
        return privateResponse(new Created(stored.token, view(id, stored)));
    }

    private Stored require(UUID id, String authorization) {
        expire();
        Stored stored = audits.get(id);
        String owner = requestOwner();
        if (stored == null || !("Bearer " + stored.token).equals(authorization)
                || (stored.ownerEmail != null && !stored.ownerEmail.equals(owner))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "audit_unavailable");
        }
        return stored;
    }

    @Scheduled(fixedDelay = 60_000)
    synchronized void expire() {
        Instant now = Instant.now();
        audits.values().removeIf(audit -> !audit.expires.isAfter(now));
    }

    private View view(UUID id, Stored stored) {
        var statement = stored.statement;
        Map<String, Integer> importNumbers = new HashMap<>();
        for (int i = 0; i < stored.imports.size(); i++) {
            int number = i + 1;
            stored.imports.get(i).transactions().forEach(row -> importNumbers.putIfAbsent(row.id(), number));
        }
        var sources = statement.transactions().stream().map(row -> new Source(row.id(), sourceCaseKey(row),
                importNumbers.getOrDefault(row.id(), 1), row.row(), row.date().toString(),
                row.merchant(), row.currency().getCurrencyCode(), row.amount().toPlainString(), row.direction().name())).toList();
        List<ImportWarning> warnings = new ArrayList<>();
        for (int i = 0; i < stored.imports.size(); i++) {
            int importNumber = i + 1;
            stored.imports.get(i).warnings().forEach(warning ->
                    warnings.add(new ImportWarning(importNumber, warning.row(), warning.code())));
        }
        int suppressed = stored.imports.stream().mapToInt(input -> input.transactions().size()).sum() - sources.size();
        View result = new View(id, sources.size(), stored.imports.size(), suppressed, warnings, Objects.toString(statement.from(), null),
                Objects.toString(statement.through(), null), stored.result.series(), stored.result.findings(), sources,
                Map.copyOf(stored.statuses), stored.settings);
        if (history != null && stored.ownerEmail != null && stored.ownerEmail.equals(requestOwner())) {
            history.save(stored.ownerEmail, result);
        }
        return result;
    }

    private static String requestOwner() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.currentRequestAttributes();
            Object email = attributes.getRequest().getAttribute(AccountAccessFilter.ACCOUNT_EMAIL_ATTRIBUTE);
            return email instanceof String value ? value : null;
        } catch (IllegalStateException exception) {
            return null;
        }
    }

    private static <T> ResponseEntity<T> privateResponse(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }

    private static String sourceCaseKey(Statement.Transaction row) {
        String identity = String.join("\u0000", row.account(), row.date().toString(), row.merchant(),
                row.currency().getCurrencyCode(), row.amount().toPlainString(), row.direction().name());
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(identity.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 unavailable", exception);
        }
    }
}
