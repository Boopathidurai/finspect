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
import java.time.format.ResolverStyle;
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

    private static final Pattern MONEY = Pattern.compile("[+-]?(?:[0-9]{1,16}|[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,2}(?:,[0-9]{2})+,[0-9]{3})(?:\\.[0-9]{1,4})?");
    private static final Map<String, String> ALIASES = Map.of("stream house", "Streamhouse", "streamhouse", "Streamhouse");

    private Statement() {}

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
        String[] lines = content.replaceFirst("^\uFEFF", "").split("\\R", -1);
        List<String> header = columns(lines[0]);
        Profile profile = Arrays.stream(Profile.values()).filter(p -> p.header.equals(header)).findFirst()
                .orElseGet(() -> {
                    if (manualHeader == null || !Profile.SIGNED.header.equals(manualHeader)
                            || header.size() != manualHeader.size()) throw new IllegalArgumentException("unsupported_header");
                    return Profile.SIGNED;
                });
        if (lines.length > 10002) throw new IllegalArgumentException("too_many_rows");
        List<Transaction> transactions = new ArrayList<>();
        List<Warning> warnings = new ArrayList<>();
        record BalanceKey(String account, Currency currency) {}
        record Balance(LocalDate date, BigDecimal amount) {}
        Map<BalanceKey, Balance> balances = new HashMap<>();
        String source = UUID.randomUUID().toString();
        for (int i = 1; i < lines.length; i++) {
            if (lines[i].isBlank()) continue;
            int row = i + 1;
            try {
                List<String> values = columns(lines[i]);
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

    private static List<String> columns(String line) {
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
                while (index < line.length() && line.charAt(index) != ',') {
                    if (line.charAt(index++) == '"') throw new IllegalArgumentException("invalid_csv");
                }
                result.add(line.substring(start, index).strip());
            }
            if (index == line.length()) return result;
            if (line.charAt(index++) != ',') throw new IllegalArgumentException("invalid_csv");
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
