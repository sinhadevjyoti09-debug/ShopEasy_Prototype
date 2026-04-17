package com.shopeasy;

import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpExchange;

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

/**
 * ShopEasy Order Processing Microservice
 * 
 * A lightweight HTTP server that handles order processing logic.
 * Runs on port 8081 and provides REST endpoints for:
 *   - POST /process-order  — Process and validate an order
 *   - GET  /health         — Health check endpoint
 * 
 * This service is called by the Django backend during checkout.
 */
public class OrderService {

    private static final int PORT = 8081;

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        
        // Register handlers
        server.createContext("/process-order", new OrderHandler());
        server.createContext("/health", new HealthHandler());
        
        // Use a thread pool for handling requests
        server.setExecutor(Executors.newFixedThreadPool(10));
        server.start();
        
        System.out.println("============================================");
        System.out.println("  ShopEasy Order Service started on port " + PORT);
        System.out.println("  Endpoints:");
        System.out.println("    POST /process-order");
        System.out.println("    GET  /health");
        System.out.println("============================================");
    }

    /**
     * Health check handler
     */
    static class HealthHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                String response = "{\"status\":\"healthy\",\"service\":\"order-service\",\"port\":" + PORT + "}";
                sendResponse(exchange, 200, response);
            } else {
                sendResponse(exchange, 405, "{\"error\":\"Method not allowed\"}");
            }
        }
    }

    /**
     * Order processing handler
     */
    static class OrderHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            // Add CORS headers
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "POST, OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
            exchange.getResponseHeaders().set("Content-Type", "application/json");

            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(200, -1);
                return;
            }

            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendResponse(exchange, 405, "{\"error\":\"Method not allowed\"}");
                return;
            }

            try {
                // Read request body
                InputStream is = exchange.getRequestBody();
                String body = new String(is.readAllBytes(), StandardCharsets.UTF_8);
                
                System.out.println("[OrderService] Received order request");
                
                // Process the order using OrderProcessor
                OrderProcessor processor = new OrderProcessor();
                String result = processor.processOrder(body);
                
                // Check if processing was successful
                if (result.contains("\"success\":true")) {
                    sendResponse(exchange, 200, result);
                } else {
                    sendResponse(exchange, 400, result);
                }
                
            } catch (Exception e) {
                System.err.println("[OrderService] Error: " + e.getMessage());
                e.printStackTrace();
                String error = "{\"success\":false,\"error\":\"Internal server error: " + 
                    e.getMessage().replace("\"", "'") + "\"}";
                sendResponse(exchange, 500, error);
            }
        }
    }

    /**
     * Helper method to send HTTP response
     */
    static void sendResponse(HttpExchange exchange, int statusCode, String response) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        byte[] bytes = response.getBytes(StandardCharsets.UTF_8);
        exchange.sendResponseHeaders(statusCode, bytes.length);
        OutputStream os = exchange.getResponseBody();
        os.write(bytes);
        os.close();
    }
}
