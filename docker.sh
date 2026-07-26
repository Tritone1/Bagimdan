#!/bin/bash

# Bagimdan Docker Helper Script for Mac/Linux

case "$1" in
  start)
    echo "🚀 Starting Bagimdan services..."
    docker-compose up -d
    echo "✅ Services started!"
    echo ""
    echo "📍 Access:"
    echo "   Frontend:  http://localhost:3000"
    echo "   Backend:   http://localhost:5000"
    echo "   PgAdmin:   http://localhost:5050"
    ;;
  
  stop)
    echo "🛑 Stopping Bagimdan services..."
    docker-compose down
    echo "✅ Services stopped!"
    ;;
  
  logs)
    echo "📋 Showing logs..."
    docker-compose logs -f
    ;;
  
  clean)
    echo "🧹 Cleaning everything (REMOVES DATABASE!)..."
    read -p "Are you sure? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      docker-compose down -v
      echo "✅ Cleaned!"
    fi
    ;;
  
  rebuild)
    echo "🔨 Rebuilding images..."
    docker-compose build --no-cache
    echo "✅ Rebuilt!"
    ;;
  
  status)
    echo "📊 Container Status:"
    docker-compose ps
    ;;
  
  db)
    echo "🗄️  Connecting to PostgreSQL..."
    docker-compose exec postgres psql -U bagimdan -d bagimdan_db
    ;;
  
  *)
    echo ""
    echo "📦 Bagimdan Docker Helper"
    echo ""
    echo "Usage:"
    echo "  ./docker.sh start     - Start all services"
    echo "  ./docker.sh stop      - Stop all services"
    echo "  ./docker.sh logs      - View logs"
    echo "  ./docker.sh status    - Show container status"
    echo "  ./docker.sh db        - Connect to database"
    echo "  ./docker.sh rebuild   - Rebuild images"
    echo "  ./docker.sh clean     - Remove everything (CAUTION!)"
    echo ""
    ;;
esac
