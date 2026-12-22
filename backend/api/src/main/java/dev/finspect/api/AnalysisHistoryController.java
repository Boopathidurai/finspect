package dev.finspect.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/history")
public class AnalysisHistoryController {
    private final AuditHistory history;

    public AnalysisHistoryController(AuditHistory history) {
        this.history = history;
    }

    @GetMapping
    public ResponseEntity<List<AuditHistory.Summary>> list(HttpServletRequest request) {
        return privateResponse(history.list(owner(request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AuditController.View> get(@PathVariable("id") UUID id, HttpServletRequest request) {
        AuditController.View view = history.get(owner(request), id);
        if (view == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "history_unavailable");
        return privateResponse(view);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") UUID id, HttpServletRequest request) {
        history.delete(owner(request), id);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    private static String owner(HttpServletRequest request) {
        Object email = request.getAttribute(AccountAccessFilter.ACCOUNT_EMAIL_ATTRIBUTE);
        if (!(email instanceof String value) || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "authentication_required");
        }
        return value;
    }

    private static <T> ResponseEntity<T> privateResponse(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
