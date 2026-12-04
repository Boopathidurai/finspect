package dev.finspect.api;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;

import static org.junit.jupiter.api.Assertions.*;

class AuditControllerTest {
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
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class,
                () -> controller.upload(new ByteArrayInputStream(new byte[0]))).getStatusCode());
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
}
