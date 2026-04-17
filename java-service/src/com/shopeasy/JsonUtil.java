package com.shopeasy;

/**
 * JsonUtil — Lightweight JSON parsing utility.
 * 
 * Parses JSON without external libraries using string manipulation.
 * Handles basic JSON structures needed for order processing.
 */
public class JsonUtil {

    /**
     * Extract an integer value from a JSON string by key.
     * Example: getIntValue({"user_id": 5}, "user_id") → 5
     */
    public static int getIntValue(String json, String key) {
        try {
            String searchKey = "\"" + key + "\"";
            int keyIndex = json.indexOf(searchKey);
            if (keyIndex == -1) return -1;
            
            int colonIndex = json.indexOf(":", keyIndex + searchKey.length());
            if (colonIndex == -1) return -1;
            
            // Find start of number
            int start = colonIndex + 1;
            while (start < json.length() && (json.charAt(start) == ' ' || json.charAt(start) == '\t')) {
                start++;
            }
            
            // Find end of number
            int end = start;
            while (end < json.length() && (Character.isDigit(json.charAt(end)) || json.charAt(end) == '-')) {
                end++;
            }
            
            if (start == end) return -1;
            return Integer.parseInt(json.substring(start, end));
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    /**
     * Extract a double value from a JSON string by key.
     */
    public static double getDoubleValue(String json, String key) {
        try {
            String searchKey = "\"" + key + "\"";
            int keyIndex = json.indexOf(searchKey);
            if (keyIndex == -1) return 0.0;
            
            int colonIndex = json.indexOf(":", keyIndex + searchKey.length());
            if (colonIndex == -1) return 0.0;
            
            int start = colonIndex + 1;
            while (start < json.length() && (json.charAt(start) == ' ' || json.charAt(start) == '\t')) {
                start++;
            }
            
            int end = start;
            while (end < json.length() && (Character.isDigit(json.charAt(end)) || json.charAt(end) == '.' || json.charAt(end) == '-')) {
                end++;
            }
            
            if (start == end) return 0.0;
            return Double.parseDouble(json.substring(start, end));
        } catch (NumberFormatException e) {
            return 0.0;
        }
    }

    /**
     * Extract a string value from a JSON string by key.
     */
    public static String getStringValue(String json, String key) {
        String searchKey = "\"" + key + "\"";
        int keyIndex = json.indexOf(searchKey);
        if (keyIndex == -1) return "";
        
        int colonIndex = json.indexOf(":", keyIndex + searchKey.length());
        if (colonIndex == -1) return "";
        
        int quoteStart = json.indexOf("\"", colonIndex + 1);
        if (quoteStart == -1) return "";
        
        int quoteEnd = quoteStart + 1;
        while (quoteEnd < json.length()) {
            if (json.charAt(quoteEnd) == '\"' && json.charAt(quoteEnd - 1) != '\\') {
                break;
            }
            quoteEnd++;
        }
        
        if (quoteEnd >= json.length()) return "";
        return json.substring(quoteStart + 1, quoteEnd);
    }

    /**
     * Extract a JSON array string (the content between [ and ]) by key.
     */
    public static String getArrayValue(String json, String key) {
        String searchKey = "\"" + key + "\"";
        int keyIndex = json.indexOf(searchKey);
        if (keyIndex == -1) return null;
        
        int bracketStart = json.indexOf("[", keyIndex);
        if (bracketStart == -1) return null;
        
        // Find matching closing bracket
        int depth = 0;
        int bracketEnd = bracketStart;
        for (int i = bracketStart; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '[') depth++;
            else if (c == ']') {
                depth--;
                if (depth == 0) {
                    bracketEnd = i;
                    break;
                }
            }
        }
        
        return json.substring(bracketStart + 1, bracketEnd);
    }

    /**
     * Split a JSON array content into individual JSON objects.
     * Input: content between [ ], like: {"a":1},{"b":2}
     * Output: array of individual object strings
     */
    public static String[] splitJsonArray(String arrayContent) {
        if (arrayContent == null || arrayContent.trim().isEmpty()) {
            return new String[0];
        }
        
        // Count objects by tracking braces
        java.util.ArrayList<String> objects = new java.util.ArrayList<>();
        int depth = 0;
        int start = -1;
        
        for (int i = 0; i < arrayContent.length(); i++) {
            char c = arrayContent.charAt(i);
            if (c == '{') {
                if (depth == 0) start = i;
                depth++;
            } else if (c == '}') {
                depth--;
                if (depth == 0 && start != -1) {
                    objects.add(arrayContent.substring(start, i + 1));
                    start = -1;
                }
            }
        }
        
        return objects.toArray(new String[0]);
    }
}
