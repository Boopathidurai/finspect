package dev.finspect.engine;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.io.RandomAccessReadBuffer;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;

import java.io.IOException;
import java.io.Writer;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoField;
import java.util.Comparator;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.regex.Pattern;

/** Local PDF adapter for two synthetic examples and a constrained columnar bank-table profile. */
public final class PdfStatementReader {
    public static final int MAX_PAGES = 10;
    private static final int MAX_EXTRACTED_CHARS = 250_000;
    private static final int MAX_ROWS = 5_000;
    private static final DateTimeFormatter BANK_DATE = new DateTimeFormatterBuilder().parseCaseInsensitive()
            .appendPattern("dd-MMM-").appendValueReduced(ChronoField.YEAR, 2, 2, 2000)
            .toFormatter(Locale.ENGLISH);
    private static final DateTimeFormatter BANK_NUMERIC_DATE = DateTimeFormatter.ofPattern("d/M/uuuu", Locale.ROOT)
            .withResolverStyle(ResolverStyle.STRICT);
    private static final Pattern MONEY = Pattern.compile("(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?");
    private static final Pattern MONEY_PREFIX = Pattern.compile("^((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?)");
    private static final String BANK_HEADER = "DATE | DESCRIPTION | DEBIT | CREDIT | CURRENCY | ACCOUNT | REFERENCE";
    private static final String CARD_HEADER = "POSTED | MERCHANT | TOTAL | ISO | CARD | ID";

    private PdfStatementReader() {}

    public static Statement.Import read(byte[] bytes) {
        if (bytes == null || bytes.length == 0 || bytes.length > Statement.MAX_BYTES) {
            throw new IllegalArgumentException("invalid_file_size");
        }
        if (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D'
                || bytes[3] != 'F' || bytes[4] != '-') {
            throw new IllegalArgumentException("invalid_pdf");
        }

        try (RandomAccessReadBuffer source = new RandomAccessReadBuffer(bytes);
             PDDocument document = Loader.loadPDF(source, IOUtils.createMemoryOnlyStreamCache())) {
            if (document.isEncrypted() || document.getNumberOfPages() < 1 || document.getNumberOfPages() > MAX_PAGES) {
                throw new IllegalArgumentException("unsupported_pdf");
            }
            PositionStripper stripper = new PositionStripper();
            stripper.setSortByPosition(true);
            stripper.setPageEnd("\n");
            stripper.setStartPage(1);
            stripper.setEndPage(document.getNumberOfPages());
            CappedWriter output = new CappedWriter(MAX_EXTRACTED_CHARS);
            stripper.writeText(document, output);
            String extracted = output.toString();
            try {
                return parseDelimitedLayout(extracted);
            } catch (IllegalArgumentException exception) {
                if (!"unsupported_pdf_layout".equals(exception.getMessage())) throw exception;
                return parseColumnarBankLayout(stripper.glyphs(), document);
            }
        } catch (IOException | RuntimeException exception) {
            if (exception instanceof IllegalArgumentException argument) throw argument;
            throw new IllegalArgumentException("invalid_pdf");
        }
    }

    private static Statement.Import parseDelimitedLayout(String text) {
        List<String> lines = text.lines().map(String::strip).filter(line -> !line.isEmpty()).toList();
        int headerIndex = -1;
        boolean bank = false;
        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            if (line.equals(BANK_HEADER)) { headerIndex = i; bank = true; break; }
            if (line.equals(CARD_HEADER)) { headerIndex = i; break; }
        }
        if (headerIndex < 0) throw new IllegalArgumentException("unsupported_pdf_layout");
        List<String> csv = new ArrayList<>();
        csv.add(bank
                ? "date,description,debit,credit,currency,account,reference"
                : "posted,merchant,total,iso,card,id");
        for (int i = headerIndex + 1; i < lines.size(); i++) {
            String line = lines.get(i);
            String[] fields = line.split("\\s*\\|\\s*", -1);
            int expected = bank ? 7 : 6;
            if (fields.length != expected || csv.size() > MAX_ROWS) {
                throw new IllegalArgumentException("unsupported_pdf_layout");
            }
            csv.add(fieldsToCsv(fields));
        }
        if (csv.size() == 1) throw new IllegalArgumentException("empty_pdf_statement");
        return Statement.read(String.join("\n", csv).getBytes(StandardCharsets.UTF_8), null);
    }

    private static Statement.Import parseColumnarBankLayout(List<Glyph> glyphs, PDDocument document) {
        List<PdfLine> allLines = groupLines(glyphs);
        List<String> csv = new ArrayList<>();
        csv.add("date,description,amount,currency,account,reference,balance");
        BankRow[] active = {null};
        Columns previousColumns = null;
        int parsedRows = 0;

        for (int pageIndex = 0; pageIndex < document.getNumberOfPages(); pageIndex++) {
            int pageNumber = pageIndex + 1;
            List<PdfLine> pageLines = allLines.stream().filter(line -> line.page() == pageNumber).toList();
            PDPage page = document.getPage(pageIndex);
            Columns columns = findColumns(pageLines, page.getMediaBox().getHeight());
            float skipThroughY = -1;
            if (columns != null) {
                previousColumns = columns;
                skipThroughY = columns.headerBottomY();
            } else if (previousColumns == null) {
                continue;
            } else {
                columns = previousColumns;
            }

            for (PdfLine line : pageLines) {
                if (line.y() <= skipThroughY) continue;
                String[] cells = cells(line, columns.anchors());
                if (looksLikeBankDateStart(cells[columns.dateIndex()])) {
                    parsedRows = flushBankRow(active[0], csv, parsedRows);
                    active[0] = new BankRow(columns);
                }
                if (active[0] != null) active[0].append(cells);
            }
        }
        parsedRows = flushBankRow(active[0], csv, parsedRows);
        if (parsedRows == 0) throw new IllegalArgumentException("unsupported_pdf_layout");
        return Statement.read(String.join("\n", csv).getBytes(StandardCharsets.UTF_8), null);
    }

    private static int flushBankRow(BankRow row, List<String> csv, int rows) {
        if (row == null) return rows;
        if (rows >= MAX_ROWS) throw new IllegalArgumentException("too_many_rows");
        LocalDate date = tryBankDate(row.value(row.columns.dateIndex()));
        if (date == null) throw new IllegalArgumentException("unsupported_pdf_layout");
        BigDecimal debit = money("debit", row.value(row.columns.withdrawalIndex()));
        BigDecimal credit = money("credit", row.value(row.columns.depositIndex()));
        BigDecimal balance = money("balance", row.value(row.columns.balanceIndex()));
        if (debit.signum() < 0 || credit.signum() < 0 || row.value(row.columns.descriptionIndex()).isBlank()) {
            throw new IllegalArgumentException("unsupported_pdf_layout");
        }
        BigDecimal signed = credit.subtract(debit);
        String[] fields = {date.toString(), clean(row.value(row.columns.descriptionIndex())), signed.toPlainString(), "INR",
                "local-bank-statement", clean(row.value(row.columns.referenceIndex())), balance.toPlainString()};
        csv.add(fieldsToCsv(fields));
        return rows + 1;
    }

    private static BigDecimal money(String field, String value) {
        String normalized = clean(value);
        if (!"balance".equals(field) && (normalized.isEmpty() || normalized.matches("[-–—]+")))
            return BigDecimal.ZERO;
        var amount = MONEY_PREFIX.matcher(normalized);
        if (!amount.lookingAt() || !MONEY.matcher(amount.group(1)).matches())
            throw new IllegalArgumentException("unsupported_pdf_layout");
        try {
            return new BigDecimal(amount.group(1).replace(",", ""));
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("unsupported_pdf_layout");
        }
    }

    private static LocalDate tryBankDate(String value) {
        String normalized = value.strip().replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
        if (normalized.matches("^[0-9]{1,2}[-/][A-Z]{3}[-/][0-9]{2}.*")) {
            try {
                String date = normalized.replaceFirst("^([0-9]{1,2}[-/][A-Z]{3}[-/][0-9]{2}).*$", "$1").replace('/', '-');
                return LocalDate.parse(date, BANK_DATE);
            } catch (DateTimeParseException exception) {
                throw new IllegalArgumentException("unsupported_pdf_layout");
            }
        }
        if (normalized.matches("^[0-9]{1,2}[./-][0-9]{1,2}[./-][0-9]{4}.*")) {
            try {
                String date = normalized.replaceFirst("^([0-9]{1,2}[./-][0-9]{1,2}[./-][0-9]{4}).*$", "$1")
                        .replace('.', '/').replace('-', '/');
                return LocalDate.parse(date, BANK_NUMERIC_DATE);
            } catch (DateTimeParseException exception) {
                throw new IllegalArgumentException("unsupported_pdf_layout");
            }
        }
        return null;
    }

    private static boolean looksLikeBankDateStart(String value) {
        String normalized = clean(value).replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
        return normalized.matches("[0-9]{1,2}[/.-][0-9]{0,2}([/.-][0-9]{0,4})?")
                || normalized.matches("[0-9]{1,2}-[A-Z]{0,3}(-[0-9]{0,2})?");
    }

    private static Columns findColumns(List<PdfLine> lines, float pageHeight) {
        for (int start = 0; start < lines.size(); start++) {
            PdfLine first = lines.get(start);
            if (first.y() > pageHeight * 0.68f) continue;
            Float[] semantic = new Float[8];
            float headerBottom = first.y();
            for (int index = start; index < lines.size() && lines.get(index).y() - first.y() <= 24; index++) {
                PdfLine line = lines.get(index);
                for (Word word : words(line)) {
                    String normalized = word.text().toUpperCase(Locale.ROOT).replaceAll("[^A-Z]", "");
                    int column = headerColumn(normalized);
                    if (column >= 0 && semantic[column] == null) {
                        semantic[column] = word.x();
                        headerBottom = Math.max(headerBottom, line.y());
                    }
                }
            }
            if (semantic[0] == null || semantic[3] == null || semantic[4] == null || semantic[5] == null
                    || semantic[6] == null || semantic[7] == null) {
                continue;
            }

            float[] anchors = Arrays.stream(semantic).filter(java.util.Objects::nonNull)
                    .mapToDouble(Float::doubleValue).collect(() -> new PositionArray(semantic.length),
                            PositionArray::add, PositionArray::combine).toArray();
            Arrays.sort(anchors);
            boolean ordered = true;
            for (int i = 1; i < anchors.length; i++) {
                if (anchors[i] - anchors[i - 1] < 18) ordered = false;
            }
            if (!ordered) {
                continue;
            }
            int dateIndex = indexOf(anchors, semantic[0]);
            int referenceIndex = indexOf(anchors, semantic[3]);
            int descriptionIndex = indexOf(anchors, semantic[4]);
            int withdrawalIndex = indexOf(anchors, semantic[5]);
            int depositIndex = indexOf(anchors, semantic[6]);
            int balanceIndex = indexOf(anchors, semantic[7]);
            return new Columns(anchors, dateIndex, referenceIndex, descriptionIndex, withdrawalIndex,
                    depositIndex, balanceIndex, headerBottom + 2.5f);
        }
        return null;
    }

    private static int indexOf(float[] values, float value) {
        for (int i = 0; i < values.length; i++) if (values[i] == value) return i;
        throw new IllegalArgumentException("unsupported_pdf_layout");
    }

    private static int headerColumn(String word) {
        if (word.equals("TRANS") || word.equals("TRAN") || word.equals("TXN") || word.equals("TRANSACTION")
                || word.equals("DATE")) return 0;
        if (word.equals("VALUE")) return 1;
        if (word.equals("BRANCH")) return 2;
        if (word.contains("REF") || word.contains("CHQ") || word.contains("CHEQUE")) return 3;
        if (word.contains("DESCRIPTION") || word.startsWith("PARTICULAR") || word.contains("NARR")) return 4;
        if (word.startsWith("WITHDRAW") || word.equals("DEBIT")) return 5;
        if (word.startsWith("DEPOSIT") || word.equals("CREDIT")) return 6;
        if (word.equals("BALANCE")) return 7;
        return -1;
    }

    private static final class PositionArray {
        private final float[] values;
        private int size;
        private PositionArray(int capacity) { values = new float[capacity]; }
        private void add(double value) { values[size++] = (float) value; }
        private void combine(PositionArray other) { for (int i = 0; i < other.size; i++) add(other.values[i]); }
        private float[] toArray() { return Arrays.copyOf(values, size); }
    }

    private static String clean(String value) {
        return value.strip().replaceAll("\\s+", " ");
    }

    private static List<Word> words(PdfLine line) {
        List<Glyph> glyphs = line.glyphs();
        List<Word> words = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        float start = 0;
        Glyph previous = null;
        for (Glyph glyph : glyphs) {
            String value = glyph.text();
            if (value.isBlank()) {
                if (!current.isEmpty()) {
                    words.add(new Word(current.toString(), start));
                    current.setLength(0);
                }
                previous = null;
                continue;
            }
            if (previous != null && glyph.x() - (previous.x() + previous.width()) > 2.25f && !current.isEmpty()) {
                words.add(new Word(current.toString(), start));
                current.setLength(0);
            }
            if (current.isEmpty()) start = glyph.x();
            current.append(value);
            previous = glyph;
        }
        if (!current.isEmpty()) words.add(new Word(current.toString(), start));
        return words;
    }

    private static String[] cells(PdfLine line, float[] anchors) {
        StringBuilder[] cells = new StringBuilder[anchors.length];
        Glyph[] previous = new Glyph[anchors.length];
        for (int i = 0; i < cells.length; i++) cells[i] = new StringBuilder();
        for (Glyph glyph : line.glyphs()) {
            int column = -1;
            for (int i = anchors.length - 1; i >= 0; i--) {
                if (glyph.x() >= anchors[i]) { column = i; break; }
            }
            if (column < 0) column = 0;
            String value = glyph.text();
            if (value.isBlank()) {
                if (!cells[column].isEmpty() && cells[column].charAt(cells[column].length() - 1) != ' ')
                    cells[column].append(' ');
                previous[column] = null;
                continue;
            }
            Glyph prior = previous[column];
            if (prior != null && glyph.x() - (prior.x() + prior.width()) > 2.25f
                    && cells[column].charAt(cells[column].length() - 1) != ' ') cells[column].append(' ');
            cells[column].append(value);
            previous[column] = glyph;
        }
        return Arrays.stream(cells).map(StringBuilder::toString).toArray(String[]::new);
    }

    private static List<PdfLine> groupLines(List<Glyph> glyphs) {
        List<Glyph> ordered = glyphs.stream().sorted(Comparator.comparingInt(Glyph::page)
                .thenComparingDouble(Glyph::y).thenComparingDouble(Glyph::x)).toList();
        List<PdfLine> lines = new ArrayList<>();
        for (Glyph glyph : ordered) {
            PdfLine line = lines.isEmpty() ? null : lines.getLast();
            if (line == null || line.page() != glyph.page() || Math.abs(line.y() - glyph.y()) > 2.0f) {
                lines.add(new PdfLine(glyph.page(), glyph.y(), new ArrayList<>(List.of(glyph))));
            } else {
                line.glyphs().add(glyph);
            }
        }
        return lines;
    }

    private record Glyph(int page, float x, float y, float width, String text) {}
    private record PdfLine(int page, float y, List<Glyph> glyphs) {}
    private record Word(String text, float x) {}
    private record Columns(float[] anchors, int dateIndex, int referenceIndex, int descriptionIndex,
                           int withdrawalIndex, int depositIndex, int balanceIndex, float headerBottomY) {}

    private static final class BankRow {
        private final Columns columns;
        private final StringBuilder[] values;

        private BankRow(Columns columns) {
            this.columns = columns;
            this.values = new StringBuilder[columns.anchors().length];
            for (int index = 0; index < values.length; index++) values[index] = new StringBuilder();
        }

        private void append(String[] cells) {
            for (int index = 0; index < values.length; index++) {
                String addition = clean(cells[index]);
                if (addition.isBlank()) continue;
                if (values[index].length() + addition.length() > MAX_EXTRACTED_CHARS)
                    throw new IllegalArgumentException("unsupported_pdf_layout");
                if (!values[index].isEmpty()) values[index].append(' ');
                values[index].append(addition);
            }
        }

        private String value(int index) { return values[index].toString(); }
    }

    private static final class PositionStripper extends PDFTextStripper {
        private final List<Glyph> extracted = new ArrayList<>();
        private int characters;

        private PositionStripper() throws IOException {}

        @Override
        protected void processTextPosition(TextPosition position) {
            super.processTextPosition(position);
            String text = position.getUnicode();
            if (text == null || text.isEmpty()) return;
            characters += text.length();
            if (characters > MAX_EXTRACTED_CHARS) throw new IllegalArgumentException("unsupported_pdf");
            extracted.add(new Glyph(getCurrentPageNo(), position.getXDirAdj(), position.getYDirAdj(),
                    position.getWidthDirAdj(), text));
        }

        private List<Glyph> glyphs() { return Collections.unmodifiableList(extracted); }
    }

    private static String fieldsToCsv(String[] fields) {
        return java.util.Arrays.stream(fields).map(value -> "\"" + value.replace("\"", "\"\"") + "\"")
                .collect(java.util.stream.Collectors.joining(","));
    }

    private static final class CappedWriter extends Writer {
        private final int maximum;
        private final StringBuilder content = new StringBuilder();

        private CappedWriter(int maximum) { this.maximum = maximum; }

        @Override public void write(char[] chars, int offset, int length) throws IOException {
            if (length < 0 || content.length() + length > maximum) throw new IOException("extracted_text_limit");
            content.append(chars, offset, length);
        }
        @Override public void flush() {}
        @Override public void close() {}
        @Override public String toString() { return content.toString(); }
    }
}
