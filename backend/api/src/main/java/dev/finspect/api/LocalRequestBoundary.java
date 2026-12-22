package dev.finspect.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.util.Locale;
import java.util.Set;

/** Rejects browser requests from non-loopback origins and unexpected Host names. */
@Component
public final class LocalRequestBoundary extends OncePerRequestFilter {
    private static final Set<String> LOOPBACK = Set.of("localhost", "127.0.0.1", "::1");
    private final boolean localImport;

    public LocalRequestBoundary(@Value("${finspect.local-import:false}") boolean localImport) {
        this.localImport = localImport;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        String host = hostFromAuthority(request.getHeader("Host"));
        String origin = request.getHeader("Origin");
        String fetchSite = request.getHeader("Sec-Fetch-Site");
        if (localImport && (!LOOPBACK.contains(host) || (origin != null && !loopbackOrigin(origin))
                || "cross-site".equalsIgnoreCase(fetchSite))) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        chain.doFilter(request, response);
    }

    private static String hostFromAuthority(String authority) {
        if (authority == null || authority.isBlank()) return "";
        try {
            String host = URI.create("http://" + authority).getHost();
            return host == null ? "" : host.toLowerCase(Locale.ROOT);
        } catch (RuntimeException exception) {
            return "";
        }
    }

    private static boolean loopbackOrigin(String origin) {
        try {
            URI uri = URI.create(origin);
            return ("http".equals(uri.getScheme()) || "https".equals(uri.getScheme()))
                    && uri.getHost() != null && LOOPBACK.contains(uri.getHost().toLowerCase(Locale.ROOT))
                    && uri.getUserInfo() == null;
        } catch (RuntimeException exception) {
            return false;
        }
    }
}
