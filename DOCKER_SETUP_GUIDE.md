# Docker Setup Guide
# Fraud Detection System

This guide explains how to build, run, and test the containerized Fraud Detection System.

---

## Prerequisites

1. **Docker Desktop** installed and running
   - Download from: https://www.docker.com/products/docker-desktop
   - Minimum version: Docker 20.10+ and Docker Compose 2.0+

2. **System Requirements**
   - 4 GB RAM minimum (8 GB recommended)
   - 10 GB free disk space
   - Internet connection for first build (downloads dependencies)

3. **Ports Available**
   - 8000: Backend API
   - 3000: Frontend web application

---

## Quick Start

### 1. Clone and Navigate to Project

```bash
cd /path/to/Fraud-Detection-System-2
```

### 2. Create Environment File (Optional)

```bash
cp .env.example .env
# Edit .env if you want to customize configuration
```

### 3. Build and Start All Services

```bash
docker-compose up --build
```

This command will:
- Build backend Docker image
- Build frontend Docker image
- Start both containers
- Create persistent database volume
- Display logs from both services

### 4. Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

### 5. Stop the Application

```bash
# Press Ctrl+C in the terminal, then:
docker-compose down
```

---

## Detailed Commands

### Building Images

Build all services:
```bash
docker-compose build
```

Build specific service:
```bash
docker-compose build backend
docker-compose build frontend
```

Build without cache (clean build):
```bash
docker-compose build --no-cache
```

### Starting Services

Start in foreground (see logs):
```bash
docker-compose up
```

Start in background (detached):
```bash
docker-compose up -d
```

Start specific service:
```bash
docker-compose up backend
```

### Viewing Logs

All services:
```bash
docker-compose logs -f
```

Specific service:
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

Last 100 lines:
```bash
docker-compose logs --tail=100 backend
```

### Stopping and Removing

Stop services (keeps containers):
```bash
docker-compose stop
```

Stop and remove containers:
```bash
docker-compose down
```

Stop, remove containers, and remove volumes (⚠️ deletes database):
```bash
docker-compose down -v
```

### Restarting Services

Restart all:
```bash
docker-compose restart
```

Restart specific service:
```bash
docker-compose restart backend
```

---

## Service Health Checks

### Check Container Status

```bash
docker-compose ps
```

You should see:
```
NAME                           STATUS              PORTS
fraud-detection-backend        Up (healthy)        0.0.0.0:8000->8000/tcp
fraud-detection-frontend       Up (healthy)        0.0.0.0:3000->80/tcp
```

### Manual Health Checks

Backend:
```bash
curl http://localhost:8000/health
```

Frontend:
```bash
curl http://localhost:3000/health
```

API Models:
```bash
curl http://localhost:8000/api/v1/models
```

---

## Database Persistence

### Database Location

The SQLite database is stored in a Docker volume mounted to `./data/fraud_predictions.db`.

### Verifying Persistence

1. Make a prediction:
```bash
curl -X POST http://localhost:8000/api/v1/predict?model_version=v1 \
  -H "Content-Type: application/json" \
  -d '{
    "Time": 0, "Amount": 100,
    "V1": -1.35, "V2": -0.07, "V3": 2.53, "V4": 1.37,
    "V5": -0.33, "V6": 0.46, "V7": 0.23, "V8": 0.09,
    "V9": 0.36, "V10": 0.09, "V11": -0.55, "V12": -0.61,
    "V13": -0.99, "V14": -0.31, "V15": 1.46, "V16": -0.47,
    "V17": 0.20, "V18": 0.02, "V19": 0.40, "V20": 0.25,
    "V21": -0.01, "V22": 0.27, "V23": -0.11, "V24": 0.06,
    "V25": 0.12, "V26": -0.18, "V27": 0.13, "V28": -0.02
  }'
```

2. Check history:
```bash
curl http://localhost:8000/api/v1/history
```

3. Restart containers:
```bash
docker-compose restart
```

4. Check history again (should still be there):
```bash
curl http://localhost:8000/api/v1/history
```

### Backing Up Database

```bash
# While containers are stopped
docker-compose down

# Copy database
cp data/fraud_predictions.db data/fraud_predictions.backup.db

# Restart
docker-compose up -d
```

### Restoring Database

```bash
# Stop containers
docker-compose down

# Restore backup
cp data/fraud_predictions.backup.db data/fraud_predictions.db

# Start containers
docker-compose up -d
```

---

## Environment Configuration

### Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
# Backend Configuration
DATABASE_URL=sqlite:////app/data/fraud_predictions.db
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
LOG_LEVEL=INFO

# API Security (Optional)
# API_KEY=your-secure-api-key-here

# Frontend Configuration (Build-time)
VITE_API_BASE_URL=http://localhost:8000
```

### Changing Frontend API URL

**Important:** `VITE_API_BASE_URL` is a build-time variable. To change it:

1. Edit `.env`:
```bash
VITE_API_BASE_URL=http://your-backend-url:8000
```

2. Rebuild frontend:
```bash
docker-compose build frontend
docker-compose up -d frontend
```

### Enabling API Authentication

1. Set API key in `.env`:
```bash
API_KEY=your-secure-random-key-here
```

2. Restart backend:
```bash
docker-compose restart backend
```

3. Include API key in requests:
```bash
curl -H "X-API-Key: your-secure-random-key-here" \
  http://localhost:8000/api/v1/models
```

---

## Troubleshooting

### Backend Fails to Start

**Check logs:**
```bash
docker-compose logs backend
```

**Common issues:**

1. **Port 8000 in use:**
```bash
# Check what's using the port
lsof -i :8000
# Kill the process or change port in docker-compose.yml
```

2. **Model files missing:**
```bash
# Verify artifacts exist
ls -la artifacts/models/
# Should see xgboost_tuned.pkl and final_fraud_model.pkl
```

3. **Permission denied on database:**
```bash
# Fix permissions
sudo chown -R $USER:$USER data/
chmod 755 data/
```

### Frontend Fails to Start

**Check logs:**
```bash
docker-compose logs frontend
```

**Common issues:**

1. **Port 3000 in use:**
```bash
# Change port in docker-compose.yml
ports:
  - "3001:80"  # Use 3001 instead
```

2. **Build failed:**
```bash
# Rebuild with no cache
docker-compose build --no-cache frontend
```

3. **Cannot reach backend:**
```bash
# Check VITE_API_BASE_URL in .env
# Rebuild frontend after changing
docker-compose build frontend
```

### Container Shows Unhealthy

**Check health status:**
```bash
docker inspect fraud-detection-backend | grep -A 10 Health
```

**Common fixes:**

1. **Health check timing:**
```yaml
# Increase start_period in docker-compose.yml
healthcheck:
  start_period: 60s  # Give more time to start
```

2. **Health endpoint unreachable:**
```bash
# Test inside container
docker exec fraud-detection-backend curl http://localhost:8000/health
```

### Database Not Persisting

**Check volume mount:**
```bash
docker-compose down
ls -la data/
# Should see fraud_predictions.db
```

**Fix:**
```bash
# Ensure data directory exists
mkdir -p data
chmod 755 data

# Restart
docker-compose up -d
```

### High Memory Usage

**Check resource usage:**
```bash
docker stats
```

**Limit resources in docker-compose.yml:**
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '1.0'
```

---

## Development Workflow

### Making Code Changes

**Backend changes:**
```bash
# 1. Edit backend code
# 2. Rebuild backend
docker-compose build backend
# 3. Restart backend
docker-compose up -d backend
```

**Frontend changes:**
```bash
# 1. Edit frontend code
# 2. Rebuild frontend
docker-compose build frontend
# 3. Restart frontend
docker-compose up -d frontend
```

### Running Tests

**Backend tests:**
```bash
# Run tests in container
docker-compose exec backend pytest tests/ -v
```

**Integration tests:**
```bash
# From host (backend must be running)
python test_frontend_integration.py
```

### Accessing Container Shell

**Backend:**
```bash
docker-compose exec backend /bin/bash
# Then inside container:
python -c "from backend.app.ml.model_registry import get_model_registry; print(get_model_registry().list_models())"
```

**Frontend:**
```bash
docker-compose exec frontend /bin/sh
# Alpine Linux uses sh instead of bash
```

### Viewing Container Filesystem

```bash
# List files
docker-compose exec backend ls -la /app

# View specific file
docker-compose exec backend cat /app/backend/app/main.py

# Check Python packages
docker-compose exec backend pip list
```

---

## Production Deployment Considerations

### Security Hardening

1. **Enable API Key Authentication:**
```bash
# Generate secure key
openssl rand -base64 32
# Add to .env
API_KEY=<generated-key>
```

2. **Restrict CORS Origins:**
```bash
# In .env, specify only production domains
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

3. **Use HTTPS:**
- Deploy behind reverse proxy (nginx, Caddy, Traefik)
- Obtain SSL certificates (Let's Encrypt)
- Redirect HTTP to HTTPS

4. **Implement Rate Limiting:**
```bash
# In .env
RATE_LIMIT_ENABLED=true
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_WINDOW=60
```

### Resource Limits

Add to docker-compose.yml:
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '1.0'
        reservations:
          memory: 1G
          cpus: '0.5'
```

### Monitoring

1. **Container health:**
```bash
docker-compose ps
docker stats --no-stream
```

2. **Application logs:**
```bash
docker-compose logs --tail=1000 -f | grep ERROR
```

3. **Disk usage:**
```bash
docker system df
# Clean up if needed:
docker system prune -a
```

### Backup Strategy

1. **Database backups:**
```bash
# Daily cron job
0 2 * * * docker-compose exec -T backend sqlite3 /app/data/fraud_predictions.db ".backup /app/data/backup-$(date +\%Y\%m\%d).db"
```

2. **Model artifacts:**
```bash
# One-time backup (models don't change)
tar -czf model-artifacts-backup.tar.gz artifacts/
```

### Scaling Considerations

**Current limitations:**
- SQLite: Not suitable for high concurrency
- Single container: No horizontal scaling

**For production scale:**
1. Migrate to PostgreSQL
2. Use container orchestration (Kubernetes, Docker Swarm)
3. Implement Redis for caching
4. Use load balancer
5. Separate read replicas

---

## Docker Commands Reference

### Image Management

```bash
# List images
docker images

# Remove image
docker rmi fraud-detection-backend:latest

# Prune unused images
docker image prune -a
```

### Container Management

```bash
# List containers
docker ps -a

# Remove container
docker rm fraud-detection-backend

# Prune stopped containers
docker container prune
```

### Volume Management

```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect fraud-detection-system-2_fraud-detection-data

# Remove volume (⚠️ deletes data)
docker volume rm fraud-detection-system-2_fraud-detection-data
```

### Network Management

```bash
# List networks
docker network ls

# Inspect network
docker network inspect fraud-detection-system-2_fraud-detection-network
```

### System Cleanup

```bash
# Remove everything (⚠️ nuclear option)
docker system prune -a --volumes

# Remove only unused resources
docker system prune
```

---

## Next Steps

1. **Review logs** after first start to ensure no errors
2. **Test all API endpoints** using the API documentation
3. **Make a prediction** and verify database persistence
4. **Configure environment variables** for your deployment
5. **Set up monitoring** and alerting
6. **Review security settings** before production use
7. **Read DEPLOYMENT_GUIDE.md** for production deployment

---

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review container logs: `docker-compose logs`
3. Inspect container health: `docker-compose ps`
4. Check GitHub issues or project documentation

**Last Updated:** December 16, 2024  
**Docker Compose Version:** 3.8  
**Compatible with:** Docker 20.10+, Docker Compose 2.0+
