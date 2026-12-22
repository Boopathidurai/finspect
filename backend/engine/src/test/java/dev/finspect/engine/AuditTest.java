package dev.finspect.engine;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AuditTest {
    @Test
    void exercisesSyntheticScenarios() {
        EngineCheck.main(new String[0]);
    }

    @Test
    void checkedInSyntheticProfilesStayReadable() throws IOException {
        var root = Path.of("datasets/synthetic");
        if (!Files.isDirectory(root)) root = Path.of("../../datasets/synthetic");
        for (var fixture : Map.of("signed", 4, "card", 1, "wallet", 1, "split", 2, "balance", 2).entrySet()) {
            var bytes = Files.readAllBytes(root.resolve(fixture.getKey() + ".csv"));
            var parsed = Statement.read(bytes, null);
            assertEquals(fixture.getValue().intValue(), parsed.transactions().size(), fixture.getKey());
            assertEquals(0, parsed.warnings().size(), fixture.getKey());
        }
        var bankStyle = Statement.read(Files.readAllBytes(root.resolve("bank-style-preamble.csv")), null);
        assertEquals(6, bankStyle.transactions().size());
        assertEquals(10, bankStyle.transactions().getLast().row());
    }
}
