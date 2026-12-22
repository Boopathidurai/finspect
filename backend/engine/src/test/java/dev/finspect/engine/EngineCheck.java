package dev.finspect.engine;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

/** Also runnable directly with javac/java for parser and engine diagnostics. */
public final class EngineCheck {
    private static final String HEADER = "date,description,amount,currency,account,reference\n";
    private static final String SCENARIO = HEADER + """
            2024-01-31,Stream House,-100,INR,one,a
            2024-02-29,Streamhouse,-100,INR,one,b
            2024-03-31,Streamhouse,-100,INR,one,c
            2024-04-30,Streamhouse,-120,INR,one,d
            2024-05-02,Clouddesk,-20,INR,one,e
            2024-05-02,Clouddesk,-20,INR,one,e
            2024-05-02,Clouddesk,-20,INR,two,e
            2024-05-02,Clouddesk,-20,USD,one,e
            2024-05-04,Streamhouse,30,INR,one,f
            2024-05-30,Merchant,-50,INR,one,g
            2024-05-30,PayPal *A,-50,INR,one,h
            2024-05-30,PayPal *B,-50,INR,one,i
            """;

    private static Statement.Import read(String input) {
        return Statement.read(input.getBytes(StandardCharsets.UTF_8), null);
    }

    private static void require(boolean condition, String scenario) {
        if (!condition) throw new AssertionError(scenario);
    }

    public static void main(String[] args) {
        var statement = read(SCENARIO);
        require(statement.transactions().size() == 12, "all valid rows");
        require(statement.warnings().size() == 2, "aggregator ambiguity");
        var terms = new Audit.Terms(statement.transactions().getFirst().id(), LocalDate.of(2024, 4, 1),
                LocalDate.of(2024, 5, 5), new BigDecimal("70"));
        var result = Audit.inspect(statement, Audit.Settings.DEFAULT, terms);
        require(result.series().stream().anyMatch(series -> series.cadence().equals("MONTHLY")), "leap February recurrence");
        for (String expected : List.of("LR-002=20", "LR-003=20", "LR-004=120", "LR-005=40")) {
            require(result.findings().stream().anyMatch(finding -> (finding.rule() + "=" + finding.amount()).equals(expected)), expected);
        }
        require(result.findings().size() == 4, "accounts and currencies isolated");
        require(Audit.merge(List.of(statement, read(SCENARIO))).size() == 12, "repeat import preserves identical debits");
        require(Audit.merge(List.of(statement, read(HEADER + "2024-05-02,Clouddesk,-20,INR,one,e\n"))).size() == 12, "overlap");
        require(read("\uFEFF" + HEADER + "2024-05-02,\"Co, Inc\",-20,INR,one,\n").transactions().size() == 1, "quoted CSV with BOM");
        var multiline = read("introductory metadata\n" + HEADER + "2024-05-02,\"Co\nInc\",-20,INR,one,r\n");
        require(multiline.transactions().size() == 1 && multiline.transactions().getFirst().row() == 3,
                "preamble and multiline CSV retain source row");
        var semiAnnual = read(HEADER + "2024-01-31,Plan,-20,INR,one,a\n2024-07-31,Plan,-20,INR,one,b\n2025-01-31,Plan,-20,INR,one,c\n");
        require(Audit.inspect(semiAnnual, Audit.Settings.DEFAULT, null).series().getFirst().cadence().equals("SEMI_ANNUAL"),
                "semiannual recurrence");
        require(read(HEADER + "2024-02-30,Merchant,-20,INR,one,e\n").warnings().getFirst().code().equals("rejected_row"), "invalid date");
        require(read("posted,merchant,total,iso,card,id\n05/02/2024,Merchant,-10,USD,a,b\n").transactions().size() == 1, "card");
        require(read("day,payee,value,ccy,wallet,txn\n02/05/2024,Merchant,\"-1,23,456.78\",INR,a,b\n")
                .transactions().getFirst().amount().equals(new BigDecimal("123456.78")), "Indian denomination");
        require(read("date,description,debit,credit,currency,account,reference\n02-05-2024,Merchant,,12,INR,a,b\n")
                .transactions().getFirst().direction() == Statement.Direction.CREDIT, "split credit");
        require(read("date,description,amount,currency,account,reference,balance\n2024-05-02,X,-5,INR,a,b,100\n2024-05-03,X,-5,INR,a,c,96\n")
                .warnings().getFirst().code().equals("balance_mismatch"), "balance mismatch");
        var mapping = new Statement.Mapping(2, ";", "dd/MM/uuuu", 0, 1, -1, 2, 3, -1, -1, 4,
                "INR", "synthetic-account");
        var mapped = Statement.readMapped("synthetic preamble\nWhen;Who;Debit;Credit;Ref\n31/01/2025;Mapped Plan;199;;A\n28/02/2025;Mapped Plan;199;;B\n31/03/2025;Mapped Plan;199;;C\n"
                .getBytes(StandardCharsets.UTF_8), mapping);
        require(mapped.transactions().size() == 3 && mapped.transactions().getFirst().row() == 3,
                "generic semicolon mapping preserves source row");
        require(Audit.inspect(mapped, Audit.Settings.DEFAULT, null).series().getFirst().cadence().equals("MONTHLY"),
                "generic mapping feeds recurrence");
        try {
            read("%PDF-1.7");
            throw new AssertionError("PDF accepted");
        } catch (IllegalArgumentException expected) {
            require(expected.getMessage().equals("unsupported_header"), "PDF error code");
        }
        var reversed = read(HEADER + "2024-05-02,X,-20,INR,a,b\n2024-05-02,X,-20,INR,a,c\n2024-05-03,X,20,INR,a,d\n");
        require(Audit.inspect(reversed, Audit.Settings.DEFAULT, null).findings().isEmpty(), "reversal suppression");
        System.out.println("Synthetic engine scenarios passed");
        if (args.length > 0 && args[0].equals("benchmark")) benchmark();
    }

    private static void benchmark() {
        StringBuilder rows = new StringBuilder(HEADER);
        for (int i = 0; i < 5_000; i++) {
            rows.append(LocalDate.of(2025, 1, 1).plusDays(i % 365)).append(",Merchant ").append(i)
                    .append(",-").append(10 + i % 500).append(",INR,synthetic,").append(i).append('\n');
        }
        String fixture = rows.toString();
        long[] samples = new long[20];
        for (int i = -5; i < samples.length; i++) {
            long start = System.nanoTime();
            var parsed = read(fixture);
            var audit = Audit.inspect(parsed, Audit.Settings.DEFAULT, null);
            long elapsed = System.nanoTime() - start;
            require(parsed.transactions().size() == 5000 && audit.findings().isEmpty(), "benchmark fixture");
            if (i >= 0) samples[i] = elapsed;
        }
        Arrays.sort(samples);
        System.out.printf("5000 rows, 5 warmups, 20 measured, p95 %.2f ms, 0 failures%n", samples[18] / 1_000_000.0);
    }
}
