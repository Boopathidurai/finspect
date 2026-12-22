package dev.finspect.api;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class LocalAccountsTest {
    private static final String PASSWORD = "correct-horse-battery-12";

    @Test
    void registerLoginReadUpdateAndLogoutAccount() {
        LocalAccounts accounts = new LocalAccounts();
        LocalAccounts.Session registered = accounts.register("Boopathi", "boopathi@example.test", PASSWORD);
        assertEquals("Boopathi", registered.profile().name());
        assertEquals("boopathi@example.test", accounts.profile("Bearer " + registered.token()).email());

        LocalAccounts.Session loggedIn = accounts.login("BOOPATHI@example.test", PASSWORD);
        assertNotEquals(registered.token(), loggedIn.token());
        var updated = accounts.updateProfile("Bearer " + loggedIn.token(), "Boopathi D", "new@example.test");
        assertEquals("new@example.test", updated.email());
        assertEquals("new@example.test", accounts.profile("Bearer " + loggedIn.token()).email());

        accounts.logout("Bearer " + loggedIn.token());
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> accounts.profile("Bearer " + loggedIn.token())).getStatusCode().value());
    }

    @Test
    void rejectsDuplicateEmailShortPasswordAndInvalidLogin() {
        LocalAccounts accounts = new LocalAccounts();
        accounts.register("Boopathi", "boopathi@example.test", PASSWORD);
        assertEquals(409, assertThrows(ResponseStatusException.class,
                () -> accounts.register("Another", "BOOPATHI@example.test", PASSWORD)).getStatusCode().value());
        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> accounts.register("Another", "other@example.test", "short")).getStatusCode().value());
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> accounts.login("boopathi@example.test", "wrong-password-value")).getStatusCode().value());
    }
}
