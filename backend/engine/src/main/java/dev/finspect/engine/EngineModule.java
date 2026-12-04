package dev.finspect.engine;

/** Identifies the standalone engine module without introducing framework dependencies. */
public final class EngineModule {
    private EngineModule() {
    }

    public static String name() {
        return "finspect-engine";
    }
}
