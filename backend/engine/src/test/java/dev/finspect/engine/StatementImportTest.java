package dev.finspect.engine;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StatementImportTest {
    @Test
    void automaticallyMapsBankCsvWithPreambleAndQuotedMultilineDescriptions() {
        String csv = "Bank statement export\nGenerated locally\n"
                + "TRANS DATE,VALUE DATE,BRANCH,REF/CHQ.NO,DESCRIPTION,WITHDRAWS,DEPOSIT,BALANCE\n"
                + "01-JUN-24,01-JUN-24,33,synthetic-1,\"UPI credit\nwrapped detail\",0.00,270.00,13008.94\n"
                + "06-JUN-24,06-JUN-24,33,synthetic-2,\"Monthly media subscription\",50.00,0.00,12958.94\n";

        var imported = Statement.read(csv.getBytes(StandardCharsets.UTF_8), null);

        assertEquals(2, imported.transactions().size());
        assertEquals("2024-06-01", imported.transactions().getFirst().date().toString());
        assertEquals(Statement.Direction.CREDIT, imported.transactions().getFirst().direction());
        assertEquals("270.00", imported.transactions().getFirst().amount().toPlainString());
        assertTrue(imported.transactions().getFirst().merchant().contains("wrapped detail"));
        assertEquals("2024-06-06", imported.transactions().getLast().date().toString());
        assertEquals(Statement.Direction.DEBIT, imported.transactions().getLast().direction());
        assertEquals("50.00", imported.transactions().getLast().amount().toPlainString());
        assertEquals("synthetic-2", imported.transactions().getLast().reference());
    }

    @Test
    void automaticallyMapsSemicolonCsvAndIsoDates() {
        String csv = "date;merchant;amount;currency;account\n"
                + "2025-02-01;Example plan;-19.95;USD;demo\n";

        var imported = Statement.read(csv.getBytes(StandardCharsets.UTF_8), null);

        assertEquals(1, imported.transactions().size());
        assertEquals("19.95", imported.transactions().getFirst().amount().toPlainString());
        assertEquals(Statement.Direction.DEBIT, imported.transactions().getFirst().direction());
        assertEquals("USD", imported.transactions().getFirst().currency().getCurrencyCode());
    }
}
