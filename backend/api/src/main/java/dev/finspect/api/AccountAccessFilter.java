package dev.finspect.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/** Requires an account session for every sample and statement audit endpoint. */
@Component
public final class AccountAccessFilter extends OncePerRequestFilter {
    public static final String ACCOUNT_EMAIL_ATTRIBUTE = "finspect.account-email";
    private final LocalAccounts accounts;

    public AccountAccessFilter(LocalAccounts accounts) {
        this.accounts = accounts;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(path.equals("/api/v1/audits") || path.startsWith("/api/v1/audits/")
                || path.equals("/api/v1/history") || path.startsWith("/api/v1/history/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = request.getHeader("X-Finspect-Account");
        if (!accounts.isAuthenticated(token == null ? "" : "Bearer " + token)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("X-Content-Type-Options", "nosniff");
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"code\":\"authentication_required\"}");
            return;
        }
        request.setAttribute(ACCOUNT_EMAIL_ATTRIBUTE, accounts.profile("Bearer " + token).email());
        chain.doFilter(request, response);
    }
}
