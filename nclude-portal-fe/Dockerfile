# Stage 1: Build the React app
FROM public.ecr.aws/docker/library/node:20-alpine3.21 AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Serve the React app with NGINX
FROM public.ecr.aws/nginx/nginx:1.26.2-alpine3.20

# Copy custom NGINX config file
COPY nginx.conf /etc/nginx/nginx.conf

# Copy the React build output to NGINX
COPY --from=build /app/build /usr/share/nginx/html

# Expose port 80
EXPOSE 80

# Start NGINX
CMD ["nginx", "-g", "daemon off;"]
