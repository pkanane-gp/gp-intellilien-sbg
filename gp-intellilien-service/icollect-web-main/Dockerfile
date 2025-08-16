FROM nginx:1.27-alpine
# FROM georgjung/nginx-brotli

LABEL maintainer "eng.admin@greyparrot.io"
LABEL org.opencontainers.image.source https://github.com/greyparrotio/icollect-web
        
# Set the working directory
WORKDIR /usr/share/nginx/html

# Disable server tokens for security
RUN echo 'server_tokens off;' > /etc/nginx/conf.d/server_tokens.conf

# Copy the application build output
COPY /dist/icollect-web/browser/ /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80 for the HTTP server
EXPOSE 80

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]