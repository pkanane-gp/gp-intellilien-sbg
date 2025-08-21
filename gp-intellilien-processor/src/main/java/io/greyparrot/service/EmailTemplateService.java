package io.greyparrot.service;

import javax.enterprise.context.ApplicationScoped;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.regex.Pattern;

@ApplicationScoped
public class EmailTemplateService {
    
    private static final String TEMPLATE_BASE_PATH = "/email-templates/";
    private static final Pattern VARIABLE_PATTERN = Pattern.compile("\\{\\{([^}]+)\\}\\}");
    
    public String renderTemplate(String templateName, Map<String, Object> variables) {
        return renderTemplate(templateName, variables, "html");
    }
    
    public String renderTemplate(String templateName, Map<String, Object> variables, String format) {
        String templateContent = loadTemplate(templateName, format);
        return processTemplate(templateContent, variables);
    }
    
    private String loadTemplate(String templateName, String format) {
        String templatePath = TEMPLATE_BASE_PATH + templateName + "." + format;
        
        try (InputStream inputStream = getClass().getResourceAsStream(templatePath)) {
            if (inputStream == null) {
                throw new IllegalArgumentException("Template not found: " + templatePath);
            }
            
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new RuntimeException("Failed to load template: " + templatePath, e);
        }
    }
    
    private String processTemplate(String template, Map<String, Object> variables) {
        if (variables == null || variables.isEmpty()) {
            return template;
        }
        
        String result = template;
        
        // Replace {{variableName}} with actual values
        for (Map.Entry<String, Object> entry : variables.entrySet()) {
            String placeholder = "{{" + entry.getKey() + "}}";
            String value = entry.getValue() != null ? entry.getValue().toString() : "";
            result = result.replace(placeholder, value);
        }
        
        return result;
    }
    
    public boolean templateExists(String templateName, String format) {
        String templatePath = TEMPLATE_BASE_PATH + templateName + "." + format;
        try (InputStream inputStream = getClass().getResourceAsStream(templatePath)) {
            return inputStream != null;
        } catch (Exception e) {
            return false;
        }
    }
}