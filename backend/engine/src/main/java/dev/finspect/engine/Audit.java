package dev.finspect.engine;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static dev.finspect.engine.Statement.Direction.*;
import dev.finspect.engine.Statement.Transaction;

public final class Audit {
    public enum Cadence {
        WEEKLY, MONTHLY, QUARTERLY, SEMI_ANNUAL, ANNUAL;
        LocalDate next(LocalDate date) {
            return switch (this) {
                case WEEKLY -> date.plusWeeks(1);
                case MONTHLY -> date.plusMonths(1);
                case QUARTERLY -> date.plusMonths(3);
                case SEMI_ANNUAL -> date.plusMonths(6);
                case ANNUAL -> date.plusYears(1);
            };
        }
    }
    public record Series(String merchant, String cadence, String confidence, List<String> sources) {}
    public record Finding(String id, String rule, int version, String merchant, String currency,
                          String amount, String impact, String explanation, String limitation, List<String> sources) {}
    public record Result(List<Series> series, List<Finding> findings) {}
    public record Terms(String transactionId, LocalDate cancellation, LocalDate refundDue, BigDecimal refundAmount) {}
    public record Settings(BigDecimal growth, BigDecimal minimumInr) {
        public static final Settings DEFAULT = new Settings(new BigDecimal("0.05"), new BigDecimal("10"));
    }
    private record Group(String account, String merchant, Currency currency) {}
    private record Charge(LocalDate date, BigDecimal amount) {}
    private record ImportKey(Group group, LocalDate date, BigDecimal amount,
                             Statement.Direction direction, String reference) {}

    private Audit() {}

    public static List<Transaction> merge(List<Statement.Import> inputs) {
        Map<ImportKey, Integer> maximum = new HashMap<>();
        List<Transaction> result = new ArrayList<>();
        Set<String> fingerprints = new HashSet<>();
        for (Statement.Import input : inputs) {
            if (!fingerprints.add(input.fingerprint())) continue;
            Map<ImportKey, Integer> counts = new HashMap<>();
            for (Transaction row : input.transactions()) {
                if (row.reference().isBlank()) {
                    result.add(row);
                    continue;
                }
                var key = new ImportKey(group(row), row.date(), row.amount().stripTrailingZeros(), row.direction(), row.reference());
                int count = counts.merge(key, 1, Integer::sum);
                if (count > maximum.getOrDefault(key, 0)) {
                    result.add(row);
                    maximum.put(key, count);
                }
            }
        }
        return List.copyOf(result);
    }

    public static Result inspect(Statement.Import statement, Settings settings, Terms terms) {
        Map<Group, List<Transaction>> groups = new LinkedHashMap<>();
        statement.transactions().stream().filter(row -> !row.ambiguous())
                .filter(row -> !row.merchant().matches("(transfer|internal transfer)(?: .*|$)"))
                .sorted(Comparator.comparing(Transaction::date).thenComparingInt(Transaction::row))
                .forEach(row -> groups.computeIfAbsent(group(row), ignored -> new ArrayList<>()).add(row));
        List<Series> series = new ArrayList<>();
        List<Finding> findings = new ArrayList<>();
        for (List<Transaction> group : groups.values()) {
            List<Transaction> debits = group.stream().filter(row -> row.direction() == DEBIT).toList();
            if (debits.isEmpty()) continue;
            Map<Charge, List<Transaction>> charges = new LinkedHashMap<>();
            Map<Charge, Integer> credits = new HashMap<>();
            for (Transaction row : group) {
                var charge = new Charge(row.date(), row.amount().stripTrailingZeros());
                if (row.direction() == CREDIT) credits.merge(charge, 1, Integer::sum);
                else charges.computeIfAbsent(charge, ignored -> new ArrayList<>()).add(row);
            }
            for (var entry : charges.entrySet()) {
                var charge = entry.getKey();
                var candidates = entry.getValue();
                int excess = candidates.size() - 1;
                for (int day = 0; day <= 7 && excess > 0; day++) {
                    var credit = new Charge(charge.date.plusDays(day), charge.amount);
                    int available = credits.getOrDefault(credit, 0);
                    int matched = Math.min(available, excess);
                    if (matched > 0) credits.put(credit, available - matched);
                    excess -= matched;
                }
                if (excess > 0) {
                    add(findings, "LR-003", candidates.getFirst(), charge.amount.multiply(BigDecimal.valueOf(excess)),
                            "POTENTIAL", "Equal debits share a posting date.", "Posting times are unavailable. The debits may be legitimate.", candidates);
                }
            }
            List<Transaction> latest = debits.subList(Math.max(0, debits.size() - 4), debits.size());
            Cadence cadence = latest.size() >= 3 ? Arrays.stream(Cadence.values())
                    .filter(value -> follows(latest, value)).findFirst().orElse(null) : null;
            Transaction anchor = latest.getLast();
            series.add(new Series(anchor.merchant(), cadence == null ? "INSUFFICIENT_DATA" : cadence.name(),
                    cadence == null ? "INSUFFICIENT_DATA" : latest.size() == 4 ? "HIGH" : "MODERATE", ids(latest)));
            if (cadence != null && latest.size() == 4 && anchor.currency().getCurrencyCode().equals("INR")) {
                BigDecimal median = latest.subList(0, 3).stream().map(Transaction::amount).sorted().toList().get(1);
                BigDecimal delta = anchor.amount().subtract(median);
                if (delta.compareTo(settings.minimumInr()) >= 0 && delta.compareTo(median.multiply(settings.growth())) > 0) {
                    add(findings, "LR-002", anchor, delta, "POTENTIAL", "Latest debit exceeds the median of three prior charges.",
                            "Statement data does not establish the reason for the change.", latest);
                }
            }
            if (terms != null) group.stream().filter(row -> row.id().equals(terms.transactionId()) && row.direction() == DEBIT)
                    .findFirst().ifPresent(row -> evaluateTerms(statement, terms, group, row, findings));
        }
        return new Result(List.copyOf(series), List.copyOf(findings));
    }

    private static boolean follows(List<Transaction> rows, Cadence cadence) {
        for (int i = 1; i < rows.size(); i++) {
            LocalDate previous = rows.get(i - 1).date();
            LocalDate current = rows.get(i).date();
            if (!current.isAfter(previous) || Math.abs(ChronoUnit.DAYS.between(cadence.next(previous), current))
                    > (cadence == Cadence.WEEKLY ? 2 : 5)) return false;
        }
        return true;
    }

    private static void evaluateTerms(Statement.Import statement, Terms terms, List<Transaction> group,
                                      Transaction anchor, List<Finding> findings) {
        for (Transaction row : group) {
            if (terms.cancellation() != null && row.direction() == DEBIT && row.date().isAfter(terms.cancellation())) {
                add(findings, "LR-004", row, row.amount(), "POTENTIAL", "Debit posted after your supplied cancellation date.",
                        "Posting may lag billing. Review the cancellation terms.", row.equals(anchor) ? List.of(row) : List.of(anchor, row));
            }
        }
        if (terms.refundDue() == null || terms.refundAmount() == null || terms.refundAmount().signum() <= 0) return;
        boolean observedAfter = statement.transactions().stream().anyMatch(row -> row.account().equals(anchor.account())
                && row.currency().equals(anchor.currency()) && row.date().isAfter(terms.refundDue()));
        if (!observedAfter || terms.refundDue().isBefore(anchor.date())
                || statement.warnings().stream().anyMatch(warning -> warning.code().equals("rejected_row"))) return;
        List<Transaction> evidence = new ArrayList<>();
        evidence.add(anchor);
        BigDecimal credited = BigDecimal.ZERO;
        for (Transaction row : group) {
            if (row.direction() == CREDIT && !row.date().isBefore(anchor.date())) {
                evidence.add(row);
                credited = credited.add(row.amount());
            }
        }
        BigDecimal remaining = terms.refundAmount().subtract(credited);
        if (remaining.signum() > 0) add(findings, "LR-005", anchor, remaining, "POTENTIAL",
                "Observed matching merchant credits total less than your expected refund.",
                "Coverage is inferred from observed rows. Credits may be unrelated or posted to another account.", evidence);
    }

    private static Group group(Transaction row) {
        return new Group(row.account(), row.merchant(), row.currency());
    }

    private static List<String> ids(List<Transaction> rows) {
        return rows.stream().map(Transaction::id).toList();
    }

    private static void add(List<Finding> findings, String rule, Transaction row, BigDecimal amount,
                            String impact, String explanation, String limitation, List<Transaction> evidence) {
        findings.add(new Finding(rule + "-" + row.id(), rule, 1, row.merchant(), row.currency().getCurrencyCode(),
                amount.toPlainString(), impact, explanation, limitation, ids(evidence)));
    }
}
