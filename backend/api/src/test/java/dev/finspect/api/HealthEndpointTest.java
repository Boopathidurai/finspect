package dev.finspect.api;

import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.GetMapping;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

class HealthEndpointTest {
    @Test
    void healthControllerExposesFixedServiceAndEngineStatusAtHealthPath() throws NoSuchMethodException {
        var controller = new HealthController();
        var mapping = HealthController.class.getMethod("health").getAnnotation(GetMapping.class);

        assertArrayEquals(new String[]{"/health"}, mapping.value());
        assertEquals("ok", controller.health().get("status"));
        assertEquals("finspect-engine", controller.health().get("engine"));
    }
}
