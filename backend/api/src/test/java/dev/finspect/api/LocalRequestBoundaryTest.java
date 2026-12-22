package dev.finspect.api;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;

class LocalRequestBoundaryTest {
    @Test
    void rejectsDnsRebindingAndCrossSiteBrowserRequests() throws Exception {
        var filter = new LocalRequestBoundary(true);
        var rebound = request("evil.example:8080", null);
        var response = new MockHttpServletResponse();
        filter.doFilter(rebound, response, (req, res) -> {
            throw new AssertionError("Host rejected");
        });
        assertEquals(403, response.getStatus());

        var crossSite = request("127.0.0.1:8080", "https://evil.example");
        response = new MockHttpServletResponse();
        filter.doFilter(crossSite, response, (req, res) -> {
            throw new AssertionError("Origin rejected");
        });
        assertEquals(403, response.getStatus());

        var allowed = request("127.0.0.1:8080", "http://127.0.0.1:5173");
        response = new MockHttpServletResponse();
        filter.doFilter(allowed, response, (req, res) -> res.getWriter().write("ok"));
        assertEquals(200, response.getStatus());
        assertEquals("no-store", response.getHeader("Cache-Control"));

        var publicDemo = new LocalRequestBoundary(false);
        var publicRequest = request("demo.example", "https://demo.example");
        response = new MockHttpServletResponse();
        publicDemo.doFilter(publicRequest, response, (req, res) -> res.getWriter().write("sample"));
        assertEquals(200, response.getStatus());
    }

    private static MockHttpServletRequest request(String host, String origin) {
        var request = new MockHttpServletRequest("POST", "/api/v1/audits/import");
        request.addHeader("Host", host);
        if (origin != null) request.addHeader("Origin", origin);
        return request;
    }
}
