package dev.finspect.api;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AccountController {
    public record Credentials(String email, String password) {}
    public record Registration(String name, String email, String password) {}
    public record ProfileUpdate(String name, String email) {}
    public record RecoveryRequest(String email) {}
    public record RecoveryConfirm(String email, String code, String newPassword) {}

    private final LocalAccounts accounts;
    private final boolean localRecovery;

    public AccountController(LocalAccounts accounts,
            @org.springframework.beans.factory.annotation.Value("${finspect.local-recovery:true}") boolean localRecovery) {
        this.accounts = accounts;
        this.localRecovery = localRecovery;
    }

    @PostMapping("/register")
    public ResponseEntity<LocalAccounts.Session> register(@RequestBody Registration request) {
        return privateResponse(accounts.register(request.name(), request.email(), request.password()));
    }

    @PostMapping("/login")
    public ResponseEntity<LocalAccounts.Session> login(@RequestBody Credentials request) {
        return privateResponse(accounts.login(request.email(), request.password()));
    }

    @PostMapping("/password-reset/request")
    public ResponseEntity<LocalAccounts.ResetChallenge> requestPasswordReset(@RequestBody RecoveryRequest request) {
        if (!localRecovery) return ResponseEntity.notFound().build();
        return privateResponse(accounts.requestPasswordReset(request.email()));
    }

    @PostMapping("/password-reset/confirm")
    public ResponseEntity<Void> confirmPasswordReset(@RequestBody RecoveryConfirm request) {
        if (!localRecovery) return ResponseEntity.notFound().build();
        accounts.resetPassword(request.email(), request.code(), request.newPassword());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @GetMapping("/profile")
    public ResponseEntity<LocalAccounts.Profile> profile(@RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        return privateResponse(accounts.profile(authorization));
    }

    @PutMapping("/profile")
    public ResponseEntity<LocalAccounts.Profile> update(@RequestHeader(name = "Authorization", defaultValue = "") String authorization,
                                                         @RequestBody ProfileUpdate request) {
        return privateResponse(accounts.updateProfile(authorization, request.name(), request.email()));
    }

    @DeleteMapping("/session")
    public ResponseEntity<Void> logout(@RequestHeader(name = "Authorization", defaultValue = "") String authorization) {
        accounts.logout(authorization);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    private static <T> ResponseEntity<T> privateResponse(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
