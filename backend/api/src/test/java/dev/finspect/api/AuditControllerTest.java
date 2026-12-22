package dev.finspect.api;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import dev.finspect.engine.Statement;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class AuditControllerTest {
    @Test
    void acceptsExplicitGenericMappingOnlyInLocalMode() {
        var mapping = new Statement.Mapping(1, ";", "uuuu-MM-dd", 0, 1, 2, -1, -1, -1, -1, 3,
                "INR", "synthetic-account");
        var request = new AuditController.MappedCsv("When;Who;Signed;Ref\n2025-01-31;Plan;-20;A\n", mapping);
        var local = new AuditController(true, new SimpleMeterRegistry());
        var created = local.uploadMapped(request).getBody();
        assertNotNull(created);
        assertEquals(1, created.audit().accepted());
        var publicDemo = new AuditController(false, new SimpleMeterRegistry());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> publicDemo.uploadMapped(request)).getStatusCode());
    }

    @Test
    void combinesLocalStatementsAndSuppressesOverlappingImports() throws IOException {
        var controller = new AuditController(true, new SimpleMeterRegistry());
        String header = "date,description,amount,currency,account,reference\n";
        byte[] first = (header + "2025-01-31,Plan,-100,INR,synthetic,a\n"
                + "2025-02-28,Plan,-100,INR,synthetic,b\n").getBytes(StandardCharsets.UTF_8);
        byte[] overlap = (header + "2025-02-28,Plan,-100,INR,synthetic,b\n"
                + "2025-03-31,Plan,-100,INR,synthetic,c\n").getBytes(StandardCharsets.UTF_8);
        var created = controller.upload(new ByteArrayInputStream(first)).getBody();
        assertNotNull(created);
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> controller.appendCsv(created.audit().id(), "Bearer wrong", new ByteArrayInputStream(overlap))).getStatusCode());
        var combined = controller.appendCsv(created.audit().id(), "Bearer " + created.token(),
                new ByteArrayInputStream(overlap)).getBody();
        assertNotNull(combined);
        assertEquals(3, combined.accepted());
        assertEquals(2, combined.importCount());
        assertEquals(1, combined.suppressedImports());
        assertEquals("MONTHLY", combined.series().getFirst().cadence());
    }

    @Test
    void isolatesCasesAndKeepsPublicImportDisabled() {
        var metrics = new SimpleMeterRegistry();
        var controller = new AuditController(false, metrics);
        var response = controller.sample();
        var created = response.getBody();
        assertNotNull(created);
        assertEquals("no-store", response.getHeaders().getCacheControl());
        assertEquals(2, created.audit().findings().size());
        assertEquals(1, metrics.counter("finspect.import.attempts").count());
        var other = controller.sample().getBody();
        assertNotNull(other);
        var unavailable = assertThrows(ResponseStatusException.class,
                () -> controller.get(created.audit().id(), "Bearer " + other.token()));
        assertEquals(HttpStatus.NOT_FOUND, unavailable.getStatusCode());
        var id = created.audit().findings().getFirst().id();
        var updated = controller.decide(created.audit().id(), "Bearer " + created.token(),
                new AuditController.Decision(id, AuditController.Status.REVIEWED)).getBody();
        assertNotNull(updated);
        assertEquals(AuditController.Status.REVIEWED, updated.statuses().get(id));
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> controller.wipe(created.audit().id(), "Bearer " + other.token())).getStatusCode());
        assertEquals(HttpStatus.NO_CONTENT, controller.wipe(created.audit().id(), "Bearer " + created.token()).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> controller.get(created.audit().id(), "Bearer " + created.token())).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> controller.upload(new ByteArrayInputStream(new byte[0]))).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> controller.uploadPdf(new ByteArrayInputStream(new byte[0]))).getStatusCode());
    }

    @Test
    void recordsFailureWithoutEchoingInvalidContent() {
        var metrics = new SimpleMeterRegistry();
        var controller = new AuditController(true, metrics);
        var error = assertThrows(ResponseStatusException.class,
                () -> controller.upload(new ByteArrayInputStream("synthetic-private-marker".getBytes())));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        assertFalse(error.getMessage().contains("synthetic-private-marker"));
        assertEquals(1, metrics.counter("finspect.import.failures").count());
    }

    @Test
    void acceptsSupportedPdfOnlyInExplicitLocalMode() throws IOException {
        var controller = new AuditController(true, new SimpleMeterRegistry());
        var response = controller.uploadPdf(new ByteArrayInputStream(syntheticPdf()));
        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().audit().accepted());
        assertEquals("prototype merchant", response.getBody().audit().sources().getFirst().merchant());
    }

    private static byte[] syntheticPdf() throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                content.newLineAtOffset(30, 760);
                content.showText("DATE | DESCRIPTION | DEBIT | CREDIT | CURRENCY | ACCOUNT | REFERENCE");
                content.newLineAtOffset(0, -16);
                content.showText("05-02-2025 | Prototype Merchant | 20.00 |  | INR | synthetic | row1");
                content.endText();
            }
            document.save(bytes);
            return bytes.toByteArray();
        }
    }
}
