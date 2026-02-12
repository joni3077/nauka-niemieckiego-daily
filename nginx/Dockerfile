FROM nginx:alpine

# Copy nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Copy frontend files
COPY ../apps/nauka-niemieckiego/ /usr/share/nginx/html/

EXPOSE 80
