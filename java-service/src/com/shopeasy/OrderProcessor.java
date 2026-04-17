package com.shopeasy;

import java.sql.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * OrderProcessor — Core business logic for order processing.
 * 
 * Responsibilities:
 *   1. Parse incoming order JSON
 *   2. Validate product stock availability
 *   3. Calculate order total
 *   4. Create order and order items in MySQL (transactional)
 *   5. Update product stock
 *   6. Return order confirmation JSON
 */
public class OrderProcessor {

    /**
     * Process an order from JSON string.
     * 
     * Expected JSON format:
     * {
     *   "user_id": 1,
     *   "items": [
     *     {"product_id": 1, "product_name": "...", "quantity": 2, "price": 29.99, "stock": 50}
     *   ]
     * }
     */
    public String processOrder(String jsonBody) {
        Connection conn = null;
        
        try {
            // Parse JSON manually (no external library)
            int userId = JsonUtil.getIntValue(jsonBody, "user_id");
            String itemsArray = JsonUtil.getArrayValue(jsonBody, "items");
            
            if (userId <= 0 || itemsArray == null || itemsArray.isEmpty()) {
                return "{\"success\":false,\"error\":\"Invalid order data: missing user_id or items\"}";
            }
            
            // Parse items
            String[] itemObjects = JsonUtil.splitJsonArray(itemsArray);
            
            if (itemObjects.length == 0) {
                return "{\"success\":false,\"error\":\"No items in order\"}";
            }
            
            // Get database connection
            conn = DatabaseUtil.getConnection();
            conn.setAutoCommit(false); // Start transaction
            
            // Validate stock and calculate total
            double totalPrice = 0;

            for (String itemJson : itemObjects) {
                int productId = JsonUtil.getIntValue(itemJson, "product_id");
                int quantity = JsonUtil.getIntValue(itemJson, "quantity");
                double price = JsonUtil.getDoubleValue(itemJson, "price");
                int stock = JsonUtil.getIntValue(itemJson, "stock");
                
                if (quantity <= 0) {
                    conn.rollback();
                    return "{\"success\":false,\"error\":\"Invalid quantity for product " + productId + "\"}";
                }
                
                if (quantity > stock) {
                    String productName = JsonUtil.getStringValue(itemJson, "product_name");
                    conn.rollback();
                    return "{\"success\":false,\"error\":\"Insufficient stock for " + productName + ". Available: " + stock + "\"}";
                }
                
                totalPrice += price * quantity;
            }

            // Round total
            totalPrice = Math.round(totalPrice * 100.0) / 100.0;
            
            System.out.println("[OrderProcessor] Order total: " + totalPrice + " for user " + userId);
            
            // Create order record
            String insertOrderSQL = "INSERT INTO orders (user_id, total_price, status, created_at) VALUES (?, ?, 'confirmed', NOW())";
            PreparedStatement orderStmt = conn.prepareStatement(insertOrderSQL, Statement.RETURN_GENERATED_KEYS);
            orderStmt.setInt(1, userId);
            orderStmt.setDouble(2, totalPrice);
            orderStmt.executeUpdate();
            
            // Get generated order ID
            ResultSet generatedKeys = orderStmt.getGeneratedKeys();
            int orderId = -1;
            if (generatedKeys.next()) {
                orderId = generatedKeys.getInt(1);
            }
            orderStmt.close();
            
            if (orderId == -1) {
                conn.rollback();
                return "{\"success\":false,\"error\":\"Failed to create order record\"}";
            }
            
            // Insert order items and update stock
            String insertItemSQL = "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)";
            String updateStockSQL = "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?";
            
            StringBuilder itemsJson = new StringBuilder("[");
            
            for (int i = 0; i < itemObjects.length; i++) {
                String itemJson = itemObjects[i];
                int productId = JsonUtil.getIntValue(itemJson, "product_id");
                int quantity = JsonUtil.getIntValue(itemJson, "quantity");
                double price = JsonUtil.getDoubleValue(itemJson, "price");
                String productName = JsonUtil.getStringValue(itemJson, "product_name");
                
                // Insert order item
                PreparedStatement itemStmt = conn.prepareStatement(insertItemSQL);
                itemStmt.setInt(1, orderId);
                itemStmt.setInt(2, productId);
                itemStmt.setInt(3, quantity);
                itemStmt.setDouble(4, price);
                itemStmt.executeUpdate();
                itemStmt.close();
                
                // Update stock
                PreparedStatement stockStmt = conn.prepareStatement(updateStockSQL);
                stockStmt.setInt(1, quantity);
                stockStmt.setInt(2, productId);
                stockStmt.setInt(3, quantity);
                int stockUpdated = stockStmt.executeUpdate();
                stockStmt.close();
                
                if (stockUpdated == 0) {
                    conn.rollback();
                    return "{\"success\":false,\"error\":\"Stock update failed for " + productName + "\"}";
                }
                
                // Build item JSON
                if (i > 0) itemsJson.append(",");
                itemsJson.append("{")
                    .append("\"product_id\":").append(productId).append(",")
                    .append("\"product_name\":\"").append(escapeJson(productName)).append("\",")
                    .append("\"quantity\":").append(quantity).append(",")
                    .append("\"price\":").append(price).append(",")
                    .append("\"subtotal\":").append(Math.round(price * quantity * 100.0) / 100.0)
                    .append("}");
            }
            
            itemsJson.append("]");
            
            // Commit transaction
            conn.commit();
            
            String dateStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
            
            System.out.println("[OrderProcessor] Order #" + orderId + " created successfully");
            
            // Build success response
            String response = "{" +
                "\"success\":true," +
                "\"order\":{" +
                    "\"id\":" + orderId + "," +
                    "\"user_id\":" + userId + "," +
                    "\"total_price\":" + totalPrice + "," +
                    "\"status\":\"confirmed\"," +
                    "\"created_at\":\"" + dateStr + "\"," +
                    "\"items\":" + itemsJson.toString() +
                "}" +
            "}";
            
            return response;
            
        } catch (SQLException e) {
            System.err.println("[OrderProcessor] Database error: " + e.getMessage());
            try {
                if (conn != null) conn.rollback();
            } catch (SQLException ex) {
                ex.printStackTrace();
            }
            return "{\"success\":false,\"error\":\"Database error: " + escapeJson(e.getMessage()) + "\"}";
        } catch (Exception e) {
            System.err.println("[OrderProcessor] Error: " + e.getMessage());
            try {
                if (conn != null) conn.rollback();
            } catch (SQLException ex) {
                ex.printStackTrace();
            }
            return "{\"success\":false,\"error\":\"Processing error: " + escapeJson(e.getMessage()) + "\"}";
        } finally {
            DatabaseUtil.closeConnection(conn);
        }
    }
    
    /**
     * Escape special characters in a string for JSON output.
     */
    private String escapeJson(String text) {
        if (text == null) return "";
        return text.replace("\\", "\\\\")
                   .replace("\"", "\\\"")
                   .replace("\n", "\\n")
                   .replace("\r", "\\r")
                   .replace("\t", "\\t");
    }
}
