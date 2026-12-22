package dev.finspect.engine;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PdfStatementReaderTest {
    @Test
    void readsSyntheticBankTextLayoutWithExactDebitAndCredit() throws Exception {
        var imported = PdfStatementReader.read(pdf(List.of(
                "FinSpect Synthetic Bank Layout v1",
                "DATE | DESCRIPTION | DEBIT | CREDIT | CURRENCY | ACCOUNT | REFERENCE",
                "05-02-2025 | Stream House | 1299.50 |  | INR | account-a | r1",
                "06-02-2025 | Refund |  | 50.25 | INR | account-a | r2")));

        assertEquals(2, imported.transactions().size());
        assertEquals("1299.50", imported.transactions().get(0).amount().toPlainString());
        assertEquals(Statement.Direction.DEBIT, imported.transactions().get(0).direction());
        assertEquals("50.25", imported.transactions().get(1).amount().toPlainString());
        assertEquals(Statement.Direction.CREDIT, imported.transactions().get(1).direction());
    }

    @Test
    void supportsOneLayoutAcrossMultiplePages() throws Exception {
        var imported = PdfStatementReader.read(twoPagePdf());
        assertEquals(2, imported.transactions().size());
        assertEquals("second", imported.transactions().getLast().reference());
    }

    @Test
    void readsSyntheticCardTextLayoutAndStrictlyRejectsUnknownOrScannedPdfs() throws Exception {
        var imported = PdfStatementReader.read(pdf(List.of(
                "FinSpect Synthetic Card Layout v1",
                "POSTED | MERCHANT | TOTAL | ISO | CARD | ID",
                "02/05/2025 | Cloud Desk | -499.00 | INR | card-a | x1")));
        assertEquals(1, imported.transactions().size());
        assertEquals("499.00", imported.transactions().getFirst().amount().toPlainString());
        assertEquals(Statement.Direction.DEBIT, imported.transactions().getFirst().direction());

        assertEquals("unsupported_pdf_layout", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read(pdf(List.of("unrecognized statement text")))).getMessage());
        assertEquals("empty_pdf_statement", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read(pdf(List.of("DATE | DESCRIPTION | DEBIT | CREDIT | CURRENCY | ACCOUNT | REFERENCE")))).getMessage());
        assertEquals("unsupported_pdf_layout", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read(pdfPages(1))).getMessage());
    }

    @Test
    void readsSyntheticColumnarBankStatementWithWrappedDescriptionsAcrossPages() throws Exception {
        var imported = PdfStatementReader.read(columnarBankPdf());

        assertEquals(3, imported.transactions().size());
        var debit = imported.transactions().getFirst();
        assertEquals("2023-07-27", debit.date().toString());
        assertEquals("50.00", debit.amount().toPlainString());
        assertEquals(Statement.Direction.DEBIT, debit.direction());
        assertEquals("320805283078", debit.reference());
        assertTrue(debit.merchant().contains("coffee shop"));
        var credit = imported.transactions().get(1);
        assertEquals("20.00", credit.amount().toPlainString());
        assertEquals(Statement.Direction.CREDIT, credit.direction());
        assertTrue(imported.warnings().stream().noneMatch(warning -> warning.code().equals("balance_mismatch")));
    }

    @Test
    void readsSixColumnBankTableWithSplitTxnDateHeaderAndNumericDates() throws Exception {
        var imported = PdfStatementReader.read(sixColumnBankPdf());

        assertEquals(2, imported.transactions().size());
        var debit = imported.transactions().getFirst();
        assertEquals("2025-02-03", debit.date().toString());
        assertEquals("100.00", debit.amount().toPlainString());
        assertEquals(Statement.Direction.DEBIT, debit.direction());
        assertEquals("REF100", debit.reference());
        assertTrue(debit.merchant().contains("monthly subscription"));
        var credit = imported.transactions().getLast();
        assertEquals("2025-02-12", credit.date().toString());
        assertEquals("100.00", credit.amount().toPlainString());
        assertEquals(Statement.Direction.CREDIT, credit.direction());
        assertTrue(imported.warnings().stream().noneMatch(warning -> warning.code().equals("balance_mismatch")));
    }

    @Test
    void enforcesPdfPageLimitAndSignature() throws Exception {
        assertEquals("invalid_pdf", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read("not a pdf".getBytes())).getMessage());
        assertEquals("invalid_file_size", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read(new byte[Statement.MAX_BYTES + 1])).getMessage());
        assertEquals("unsupported_pdf", assertThrows(IllegalArgumentException.class,
                () -> PdfStatementReader.read(pdfPages(PdfStatementReader.MAX_PAGES + 1))).getMessage());
    }

    private static byte[] pdf(List<String> lines) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                content.newLineAtOffset(30, 760);
                for (String line : lines) {
                    content.showText(line);
                    content.newLineAtOffset(0, -16);
                }
                content.endText();
            }
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static byte[] pdfPages(int pages) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            for (int i = 0; i < pages; i++) document.addPage(new PDPage());
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static byte[] twoPagePdf() throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            writePage(document, List.of("DATE | DESCRIPTION | DEBIT | CREDIT | CURRENCY | ACCOUNT | REFERENCE",
                    "05-02-2025 | Merchant One | 10.00 |  | INR | account-a | first"));
            writePage(document, List.of("06-02-2025 | Merchant Two | 20.00 |  | INR | account-a | second"));
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static byte[] columnarBankPdf() throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            writeColumnarPage(document, List.of(
                    new String[]{"TRANS DATE", "VALUE DATE", "BRANCH", "REF/CHQ.NO", "DESCRIPTION", "WITHDRAWS", "DEPOSIT", "BALANCE"},
                    new String[]{"27-JUL-23", "27-JUL-23", "33", "320805283078", "UPI/DR/320805283078/", "50.00", "0.00", "7,368.94"},
                    new String[]{"", "", "", "", "Coffee Shop subscription", "", "", ""},
                    new String[]{"30-JUL-23", "30-JUL-23", "33", "321122643629", "UPI/CR/321122643629/Refund", "0.00", "20.00", "7,388.94"}));
            writeColumnarPage(document, List.of(
                    new String[]{"TRANS DATE", "VALUE DATE", "BRANCH", "REF/CHQ.NO", "DESCRIPTION", "WITHDRAWS", "DEPOSIT", "BALANCE"},
                    new String[]{"01-AUG-23", "01-AUG-23", "33", "", "Interest credit", "0.00", "30.00", "7,418.94 CR"}));
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static byte[] sixColumnBankPdf() throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(new org.apache.pdfbox.pdmodel.common.PDRectangle(595, 842));
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
                draw(content, 112, 750, "BRANCH");
                draw(content, 170, 620, "VALUE");
                draw(content, 347, 620, "BALANCE");
                draw(content, 51, 482, "Transaction");
                draw(content, 58, 453, "Txn");
                draw(content, 58, 440, "Date");
                draw(content, 100, 446, "Particulars");
                draw(content, 157, 446, "Narration");
                draw(content, 251, 446, "Ref/Chq");
                draw(content, 333, 446, "Withdrawal");
                draw(content, 417, 446, "Deposit");
                draw(content, 486, 446, "Balance");
                draw(content, 51, 390, "03/");
                draw(content, 100, 390, "Monthly");
                draw(content, 157, 390, "subscription");
                draw(content, 251, 390, "REF100");
                draw(content, 333, 390, "100.00");
                draw(content, 417, 390, "-");
                draw(content, 486, 390, "900.00");
                draw(content, 51, 378, "02/2025 11:01:15");
                draw(content, 51, 362, "12/02/2025");
                draw(content, 100, 362, "Salary");
                draw(content, 251, 362, "REF200");
                draw(content, 333, 362, "0.00");
                draw(content, 417, 362, "100.00");
                draw(content, 486, 362, "1,000.00");
            }
            document.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static void draw(PDPageContentStream content, float x, float y, String text) throws IOException {
        content.beginText();
        content.newLineAtOffset(x, y);
        content.showText(text);
        content.endText();
    }

    private static void writeColumnarPage(PDDocument document, List<String[]> rows) throws IOException {
        PDPage page = new PDPage(new org.apache.pdfbox.pdmodel.common.PDRectangle(792, 612));
        document.addPage(page);
        float[] x = {30, 112, 194, 266, 376, 535, 630, 710};
        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            content.beginText();
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
            content.newLineAtOffset(30, 590);
            content.showText("BRANCH : SYNTHETIC METADATA");
            content.endText();
            for (int row = 0; row < rows.size(); row++) {
                float y = 560 - row * 30;
                for (int column = 0; column < rows.get(row).length; column++) {
                    if (rows.get(row)[column].isBlank()) continue;
                    content.beginText();
                    content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
                    content.newLineAtOffset(x[column], y);
                    content.showText(rows.get(row)[column]);
                    content.endText();
                }
            }
        }
    }

    private static void writePage(PDDocument document, List<String> lines) throws IOException {
        PDPage page = new PDPage();
        document.addPage(page);
        try (PDPageContentStream content = new PDPageContentStream(document, page)) {
            content.beginText();
            content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
            content.newLineAtOffset(30, 760);
            for (String line : lines) {
                content.showText(line);
                content.newLineAtOffset(0, -16);
            }
            content.endText();
        }
    }
}
