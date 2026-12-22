package dev.finspect.api;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class LocalAccounts {
    public record Profile(String name, String email) {}
    public record Session(String token, Profile profile) {}
    public record ResetChallenge(String code) {}
    private record Account(Profile profile, byte[] salt, byte[] passwordHash) {}
    private record Login(String email, Instant expires) {}
    private record Recovery(String email, Instant expires) {}

    private static final int ITERATIONS = 120_000;
    private static final int HASH_BITS = 256;
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]{1,64}@[^\\s@.]+(?:\\.[^\\s@.]+)+$");
    private static final SecureRandom RANDOM = new SecureRandom();
    private final JdbcTemplate jdbc;
    private final Map<String, Login> sessions = new HashMap<>();
    private final Map<String, Recovery> recoveryCodes = new HashMap<>();

    @Autowired
    public LocalAccounts(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        jdbc.execute("CREATE TABLE IF NOT EXISTS finspect_accounts ("
                + "email VARCHAR(254) PRIMARY KEY, display_name VARCHAR(80) NOT NULL, "
                + "salt VARBINARY(16) NOT NULL, password_hash VARBINARY(32) NOT NULL)");
    }

    /** Isolated H2 database for direct service-level tests. The application uses configured file-backed H2. */
    public LocalAccounts() {
        this(testDatabase());
    }

    private static JdbcTemplate testDatabase() {
        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("org.h2.Driver");
        dataSource.setUrl("jdbc:h2:mem:finspect-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1");
        dataSource.setUsername("sa");
        dataSource.setPassword("");
        return new JdbcTemplate(dataSource);
    }

    public synchronized Session register(String name, String email, String password) {
        String cleanName = name == null ? "" : name.strip();
        String cleanEmail = normalizeEmail(email);
        if (cleanName.isBlank() || cleanName.length() > 80 || !EMAIL.matcher(cleanEmail).matches()
                || password == null || password.length() < 12 || password.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_registration");
        }
        if (findAccount(cleanEmail) != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "email_unavailable");
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        Account account = new Account(new Profile(cleanName, cleanEmail), salt, hash(password, salt));
        jdbc.update("INSERT INTO finspect_accounts(email, display_name, salt, password_hash) VALUES (?, ?, ?, ?)",
                cleanEmail, cleanName, salt, account.passwordHash());
        return issue(account.profile());
    }

    public synchronized Session login(String email, String password) {
        String cleanEmail = normalizeEmail(email);
        Account account = findAccount(cleanEmail);
        if (account == null || password == null || !MessageDigest.isEqual(account.passwordHash(), hash(password, account.salt()))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "authentication_failed");
        }
        return issue(account.profile());
    }

    /** Starts the local recovery flow. The code is shown in the UI because this local MVP has no mail provider. */
    public synchronized ResetChallenge requestPasswordReset(String email) {
        String cleanEmail = normalizeEmail(email);
        byte[] bytes = new byte[4];
        RANDOM.nextBytes(bytes);
        int number = ((bytes[0] & 0xff) << 24 | (bytes[1] & 0xff) << 16
                | (bytes[2] & 0xff) << 8 | (bytes[3] & 0xff)) & 0x7fffffff;
        String code = String.format(java.util.Locale.ROOT, "%06d", number % 1_000_000);
        if (findAccount(cleanEmail) != null) {
            recoveryCodes.entrySet().removeIf(entry -> entry.getValue().email().equals(cleanEmail));
            recoveryCodes.put(code, new Recovery(cleanEmail, Instant.now().plusSeconds(10 * 60)));
        }
        return new ResetChallenge(code);
    }

    public synchronized void resetPassword(String email, String code, String newPassword) {
        String cleanEmail = normalizeEmail(email);
        Recovery recovery = code == null ? null : recoveryCodes.get(code);
        if (recovery == null || !recovery.email().equals(cleanEmail) || !recovery.expires().isAfter(Instant.now())
                || newPassword == null || newPassword.length() < 12 || newPassword.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "recovery_unavailable");
        }
        Account current = findAccount(cleanEmail);
        if (current == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "recovery_unavailable");
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        jdbc.update("UPDATE finspect_accounts SET salt = ?, password_hash = ? WHERE email = ?",
                salt, hash(newPassword, salt), cleanEmail);
        sessions.entrySet().removeIf(entry -> entry.getValue().email().equals(cleanEmail));
        recoveryCodes.remove(code);
    }

    public synchronized Profile profile(String authorization) {
        return findAccount(requireEmail(authorization)).profile();
    }

    public synchronized boolean isAuthenticated(String authorization) {
        try {
            requireEmail(authorization);
            return true;
        } catch (ResponseStatusException exception) {
            return false;
        }
    }

    public synchronized Profile updateProfile(String authorization, String name, String email) {
        String currentEmail = requireEmail(authorization);
        String cleanName = name == null ? "" : name.strip();
        String cleanEmail = normalizeEmail(email);
        if (cleanName.isBlank() || cleanName.length() > 80 || !EMAIL.matcher(cleanEmail).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid_profile");
        }
        if (!currentEmail.equals(cleanEmail) && findAccount(cleanEmail) != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "email_unavailable");
        }
        jdbc.update("UPDATE finspect_accounts SET email = ?, display_name = ? WHERE email = ?",
                cleanEmail, cleanName, currentEmail);
        sessions.replaceAll((token, login) -> login.email().equals(currentEmail)
                ? new Login(cleanEmail, login.expires()) : login);
        return new Profile(cleanName, cleanEmail);
    }

    public synchronized void logout(String authorization) {
        String token = bearer(authorization);
        if (sessions.remove(token) == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "session_unavailable");
    }

    private Session issue(Profile profile) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, new Login(profile.email(), Instant.now().plusSeconds(12 * 60 * 60)));
        return new Session(token, profile);
    }

    private Account findAccount(String email) {
        List<Account> matches = jdbc.query("SELECT email, display_name, salt, password_hash FROM finspect_accounts WHERE email = ?",
                (row, index) -> new Account(new Profile(row.getString("display_name"), row.getString("email")),
                        row.getBytes("salt"), row.getBytes("password_hash")), email);
        return matches.isEmpty() ? null : matches.getFirst();
    }

    private String requireEmail(String authorization) {
        String token = bearer(authorization);
        Login login = sessions.get(token);
        if (login == null || !login.expires().isAfter(Instant.now())) {
            sessions.remove(token);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "session_unavailable");
        }
        return login.email();
    }

    private static String bearer(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || authorization.length() < 16) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "session_unavailable");
        }
        return authorization.substring(7);
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    private static byte[] hash(String password, byte[] salt) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, HASH_BITS);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("password_hash_unavailable", exception);
        } finally {
            spec.clearPassword();
        }
    }
}
