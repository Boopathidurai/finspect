package dev.finspect.engine;

import java.math.BigDecimal;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.ByteBuffer;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoField;
import java.util.*;
import java.util.regex.Pattern;

public final class Statement {
    public static final int MAX_BYTES = 1_048_576;
    public enum Direction { DEBIT, CREDIT }
    public record Transaction(String id, int row, LocalDate date, String account, String merchant,
                              boolean ambiguous, Currency currency, BigDecimal amount,
                              Direction direction, String reference) {}
    public record Warning(int row, String code) {}
    public record Import(List<Transaction> transactions, List<Warning> warnings, LocalDate from, LocalDate through,
                         String fingerprint) {
        public Import {
            transactions = List.copyOf(transactions);
            warnings = List.copyOf(warnings);
        }
    }
    public enum Profile {
        SIGNED("date,description,amount,currency,account,reference", "uuuu-MM-dd"),
        CARD("posted,merchant,total,iso,card,id", "MM/dd/uuuu"),
        WALLET("day,payee,value,ccy,wallet,txn", "dd/MM/uuuu"),
        SPLIT("date,description,debit,credit,currency,account,reference", "dd-MM-uuuu"),
        BALANCE("date,description,amount,currency,account,reference,balance", "uuuu-MM-dd");

        final List<String> header;
        final DateTimeFormatter date;
        Profile(String header, String date) {
            this.header = List.of(header.split(","));
            this.date = DateTimeFormatter.ofPattern(date, Locale.ROOT).withResolverStyle(ResolverStyle.STRICT);
        }
    }

    /** Zero-based column choices supplied by the user; -1 means an optional column is absent. */
    public record Mapping(int headerLine, String delimiter, String datePattern, int dateColumn,
                          int descriptionColumn, int amountColumn, int debitColumn, int creditColumn,
                          int currencyColumn, int accountColumn, int referenceColumn,
                          String defaultCurrency, String accountLabel) {}

    private static final Pattern MONEY = Pattern.compile("[+-]?(?:[0-9]{1,16}|[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,2}(?:,[0-9]{2})+,[0-9]{3})(?:\\.[0-9]{1,4})?");
    private static final Map<String, String> ALIASES = Map.of("stream house", "Streamhouse", "streamhouse", "Streamhouse");

    private Statement() {}

    public static Import readMapped(byte[] bytes, Mapping mapping) {
        if (bytes.length == 0 || bytes.length > MAX_BYTES || mapping == null) throw new IllegalArgumentException("invalid_file_size");
        if (mapping.headerLine() < 1 || mapping.headerLine() > 40
                || !Set.of(",", ";", "\t").contains(mapping.delimiter())
                || !Set.of("uuuu-MM-dd", "dd/MM/uuuu", "dd-MM-uuuu", "MM/dd/uuuu", "dd MMM uuuu",
                "dd-MMM-yy", "dd-MMM-uuuu", "d/M/uuuu")
                .contains(mapping.datePattern())
                || mapping.dateColumn() < 0 || mapping.descriptionColumn() < 0
                || (mapping.amountColumn() < 0) == (mapping.debitColumn() < 0 || mapping.creditColumn() < 0)
                || mapping.currencyColumn() < -1 || mapping.accountColumn() < -1
                || mapping.referenceColumn() < -1
                || (mapping.currencyColumn() < 0 && (mapping.defaultCurrency() == null || mapping.defaultCurrency().isBlank()))
                || (mapping.accountColumn() < 0 && (mapping.accountLabel() == null || mapping.accountLabel().isBlank()))) {
            throw new IllegalArgumentException("invalid_mapping");
        }
        String content;
        try {
            content = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException exception) {
            throw new IllegalArgumentException("invalid_utf8");
        }
        if (content.codePoints().anyMatch(c -> Character.isISOControl(c) && c != '\r' && c != '\n' && c != '\t'))
            throw new IllegalArgumentException("unsupported_content");
        List<LogicalRow> rows = logicalRows(content.replaceFirst("^\uFEFF", ""));
        int header = -1;
        for (int i = 0; i < rows.size(); i++) if (rows.get(i).number() == mapping.headerLine()) { header = i; break; }
        if (header < 0 || rows.size() - header > 10002) throw new IllegalArgumentException("invalid_mapping");
        char delimiter = mapping.delimiter().charAt(0);
        int width = columns(rows.get(header).text(), delimiter).size();
        int[] selected = {mapping.dateColumn(), mapping.descriptionColumn(), mapping.amountColumn(),
                mapping.debitColumn(), mapping.creditColumn(), mapping.currencyColumn(),
                mapping.accountColumn(), mapping.referenceColumn()};
        if (Arrays.stream(selected).anyMatch(index -> index >= width)) throw new IllegalArgumentException("invalid_mapping");
        DateTimeFormatter dates = mappedDateFormatter(mapping.datePattern());
        String source = UUID.randomUUID().toString();
        List<Transaction> transactions = new ArrayList<>();
        List<Warning> warnings = new ArrayList<>();
        for (int i = header + 1; i < rows.size(); i++) {
            LogicalRow row = rows.get(i);
            if (row.text().isBlank()) continue;
            try {
                List<String> values = columns(row.text(), delimiter);
                if (values.size() != width) throw new IllegalArgumentException();
                LocalDate date = LocalDate.parse(values.get(mapping.dateColumn()), dates);
                BigDecimal signed = mapping.amountColumn() >= 0 ? amount(values.get(mapping.amountColumn()))
                        : mappedSplit(values.get(mapping.debitColumn()), values.get(mapping.creditColumn()));
                if (signed.signum() == 0) throw new IllegalArgumentException();
                Currency currency = Currency.getInstance(mapping.currencyColumn() >= 0
                        ? values.get(mapping.currencyColumn()) : mapping.defaultCurrency());
                if (currency.getDefaultFractionDigits() < 0 || signed.stripTrailingZeros().scale() > currency.getDefaultFractionDigits())
                    throw new IllegalArgumentException();
                String account = mapping.accountColumn() >= 0 ? values.get(mapping.accountColumn()) : mapping.accountLabel();
                String merchant = values.get(mapping.descriptionColumn()).strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
                if (account.isBlank() || merchant.isBlank()) throw new IllegalArgumentException();
                boolean ambiguous = merchant.matches("(paypal|stripe|razorpay)(?:[ *:]+.*)?");
                if (ambiguous) warnings.add(new Warning(row.number(), "ambiguous_payment_merchant"));
                transactions.add(new Transaction(source + ":" + row.number(), row.number(), date, account,
                        ALIASES.getOrDefault(merchant, merchant), ambiguous, currency, signed.abs(),
                        signed.signum() < 0 ? Direction.DEBIT : Direction.CREDIT,
                        mapping.referenceColumn() >= 0 ? values.get(mapping.referenceColumn()) : ""));
            } catch (IllegalArgumentException | java.time.DateTimeException exception) {
                warnings.add(new Warning(row.number(), "rejected_row"));
            }
        }
        byte[] mappingBytes = (mapping.toString() + "\n" + content).getBytes(StandardCharsets.UTF_8);
        return new Import(transactions, warnings,
                transactions.stream().map(Transaction::date).min(LocalDate::compareTo).orElse(null),
                transactions.stream().map(Transaction::date).max(LocalDate::compareTo).orElse(null), sourceId(mappingBytes));
    }

    private static Import readAutoMapped(byte[] bytes) {
        String content;
        try {
            content = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString().replaceFirst("^\\uFEFF", "");
        } catch (CharacterCodingException exception) {
            throw new IllegalArgumentException("invalid_utf8");
        }
        List<LogicalRow> rows = logicalRows(content);
        for (String delimiter : List.of(",", ";", "\t")) {
            for (int header = 0; header < Math.min(40, rows.size()); header++) {
                List<String> names;
                try {
                    names = columns(rows.get(header).text(), delimiter.charAt(0));
                } catch (IllegalArgumentException exception) {
                    continue;
                }
                AutoMapping guess = guessMapping(names);
                if (guess == null) continue;
                String datePattern = null;
                for (int row = header + 1; row < rows.size() && row <= header + 25; row++) {
                    try {
                        List<String> values = columns(rows.get(row).text(), delimiter.charAt(0));
                        if (guess.dateColumn() >= values.size()) continue;
                        datePattern = inferDatePattern(values.get(guess.dateColumn()));
                        if (datePattern != null) break;
                    } catch (IllegalArgumentException ignored) { }
                }
                if (datePattern == null) continue;
                Mapping mapping = new Mapping(rows.get(header).number(), delimiter, datePattern,
                        guess.dateColumn(), guess.descriptionColumn(), guess.amountColumn(),
                        guess.debitColumn(), guess.creditColumn(), guess.currencyColumn(), guess.accountColumn(),
                        guess.referenceColumn(), "INR", "local-bank-statement");
                Import imported = readMapped(bytes, mapping);
                if (!imported.transactions().isEmpty()) return imported;
            }
        }
        throw new IllegalArgumentException("unsupported_header");
    }

    private static AutoMapping guessMapping(List<String> headings) {
        int date = -1, dateScore = -1, description = -1, descriptionScore = -1;
        int amount = -1, debit = -1, credit = -1, currency = -1, account = -1, reference = -1;
        for (int i = 0; i < headings.size(); i++) {
            String heading = headings.get(i).toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
            int currentDateScore = heading.startsWith("TRANSACTIONDATE") || heading.startsWith("TRANSDATE")
                    || heading.startsWith("TXNDATE") ? 3
                    : Set.of("DATE", "POSTED", "POSTEDDATE").contains(heading) ? 2 : 0;
            if (currentDateScore > dateScore) { date = i; dateScore = currentDateScore; }
            int currentDescriptionScore = heading.contains("DESCRIPTION") || heading.contains("PARTICULAR")
                    || heading.contains("NARRATION") || heading.equals("DETAILS") ? 3
                    : Set.of("MERCHANT", "PAYEE", "BENEFICIARY").contains(heading) ? 2 : 0;
            if (currentDescriptionScore > descriptionScore) { description = i; descriptionScore = currentDescriptionScore; }
            if (heading.startsWith("WITHDRAW") || heading.equals("DEBIT") || heading.equals("DR")) debit = i;
            else if (heading.startsWith("DEPOSIT") || heading.equals("CREDIT") || heading.equals("CR")) credit = i;
            else if (Set.of("AMOUNT", "SIGNEDAMOUNT", "TOTAL").contains(heading)) amount = i;
            if (currency < 0 && Set.of("CURRENCY", "CCY", "ISO", "ISOCURRENCY").contains(heading)) currency = i;
            if (account < 0 && Set.of("ACCOUNT", "ACCOUNTID", "WALLET", "CARD").contains(heading)) account = i;
            if (reference < 0 && (heading.contains("REFERENCE") || heading.startsWith("REF")
                    || heading.contains("CHQ") || heading.contains("CHEQUE") || heading.equals("UTR"))) reference = i;
        }
        if (date < 0 || description < 0 || (debit < 0 || credit < 0) && amount < 0) return null;
        if (debit >= 0 && credit >= 0) amount = -1;
        else { debit = -1; credit = -1; }
        return new AutoMapping(date, description, amount, debit, credit, currency, account, reference);
    }

    private static String inferDatePattern(String value) {
        String date = value.strip();
        String pattern = date.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") ? "uuuu-MM-dd"
                : date.matches("[0-9]{1,2}-[A-Za-z]{3}-[0-9]{2}") ? "dd-MMM-yy"
                : date.matches("[0-9]{1,2}-[A-Za-z]{3}-[0-9]{4}") ? "dd-MMM-uuuu"
                : date.matches("[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}") ? "d/M/uuuu"
                : date.matches("[0-9]{1,2}-[0-9]{1,2}-[0-9]{4}") ? "dd-MM-uuuu"
                : date.matches("[0-9]{1,2} [A-Za-z]{3} [0-9]{4}") ? "dd MMM uuuu" : null;
        if (pattern == null) return null;
        try {
            LocalDate.parse(date, mappedDateFormatter(pattern));
            return pattern;
        } catch (java.time.DateTimeException exception) {
            return null;
        }
    }

    private static DateTimeFormatter mappedDateFormatter(String pattern) {
        if (pattern.equals("dd-MMM-yy")) {
            return new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("dd-MMM-")
                    .appendValueReduced(ChronoField.YEAR, 2, 2, 2000).toFormatter(Locale.ENGLISH)
                    .withResolverStyle(ResolverStyle.STRICT);
        }
        return DateTimeFormatter.ofPattern(pattern, Locale.ENGLISH).withResolverStyle(ResolverStyle.STRICT);
    }

    private record AutoMapping(int dateColumn, int descriptionColumn, int amountColumn, int debitColumn,
                               int creditColumn, int currencyColumn, int accountColumn, int referenceColumn) {}

    private static BigDecimal mappedSplit(String debitText, String creditText) {
        BigDecimal debit = debitText.isBlank() ? BigDecimal.ZERO : amount(debitText);
        BigDecimal credit = creditText.isBlank() ? BigDecimal.ZERO : amount(creditText);
        if (debit.signum() < 0 || credit.signum() < 0 || (debit.signum() != 0 && credit.signum() != 0))
            throw new IllegalArgumentException();
        return credit.subtract(debit);
    }

    public static Import read(byte[] bytes, List<String> manualHeader) {
        if (bytes.length == 0 || bytes.length > MAX_BYTES) throw new IllegalArgumentException("invalid_file_size");
        String content;
        try {
            content = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException exception) {
            throw new IllegalArgumentException("invalid_utf8");
        }
        if (content.codePoints().anyMatch(c -> Character.isISOControl(c) && c != '\r' && c != '\n' && c != '\t')) {
            throw new IllegalArgumentException("unsupported_content");
        }
        List<LogicalRow> lines = logicalRows(content.replaceFirst("^\uFEFF", ""));
        if (lines.isEmpty()) throw new IllegalArgumentException("unsupported_header");
        int headerIndex = -1;
        for (int i = 0; i < Math.min(40, lines.size()); i++) {
            try {
                List<String> candidate = columns(lines.get(i).text());
                if (Arrays.stream(Profile.values()).anyMatch(p -> p.header.equals(candidate))
                        || (manualHeader != null && candidate.size() == manualHeader.size())) {
                    headerIndex = i;
                    break;
                }
            } catch (IllegalArgumentException ignored) { }
        }
        if (headerIndex < 0) return readAutoMapped(bytes);
        List<String> header = columns(lines.get(headerIndex).text());
        Profile profile = Arrays.stream(Profile.values()).filter(p -> p.header.equals(header)).findFirst().orElse(null);
        if (profile == null) {
            if (manualHeader == null || !Profile.SIGNED.header.equals(manualHeader)
                    || header.size() != manualHeader.size()) return readAutoMapped(bytes);
            profile = Profile.SIGNED;
        }
        if (lines.size() - headerIndex > 10002) throw new IllegalArgumentException("too_many_rows");
        List<Transaction> transactions = new ArrayList<>();
        List<Warning> warnings = new ArrayList<>();
        record BalanceKey(String account, Currency currency) {}
        record Balance(LocalDate date, BigDecimal amount) {}
        Map<BalanceKey, Balance> balances = new HashMap<>();
        String source = UUID.randomUUID().toString();
        for (int i = headerIndex + 1; i < lines.size(); i++) {
            if (lines.get(i).text().isBlank()) continue;
            int row = lines.get(i).number();
            try {
                List<String> values = columns(lines.get(i).text());
                if (values.size() != profile.header.size()) throw new IllegalArgumentException();
                LocalDate date = LocalDate.parse(values.get(0), profile.date);
                int offset = profile == Profile.SPLIT ? 1 : 0;
                BigDecimal signed = profile == Profile.SPLIT ? splitAmount(values) : amount(values.get(2));
                if (signed.signum() == 0) throw new IllegalArgumentException();
                Currency currency = Currency.getInstance(values.get(3 + offset));
                if (currency.getDefaultFractionDigits() < 0 || signed.stripTrailingZeros().scale() > currency.getDefaultFractionDigits()) {
                    throw new IllegalArgumentException();
                }
                String account = values.get(4 + offset);
                String merchant = values.get(1).strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
                if (account.isBlank() || merchant.isBlank()) throw new IllegalArgumentException();
                boolean ambiguous = merchant.matches("(paypal|stripe|razorpay)(?:[ *:]+.*)?");
                if (ambiguous) warnings.add(new Warning(row, "ambiguous_payment_merchant"));
                if (profile == Profile.BALANCE) {
                    BigDecimal current = amount(values.get(6));
                    Balance previous = balances.put(new BalanceKey(account, currency), new Balance(date, current));
                    if (previous != null && !date.isBefore(previous.date)
                            && previous.amount.add(signed).compareTo(current) != 0) {
                        warnings.add(new Warning(row, "balance_mismatch"));
                    }
                }
                transactions.add(new Transaction(source + ":" + row, row, date, account,
                        ALIASES.getOrDefault(merchant, merchant), ambiguous, currency, signed.abs(),
                        signed.signum() < 0 ? Direction.DEBIT : Direction.CREDIT, values.get(5 + offset)));
            } catch (IllegalArgumentException | java.time.DateTimeException exception) {
                warnings.add(new Warning(row, "rejected_row"));
                balances.clear();
            }
        }
        return new Import(transactions, warnings, transactions.stream().map(Transaction::date).min(LocalDate::compareTo).orElse(null),
                transactions.stream().map(Transaction::date).max(LocalDate::compareTo).orElse(null), sourceId(bytes));
    }

    private static BigDecimal splitAmount(List<String> values) {
        BigDecimal debit = values.get(2).isBlank() ? BigDecimal.ZERO : amount(values.get(2));
        BigDecimal credit = values.get(3).isBlank() ? BigDecimal.ZERO : amount(values.get(3));
        if (debit.signum() < 0 || credit.signum() < 0 || (debit.signum() != 0 && credit.signum() != 0)) {
            throw new IllegalArgumentException();
        }
        return credit.subtract(debit);
    }

    private static BigDecimal amount(String value) {
        if (value.length() > 26 || !MONEY.matcher(value).matches()) throw new IllegalArgumentException();
        return new BigDecimal(value.replace(",", ""));
    }

    private record LogicalRow(int number, String text) {}

    private static List<LogicalRow> logicalRows(String content) {
        List<LogicalRow> rows = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean quoted = false;
        int line = 1;
        int start = 1;
        for (int i = 0; i < content.length(); i++) {
            char c = content.charAt(i);
            if (c == '"') {
                if (quoted && i + 1 < content.length() && content.charAt(i + 1) == '"') {
                    current.append(c).append(c);
                    i++;
                    continue;
                }
                quoted = !quoted;
            }
            if (!quoted && (c == '\n' || c == '\r')) {
                rows.add(new LogicalRow(start, current.toString()));
                current.setLength(0);
                if (c == '\r' && i + 1 < content.length() && content.charAt(i + 1) == '\n') i++;
                line++;
                start = line;
            } else {
                current.append(c);
                if (c == '\n' || c == '\r') line++;
            }
        }
        if (quoted) throw new IllegalArgumentException("invalid_csv");
        if (!current.isEmpty()) rows.add(new LogicalRow(start, current.toString()));
        return rows;
    }

    private static List<String> columns(String line) {
        return columns(line, ',');
    }

    private static List<String> columns(String line, char delimiter) {
        if (line.length() > 4096) throw new IllegalArgumentException("line_too_long");
        List<String> result = new ArrayList<>();
        int index = 0;
        do {
            if (result.size() == 32) throw new IllegalArgumentException("invalid_csv");
            if (index < line.length() && line.charAt(index) == '"') {
                StringBuilder value = new StringBuilder();
                index++;
                boolean closed = false;
                while (index < line.length()) {
                    char character = line.charAt(index++);
                    if (character == '"') {
                        if (index == line.length() || line.charAt(index) != '"') {
                            closed = true;
                            break;
                        }
                        index++;
                    }
                    value.append(character);
                }
                if (!closed) throw new IllegalArgumentException("invalid_csv");
                result.add(value.toString());
            } else {
                int start = index;
                while (index < line.length() && line.charAt(index) != delimiter) {
                    if (line.charAt(index++) == '"') throw new IllegalArgumentException("invalid_csv");
                }
                result.add(line.substring(start, index).strip());
            }
            if (index == line.length()) return result;
            if (line.charAt(index++) != delimiter) throw new IllegalArgumentException("invalid_csv");
        } while (true);
    }

    private static String sourceId(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
