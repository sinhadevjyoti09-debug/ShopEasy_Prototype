package com.shopeasy;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * DatabaseUtil — MySQL connection management for the Java service.
 * 
 * Configure the DB_PASSWORD constant below to match your MySQL setup.
 */
public class DatabaseUtil {

    // =============================================
    // DATABASE CONFIGURATION
    // Change DB_PASSWORD to your MySQL root password
    // =============================================
    private static final String DB_URL = "jdbc:mysql://localhost:3306/shopeasy_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "Sinha@123";
    
    static {
        try {
            // Load MySQL JDBC driver
            Class.forName("com.mysql.cj.jdbc.Driver");
            System.out.println("[DatabaseUtil] MySQL JDBC Driver loaded successfully");
        } catch (ClassNotFoundException e) {
            System.err.println("[DatabaseUtil] MySQL JDBC Driver not found!");
            System.err.println("[DatabaseUtil] Make sure mysql-connector-j JAR is in the classpath");
            e.printStackTrace();
        }
    }

    /**
     * Get a new database connection.
     */
    public static Connection getConnection() throws SQLException {
        Connection conn = DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
        System.out.println("[DatabaseUtil] Database connection established");
        return conn;
    }

    /**
     * Close a database connection safely.
     */
    public static void closeConnection(Connection conn) {
        if (conn != null) {
            try {
                conn.close();
                System.out.println("[DatabaseUtil] Database connection closed");
            } catch (SQLException e) {
                System.err.println("[DatabaseUtil] Error closing connection: " + e.getMessage());
            }
        }
    }
}
