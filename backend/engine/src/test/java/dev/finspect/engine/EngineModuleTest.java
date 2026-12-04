package dev.finspect.engine;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class EngineModuleTest {
    @Test
    void exposesItsModuleIdentity() {
        assertEquals("finspect-engine", EngineModule.name());
    }
}
